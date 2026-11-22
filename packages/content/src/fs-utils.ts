import fs from "node:fs";
import path from "node:path";
import YAML from "yaml";
import { fail } from "./errors.ts";

/** « 02-pods » → { order: 2, slug: "pods" } ; sans préfixe, l'élément passe en dernier. */
export function parseOrdered(name: string) {
  const match = /^(\d+)-(.+?)(\.mdx)?$/.exec(name);
  if (match) return { order: Number(match[1]), slug: match[2], prefixed: true };
  return { order: Number.MAX_SAFE_INTEGER, slug: name.replace(/\.mdx$/, ""), prefixed: false };
}

export function listDirs(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith("."))
    .map((d) => d.name)
    .sort();
}

export function readYaml(file: string): Record<string, unknown> {
  try {
    const data = YAML.parse(fs.readFileSync(file, "utf8")) as unknown;
    if (data === null || data === undefined) return {};
    if (typeof data !== "object" || Array.isArray(data)) fail(file, "le fichier doit contenir des clés (« clé: valeur »)");
    return data as Record<string, unknown>;
  } catch (e) {
    if (e instanceof Error && e.name === "ContentError") throw e;
    fail(file, `YAML invalide (${(e as Error).message.split("\n")[0]})`);
  }
}

export const str = (v: unknown) => (typeof v === "string" && v.trim() ? v : undefined);

/** Tous les fichiers d'un dossier, récursivement (chemins relatifs, triés). */
export function walkFiles(dir: string, base = dir): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((d) => (d.isDirectory() ? walkFiles(path.join(dir, d.name), base) : [path.relative(base, path.join(dir, d.name))]))
    .sort();
}
