import { PassThrough } from "node:stream";
import Docker from "dockerode";
import { config } from "./config.ts";

// Respecte DOCKER_HOST, sinon /var/run/docker.sock ou ~/.docker/run/docker.sock (Docker Desktop).
export const docker = new Docker();

export async function imageExists(name: string) {
  try {
    await docker.getImage(name).inspect();
    return true;
  } catch {
    return false;
  }
}

export async function pullImage(name: string) {
  const stream = await docker.pull(name);
  await new Promise<void>((resolve, reject) =>
    docker.modem.followProgress(stream, (err) => (err ? reject(err) : resolve())),
  );
}

/** Construit une image à partir d'un dossier de images/ (ex: le poste de travail). */
export async function buildImage(name: string, contextDir: string, files: string[]) {
  const stream = await docker.buildImage({ context: contextDir, src: files }, { t: name, labels: { [config.label]: "image" } });
  await new Promise<void>((resolve, reject) =>
    docker.modem.followProgress(stream, (err, output) => {
      const failed = (output as { error?: string }[] | undefined)?.find((o) => o.error);
      if (err || failed) reject(err ?? new Error(failed!.error));
      else resolve();
    }),
  );
}

export interface ExecResult {
  exitCode: number;
  stdout: string;
  stderr: string;
}

/** Exécute une commande dans un conteneur et récupère sa sortie (sans TTY). */
export async function execCapture(
  containerId: string,
  cmd: string[],
  { timeoutMs = 20_000, env }: { timeoutMs?: number; env?: string[] } = {},
): Promise<ExecResult> {
  const exec = await docker.getContainer(containerId).exec({
    Cmd: cmd,
    Env: env,
    AttachStdout: true,
    AttachStderr: true,
  });
  const stream = await exec.start({ hijack: true, stdin: false });
  const out = new PassThrough();
  const err = new PassThrough();
  let stdout = "";
  let stderr = "";
  out.on("data", (c: Buffer) => (stdout += c.toString()));
  err.on("data", (c: Buffer) => (stderr += c.toString()));
  docker.modem.demuxStream(stream, out, err);

  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      stream.destroy();
      reject(new Error(`Délai dépassé (${timeoutMs / 1000}s) pour : ${cmd.join(" ")}`));
    }, timeoutMs);
    stream.on("end", () => {
      clearTimeout(timer);
      resolve();
    });
    stream.on("error", (e) => {
      clearTimeout(timer);
      reject(e);
    });
  });

  const { ExitCode } = await exec.inspect();
  return { exitCode: ExitCode ?? 1, stdout, stderr };
}

/** Supprime toutes les ressources Docker d'une session (ou toutes si sessionId est omis). */
export async function removeSandboxResources(sessionId?: string) {
  const filter = { label: [sessionId ? `${config.label}.session=${sessionId}` : `${config.label}.session`] };
  const containers = await docker.listContainers({ all: true, filters: filter });
  await Promise.all(containers.map((c) => docker.getContainer(c.Id).remove({ force: true, v: true }).catch(() => {})));
  const networks = await docker.listNetworks({ filters: filter });
  await Promise.all(networks.map((n) => docker.getNetwork(n.Id).remove().catch(() => {})));
  return containers.length;
}

/** Mode strict : la moindre ligne en échec fait échouer le script (et donc la vérification). */
export const strict = (script: string) => `set -eo pipefail\n${script}`;

/**
 * Lance un script bash dans un conteneur (le poste a déjà KUBECONFIG dans son environnement).
 * Ne lève jamais : un délai dépassé ou une erreur Docker donnent un code de sortie non nul.
 */
export function runScript(containerId: string, script: string, { timeoutMs = 30_000, strictMode = true } = {}): Promise<ExecResult> {
  return execCapture(containerId, ["bash", "-c", strictMode ? strict(script) : script], { timeoutMs }).catch((e: Error) => ({
    exitCode: 124,
    stdout: "",
    stderr: e.message,
  }));
}
