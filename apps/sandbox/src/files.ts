import { execCapture } from "./docker.ts";
import { HttpError } from "./errors.ts";

/**
 * Écrit un fichier dans un conteneur (fichiers de départ d'un lab, kubeconfig…).
 * Chemin et contenu passent en arguments : jamais interpolés dans le script.
 */
export async function writeFile(containerId: string, file: string, content: string, mode?: string) {
  const b64 = Buffer.from(content, "utf-8").toString("base64");
  const script = `mkdir -p -- "$(dirname -- "$1")" && printf '%s' "$2" | base64 -d > "$1"${mode ? ` && chmod ${mode} -- "$1"` : ""}`;
  const res = await execCapture(containerId, ["sh", "-c", script, "_", file, b64]);
  if (res.exitCode !== 0) throw new HttpError(500, res.stderr.trim() || "Écriture impossible.");
}
