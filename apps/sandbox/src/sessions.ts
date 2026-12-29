import { randomBytes } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { config, type BuiltImage } from "./config.ts";
import { buildImage, docker, execCapture, imageExists, pullImage, removeSandboxResources, runScript } from "./docker.ts";
import { DEADLINE_LABEL, ensureWatchdog } from "./watchdog.ts";
import { bootstrapPodNetwork, bootstrapToken, initControlPlane, joinWorker, nodeContainer, readAdminKubeconfig, waitForNode } from "./cluster.ts";
import { getLab, labNodes, type LabDefinition } from "./labs.ts";

import { HttpError } from "./errors.ts";
import { writeFile } from "./files.ts";
import { enrollAgent, startManager, startWazuh, waitForDetection, waitForIndexer, wazuhContainer, WAZUH_MACHINES } from "./wazuh.ts";


type StepState = "pending" | "running" | "done" | "error";
type SessionStatus = "provisioning" | "ready" | "error";

interface Step {
  id: string;
  label: string;
  state: StepState;
}

interface Session {
  id: string;
  labId: string;
  status: SessionStatus;
  steps: Step[];
  error?: string;
  createdAt: number;
  lastActivityAt: number;
  workspaceId?: string;
  /** VS Code du poste : port publié sur 127.0.0.1 et jeton d'accès. */
  editor?: { port: number; token: string };
  /** Tâches validées pendant cette session (une tâche validée le reste). */
  results: boolean[];
  destroyed: boolean;
  /** Échéance du bail de présence (voir config.leaseMs) : renouvelée par chaque signe de vie de la page. */
  leaseUntil: number;
  /** Moment où la page a signalé son départ ; destruction après config.releaseGraceMs sauf reprise. */
  releasedAt?: number;
}

export const KUBECONFIG = "/root/.kube/config";

