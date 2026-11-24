import { runScript } from "./docker.ts";

/**
 * Instantané en lecture seule du cluster d'un lab, pour l'assistant IA.
 * Liste fixe de commandes : aucune commande ne vient du client.
 */
const COMMANDS = [
  "kubectl get nodes -o wide",
  "kubectl get all -A -o wide",
  "kubectl get events -A --sort-by=.lastTimestamp 2>/dev/null | tail -n 25",
] as const;

const MAX_OUTPUT = 6000;

export async function clusterSnapshot(workspaceId: string) {
  return Promise.all(
    COMMANDS.map(async (cmd) => {
      const res = await runScript(workspaceId, cmd, { timeoutMs: 10_000, strictMode: false });
      let output = (res.stdout || res.stderr).trimEnd();
      if (output.length > MAX_OUTPUT) output = `${output.slice(0, MAX_OUTPUT)}\n… (tronqué)`;
      return { cmd, output };
    }),
  );
}
