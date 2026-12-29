import type { WebSocket } from "ws";
import { ADMIN_KUBECONFIG } from "./cluster.ts";
import { docker } from "./docker.ts";
import { getLab, labNodes } from "./labs.ts";
import { containerName, sessions } from "./sessions.ts";

/**
 * Protocole (volontairement minimal) :
 * - client → serveur : messages texte JSON
 *     { "type": "input", "data": "ls\r" }
 *     { "type": "resize", "cols": 120, "rows": 32 }
 * - serveur → client : octets bruts du terminal (messages binaires)
 */
type ClientMessage = { type: "input"; data: string } | { type: "resize"; cols: number; rows: number };

/**
 * Ouvre un shell dans le poste de travail (par défaut) ou directement sur un
 * machine du lab (`node` = controlplane, node01…, ou manager, agent…), comme un « ssh node01 ».
 */
export async function attachTerminal(socket: WebSocket, sessionId: string, node?: string) {
  let session;
  try {
    session = sessions.get(sessionId);
  } catch {
    socket.close(4404, "Session introuvable");
    return;
  }
  if (session.status !== "ready" || !session.workspaceId) {
    socket.close(4409, "Environnement pas prêt");
    return;
  }

  // Le client envoie sa taille dès l'ouverture : on garde les messages reçus
  // pendant le démarrage du shell pour ne pas les perdre.
  const pending: Buffer[] = [];
  const buffer = (raw: Buffer, isBinary: boolean) => !isBinary && pending.push(raw);
  socket.on("message", buffer);

  let containerId = session.workspaceId;
  let cmd = ["bash"];
  let env = ["TERM=xterm-256color", "COLORTERM=truecolor"];
  let cwd = "/root";
  if (node) {
    const lab = getLab(session.labId);
    if (!lab || !labNodes(lab).includes(node)) {
      socket.close(4400, "Nœud invalide");
      return;
    }
    try {
      const info = await docker.getContainer(containerName(session, node)).inspect();
      containerId = info.Id;
    } catch {
      socket.close(4404, "Nœud introuvable");
      return;
    }
    // Nœud kubeadm : bash, crictl, journalctl ; kubectl (admin) sur le control plane. Machine Wazuh : bash.
    cmd = ["bash"];
    env = [...env, `PS1=\\[\x1b[1;33m\\]${node}\\[\x1b[0m\\]:\\w# `, "HOME=/root", ...(node === "controlplane" ? [`KUBECONFIG=${ADMIN_KUBECONFIG}`] : [])];
    cwd = "/root";
  }

  const exec = await docker.getContainer(containerId).exec({
    Cmd: cmd,
    AttachStdin: true,
    AttachStdout: true,
    AttachStderr: true,
    Tty: true,
    Env: env,
    WorkingDir: cwd,
  });
  const stream = await exec.start({ hijack: true, stdin: true, Tty: true });
  if (socket.readyState !== socket.OPEN) {
    stream.end(); // onglet fermé pendant l'ouverture du shell
    return;
  }

  stream.on("data", (chunk: Buffer) => {
    if (socket.readyState === socket.OPEN) socket.send(chunk, { binary: true });
  });
  stream.on("end", () => socket.close(1000, "Terminal fermé"));
  stream.on("error", () => socket.close(1011, "Erreur du terminal"));

  const handle = (raw: Buffer) => {
    let msg: ClientMessage;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }
    if (msg.type === "input" && typeof msg.data === "string") {
      sessions.touch(session);
      stream.write(msg.data);
    } else if (msg.type === "resize" && msg.cols > 0 && msg.rows > 0) {
      exec.resize({ w: Math.min(msg.cols, 500), h: Math.min(msg.rows, 200) }).catch(() => {});
    }
  };

  socket.off("message", buffer);
  pending.forEach(handle);
  socket.on("message", (raw: Buffer, isBinary: boolean) => !isBinary && handle(raw));

  socket.on("close", () => {
    // Fermer l'entrée standard termine le shell bash associé.
    stream.end();
  });
}