/** Comparaison tolérante d'une réponse : casse, espaces et guillemets ignorés. */
export const normalize = (v: string) => v.trim().toLowerCase().replace(/["'`]/g, "").replace(/\s+/g, " ");

const sessionLabel = `${config.label}.session`;
const labLabel = `${config.label}.lab`;
const roleLabel = `${config.label}.role`;

type Environment = LabDefinition["environment"];

/** Images d'un environnement : à télécharger telles quelles, ou à construire depuis images/. */
const IMAGES: Record<Environment, { pull: string[]; build: BuiltImage[] }> = {
  kubernetes: { pull: [config.nodeImage], build: [config.workspace] },
  wazuh: { pull: [], build: [config.workspace, config.wazuh.indexer, config.wazuh.manager, config.wazuh.agent] },
};
export const ENVIRONMENTS = Object.keys(IMAGES) as Environment[];
export const imageNames = (env: Environment) => [...IMAGES[env].pull, ...IMAGES[env].build.map((i) => i.name)];

/** Une seule préparation par image à la fois, même si plusieurs labs démarrent. */
const imagesReady = new Map<string, Promise<void>>();

function ensureImage(name: string, prepare: () => Promise<void>) {
  let ready = imagesReady.get(name);
  if (!ready) {
    ready = (async () => {
      if (!(await imageExists(name))) await prepare();
    })().catch((e) => {
      imagesReady.delete(name);
      throw e;
    });
    imagesReady.set(name, ready);
  }
  return ready;
}

export async function ensureImages(environment: Environment) {
  const { pull, build } = IMAGES[environment];
  for (const name of pull) await ensureImage(name, () => pullImage(name));
  for (const { name, dir, files } of build) await ensureImage(name, () => buildImage(name, dir, files));
}

function motd(lab: LabDefinition) {
  const nodes = labNodes(lab);
  const meta = lab.playground ? nodes.join(", ") : `${nodes.join(", ")} · ⌘↵ vérifier`;
  return `\n  \x1b[1m${lab.title}\x1b[0m  \x1b[2m(${meta})\x1b[0m\n\n`;
}

/**
 * Nom d'un conteneur de lab : cursus-<lab>-<session>-<controlplane|node01|poste>. Lisible dans
 * Docker Desktop, et unique même si le même lab tourne deux fois (auto-test pendant une session).
 */
export function containerName(session: { id: string; labId: string }, suffix: string) {
  return `cursus-${dockerSafe(session.labId)}-${session.id}-${suffix}`;
}

/** « kubernetes/pods/lab-premier-pod » → « kubernetes-pods-lab-premier-pod » (noms Docker, services Compose). */
export const dockerSafe = (ref: string) => ref.replaceAll("/", "-");

/** Chemin de l'éditeur quand il passe par ce service (config.editorProxy). */
const editorPath = (sessionId: string) => `/sessions/${sessionId}/editor`;

/** Port publié et jeton du VS Code d'un poste (lus sur le conteneur). */
async function editorOf(containerId: string): Promise<{ port: number; token: string } | undefined> {
  const info = await docker.getContainer(containerId).inspect();
  const port = Number(info.NetworkSettings.Ports?.["3000/tcp"]?.[0]?.HostPort);
  const token = info.Config.Env?.find((e) => e.startsWith("VSCODE_TOKEN="))?.slice("VSCODE_TOKEN=".length);
  return port && token ? { port, token } : undefined;
}

/** Étapes affichées pendant le démarrage, propres à chaque environnement. */
function environmentSteps(lab: LabDefinition): { id: string; label: string }[] {
  if (lab.environment === "wazuh") {
    return [
      { id: "machines", label: "Démarrage des machines et certificats" },
      { id: "indexer", label: "Démarrage de l'indexer" },
      { id: "manager", label: "Démarrage du manager" },
      { id: "agent", label: "Enrôlement de l'agent" },
      { id: "detection", label: "Chargement des règles de détection" },
    ];
  }
  const { workers } = lab.cluster;
  return [
    { id: "nodes", label: workers ? `Démarrage des ${workers + 1} nœuds` : "Démarrage du nœud" },
    { id: "control-plane", label: "Initialisation du control plane (kubeadm init)" },
    ...(workers > 0 ? [{ id: "workers", label: workers > 1 ? "Ajout des workers (kubeadm join)" : "Ajout de node01 (kubeadm join)" }] : []),
    { id: "workspace", label: "Ouverture du terminal" },
    { id: "cluster-ready", label: "Attente que le cluster soit prêt" },
  ];
}

/** Ce dont un environnement a besoin pour créer ses conteneurs. */
interface ProvisionContext {
  network: string;
  name: (suffix: string) => string;
  /** Étiquettes d'un conteneur : session, regroupement dans Docker Desktop, rôle. */
  labelsFor: (service: string, role: string) => Record<string, string>;
}

class SessionManager {
  private sessions = new Map<string, Session>();

  list() {
    return [...this.sessions.values()].map((s) => this.toPublic(s));
  }

  get(id: string) {
    const session = this.sessions.get(id);
    if (!session) throw new HttpError(404, "Session introuvable ou expirée.");
    return session;
  }

  toPublic(s: Session) {
    return {
      id: s.id,
      labId: s.labId,
      status: s.status,
      steps: s.steps,
      error: s.error,
      results: s.results,
      // Accès à distance : le navigateur reçoit un chemin de ce service, pas un port de la machine.
      editor: s.status === "ready" && s.editor ? (config.editorProxy ? { path: editorPath(s.id), token: s.editor.token } : s.editor) : undefined,
      createdAt: new Date(s.createdAt).toISOString(),
      expiresAt: new Date(
        Math.min(s.lastActivityAt + config.idleTimeoutMs, s.createdAt + config.maxLifetimeMs),
      ).toISOString(),
    };
  }

  touch(session: Session) {
    session.lastActivityAt = Date.now();
  }

  /** Signe de vie de la page du lab : renouvelle le bail et annule un départ signalé. */
  heartbeat(id: string) {
    const session = this.get(id);
    session.leaseUntil = Date.now() + config.leaseMs;
    session.releasedAt = undefined;
  }

  /**
   * La page part (navigation, « Terminer », fermeture d'onglet) : le lab est détruit après un court délai,
   * sauf si la page revient entre-temps (rechargement, double montage React en dev, autre onglet ouvert).
   */
  release(id: string) {
    const session = this.sessions.get(id);
    if (!session || session.destroyed) return;
    const at = Date.now();
    session.releasedAt = at;
    setTimeout(() => {
      if (session.releasedAt === at && !session.destroyed) {
        console.info(`[session ${id}] arrêt : la page du lab a été quittée`);
        void this.destroy(id);
      }
    }, config.releaseGraceMs).unref();
  }

  /** Arrête tous les labs (arrêt du service). */
  async destroyAll() {
    await Promise.all([...this.sessions.keys()].map((id) => this.destroy(id)));
  }

  /** File d'attente : deux créations simultanées ne doivent pas dépasser la limite de labs. */
  private createQueue: Promise<unknown> = Promise.resolve();

  /** Crée (ou reprend) l'environnement d'un lab. */
  create(labId: string): Promise<Session> {
    const run = this.createQueue.then(() => this.createNow(labId));
    this.createQueue = run.catch(() => {});
    return run;
  }

  private async createNow(labId: string) {
    const lab = getLab(labId);
    if (!lab) throw new HttpError(404, `Lab inconnu : ${labId}`);

    const existing = [...this.sessions.values()].find((s) => s.labId === labId && s.status !== "error");
    if (existing) {
      this.touch(existing);
      existing.leaseUntil = Date.now() + config.leaseMs;
      existing.releasedAt = undefined;
      return existing;
    }

    // Libère de la place : les clusters consomment beaucoup de mémoire.
    const byAge = [...this.sessions.values()].sort((a, b) => a.lastActivityAt - b.lastActivityAt);
    while (byAge.length >= config.maxSessions) await this.destroy(byAge.shift()!.id);

    const steps: Step[] = [
      { id: "images", label: "Préparation des images", state: "pending" },
      { id: "network", label: "Création d'un réseau isolé", state: "pending" },
      ...environmentSteps(lab).map((s) => ({ ...s, state: "pending" as const })),
      ...(lab.setup ? [{ id: "setup", label: "Préparation de l'exercice", state: "pending" as const }] : []),
    ];

    const session: Session = {
      id: randomBytes(4).toString("hex"),
      labId,
      status: "provisioning",
      steps,
      createdAt: Date.now(),
      lastActivityAt: Date.now(),
      results: lab.tasks.map(() => false),
      destroyed: false,
      leaseUntil: Date.now() + config.leaseMs,
    };
    this.sessions.set(session.id, session);
    void this.provision(session, lab);
    return session;
  }

  private async step(session: Session, id: string, fn: () => Promise<void>) {
    const step = session.steps.find((s) => s.id === id);
    if (!step) return;
    if (session.destroyed) throw new Error("Session arrêtée");
    step.state = "running";
    await fn();
    if (session.destroyed) throw new Error("Session arrêtée");
    step.state = "done";
  }

  private async provision(session: Session, lab: LabDefinition) {
    // Échéance lue par le chien de garde (watchdog.ts) : durée de vie max + 10 min de marge.
    const deadline = String(Math.floor((session.createdAt + config.maxLifetimeMs) / 1000) + 600);
    const labels = { [sessionLabel]: session.id, [labLabel]: lab.id, [DEADLINE_LABEL]: deadline };
    void ensureWatchdog();
    const name = (suffix: string) => containerName(session, suffix);
    // Labels Compose : Docker Desktop regroupe les conteneurs des labs sous « cursus-labs ».
    const compose = (service: string) => ({
      "com.docker.compose.project": config.labsProject,
      "com.docker.compose.service": service,
      "com.docker.compose.container-number": "1",
      "com.docker.compose.oneoff": "False",
    });
    const network = name("net");
    const ctx: ProvisionContext = {
      network,
      name,
      labelsFor: (service, role) => ({ ...labels, ...compose(`${dockerSafe(lab.id)}-${service}`), [roleLabel]: role }),
    };

    try {
      await this.step(session, "images", () => ensureImages(lab.environment));

      await this.step(session, "network", async () => {
        await docker.createNetwork({ Name: network, Labels: labels });
      });

      if (lab.environment === "wazuh") await this.provisionWazuh(session, lab, ctx);
      else await this.provisionKubernetes(session, lab, ctx);

      await this.step(session, "setup", async () => {
        // 5 min : certains labs téléchargent des contrôleurs ou des binaires (mise à jour kubeadm : ~2 min sur une bonne connexion).
        const res = await runScript(session.workspaceId!, lab.setup!, { timeoutMs: 300_000 });
        if (res.exitCode !== 0) throw new Error(`Le script de préparation a échoué : ${res.stderr.trim() || res.stdout.trim()}`);
      });

      session.status = "ready";
      this.touch(session);
    } catch (error) {
      if (session.destroyed) {
        await removeSandboxResources(session.id);
        return;
      }
      const running = session.steps.find((s) => s.state === "running");
      if (running) running.state = "error";
      session.status = "error";
      session.error = (error as Error).message;
      console.error(`[session ${session.id}] échec du provisionnement :`, error);
      // On libère immédiatement la mémoire ; la session reste visible pour afficher l'erreur.
      await removeSandboxResources(session.id);
    }
  }

  /** Poste de travail : terminal, VS Code et fichiers de départ du lab. */
  private async createWorkspace(session: Session, lab: LabDefinition, { name, network, labelsFor }: ProvisionContext, env: string[] = []) {
    // VS Code (openvscode-server) écoute sur le port 3000 du poste. Il est publié sur
    // 127.0.0.1 seulement (port choisi par Docker) et protégé par un jeton propre au lab.
    const editorToken = randomBytes(24).toString("hex");
    const container = await docker.createContainer({
      name: name("poste"),
      Hostname: "lab",
      Image: config.workspace.name,
      Env: [...env, `VSCODE_TOKEN=${editorToken}`, ...(config.editorProxy ? [`VSCODE_BASE_PATH=${editorPath(session.id)}`] : [])],
      Labels: labelsFor("poste", "workspace"),
      ExposedPorts: { "3000/tcp": {} },
      HostConfig: { NetworkMode: network, PortBindings: { "3000/tcp": [{ HostIp: "127.0.0.1", HostPort: "" }] } },
    });
    await container.start();
    session.workspaceId = container.id;
    session.editor = await editorOf(container.id);
    await writeFile(container.id, "/etc/lab-motd", motd(lab), "644");
    // Fichiers de départ fournis par le lab (manifestes à compléter, exemples…).
    for (const [file, content] of Object.entries(lab.files)) await writeFile(container.id, file, content);
    return container.id;
  }

  /** Cluster kubeadm : un control plane et de 0 à 2 workers (cluster.ts). */
  private async provisionKubernetes(session: Session, lab: LabDefinition, ctx: ProvisionContext) {
    const nodes = labNodes(lab);
    const nodeIds = new Map<string, string>();
    const controlPlane = () => nodeIds.get("controlplane")!;
    const joinToken = bootstrapToken();

    // Tous les nœuds démarrent en même temps (systemd, containerd, kubelet).
    await this.step(session, "nodes", async () => {
      await Promise.all(
        nodes.map(async (node) => {
          const role = node === "controlplane" ? "controlplane" : "worker";
          const container = await docker.createContainer(nodeContainer({ name: ctx.name(node), hostname: node, network: ctx.network, labels: ctx.labelsFor(node, role) }));
          await container.start();
          nodeIds.set(node, container.id);
          await waitForNode(container.id);
        }),
      );
    });

    await this.step(session, "control-plane", () => initControlPlane(controlPlane(), joinToken, { untaint: lab.cluster.workers === 0 }));

    await this.step(session, "workers", async () => {
      await Promise.all(nodes.slice(1).map((node) => joinWorker(nodeIds.get(node)!, node, joinToken)));
    });

    await this.step(session, "workspace", async () => {
      // Réseau des Pods immédiat (sans attendre kindnet), puis kubeconfig admin du cluster.
      await bootstrapPodNetwork(controlPlane(), nodes.map((n) => ({ name: n, id: nodeIds.get(n)! })));
      const kubeconfig = await readAdminKubeconfig(controlPlane());
      const id = await this.createWorkspace(session, lab, ctx, [`KUBECONFIG=${KUBECONFIG}`]);
      await writeFile(id, KUBECONFIG, kubeconfig, "600");
    });

    await this.step(session, "cluster-ready", async () => {
      const expectedNodes = 1 + lab.cluster.workers;
      // Tous les nœuds Ready + compte de service "default" créé (sinon la création de Pods échoue).
      const script = `test "$(kubectl get nodes --no-headers 2>/dev/null | grep -c ' Ready')" -eq ${expectedNodes} && kubectl get serviceaccount default >/dev/null 2>&1`;
      for (let i = 0; i < 120; i++) {
        const res = await execCapture(session.workspaceId!, ["bash", "-c", script]);
        if (res.exitCode === 0) return;
        if (session.destroyed) return;
        await sleep(1000);
      }
      throw new Error("Le cluster n'est pas devenu prêt en 2 minutes.");
    });
  }

  /** Wazuh : indexer, manager et une machine surveillée (wazuh.ts). */
  private async provisionWazuh(session: Session, lab: LabDefinition, ctx: ProvisionContext) {
    const ids = {} as Record<(typeof WAZUH_MACHINES)[number], string>;
    const stopped = () => session.destroyed;

    await this.step(session, "machines", async () => {
      await Promise.all([
        ...WAZUH_MACHINES.map(async (machine) => {
          const container = await docker.createContainer(wazuhContainer({ name: ctx.name(machine), machine, network: ctx.network, labels: ctx.labelsFor(machine, machine) }));
          await container.start();
          ids[machine] = container.id;
        }),
        this.createWorkspace(session, lab, ctx),
      ]);
      await startWazuh(ids, session.workspaceId!);
    });
    await this.step(session, "indexer", () => waitForIndexer(session.workspaceId!, stopped));
    await this.step(session, "manager", () => startManager(ids, session.workspaceId!, stopped));
    await this.step(session, "agent", () => enrollAgent(ids, session.workspaceId!, stopped));
    await this.step(session, "detection", () => waitForDetection(ids, session.workspaceId!, stopped));
  }

  async checkTask(id: string, index: number, answer?: string) {
    const session = this.get(id);
    if (session.status !== "ready" || !session.workspaceId) throw new HttpError(409, "L'environnement n'est pas prêt.");
    const lab = getLab(session.labId);
    const task = lab?.tasks[index];
    if (!task) throw new HttpError(404, "Question inconnue.");
    this.touch(session);

    const run = (script: string) => runScript(session.workspaceId!, script);

    let passed: boolean;
    if (task.type === "task") {
      passed = (await run(task.check)).exitCode === 0;
    } else {
      if (typeof answer !== "string" || !answer.trim()) throw new HttpError(400, "Réponse manquante.");
      // Réponse attendue : fixe, ou lue dans le cluster au moment de la vérification.
      const expected = task.answerCmd ? (await run(task.answerCmd)).stdout : (task.answer ?? "");
      passed = normalize(answer) === normalize(expected);
    }
    if (passed) session.results[index] = true;
    return { passed, results: session.results };
  }

  /** Poste de travail d'une session prête (navigateur, instantané pour l'assistant). */
  workspaceOf(id: string) {
    const session = this.get(id);
    if (session.status !== "ready" || !session.workspaceId) throw new HttpError(409, "L'environnement n'est pas prêt.");
    this.touch(session);
    return session.workspaceId;
  }

  async destroy(id: string) {
    const session = this.sessions.get(id);
    if (!session) return;
    session.destroyed = true;
    this.sessions.delete(id);
    await removeSandboxResources(id);
  }

  /** Détruit les labs abandonnés, inactifs ou trop anciens ; garde le chien de garde en vie tant qu'il y a des labs. */
  async reap() {
    if (this.sessions.size) void ensureWatchdog();
    const now = Date.now();
    for (const s of this.sessions.values()) {
      const idle = now - s.lastActivityAt > config.idleTimeoutMs;
      const tooOld = now - s.createdAt > config.maxLifetimeMs;
      const failed = s.status === "error" && now - s.lastActivityAt > 10 * 60_000;
      const abandoned = now > s.leaseUntil;
      const released = s.releasedAt !== undefined && now - s.releasedAt > config.releaseGraceMs;
      if (idle || tooOld || failed || abandoned || released) {
        const why = abandoned ? "plus de signe de vie de la page" : released ? "page quittée" : idle ? "inactivité" : tooOld ? "durée max" : "erreur";
        console.info(`[session ${s.id}] arrêt automatique (${why})`);
        await this.destroy(s.id);
      }
    }
  }

  /**
   * Au démarrage du service : reprend les labs encore en cours (ex : redémarrage
   * en dev) et supprime les restes de labs incomplets.
   */
  async adopt() {
    const containers = await docker.listContainers({ all: true, filters: { label: [sessionLabel] } });
    const bySession = Map.groupBy(containers, (c) => c.Labels[sessionLabel]);
    for (const [id, list] of bySession) {
      const workspace = list.find((c) => c.Labels[roleLabel] === "workspace" && c.State === "running");
      const labId = list[0].Labels[labLabel];
      const lab = labId ? getLab(labId) : undefined;
      const allRunning = list.every((c) => c.State === "running");
      if (workspace && lab && allRunning) {
        this.sessions.set(id, {
          id,
          labId: lab.id,
          status: "ready",
          steps: [],
          createdAt: Date.now(),
          lastActivityAt: Date.now(),
          workspaceId: workspace.Id,
          editor: await editorOf(workspace.Id),
          results: lab.tasks.map(() => false),
          destroyed: false,
          // La page a un bail complet pour se manifester ; sinon le lab repris est détruit.
          leaseUntil: Date.now() + config.leaseMs,
        });
        console.info(`[session ${id}] lab « ${lab.id} » repris`);
        void ensureWatchdog();
      } else {
        await removeSandboxResources(id);
      }
    }
  }
}

export const sessions = new SessionManager();
