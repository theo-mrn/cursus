import fs from "node:fs";
import path from "node:path";
import { loadCatalog, PLAYGROUNDS_DIR, STEP_FILES } from "./catalog.ts";
import { LAB_ENVIRONMENTS } from "./constants.ts";
import { fail } from "./errors.ts";
import { listDirs, readYaml, str, walkFiles } from "./fs-utils.ts";
import type { LabDefinition, LabEnvironment, LabTask } from "./types.ts";

/** Référence d'un lab : id d'étape « cours/chapitre/étape » ou « playgrounds/<nom> ». */
export const LAB_REF = /^[a-z0-9][a-z0-9-]*(\/[a-z0-9][a-z0-9-]*){1,2}$/;
export const PLAYGROUNDS = "playgrounds";
const MAX_WORKERS = 2;

/** Machines d'un lab : controlplane, puis node01, node02… ; ou celles de Wazuh. */
export function labNodes(lab: Pick<LabDefinition, "environment" | "cluster">): string[] {
  if (lab.environment === "wazuh") return ["indexer", "manager", "agent", "dashboard"];
  return ["controlplane", ...Array.from({ length: lab.cluster.workers }, (_, i) => `node${String(i + 1).padStart(2, "0")}`)];
}

/** Nœud pour atteindre une appli (NodePort…) : le premier worker, sinon le control plane. */
export function defaultNode(lab: Pick<LabDefinition, "environment" | "cluster">): string {
  const nodes = labNodes(lab);
  return nodes[1] ?? nodes[0];
}

function parseTask(file: string, t: Record<string, unknown>, i: number): LabTask {
  const where = `question ${i + 1}`;
  const title = str(t.title);
  if (!title) fail(file, `${where} : \`title\` manquant`);
  const base = { title, hint: str(t.hint), solution: str(t.solution), solve: str(t.solve) };
  const type = (t.type ?? "task") as string;
  const answer = t.answer !== undefined ? String(t.answer) : undefined;
  const answerCmd = str(t.answer_cmd);

  if (type === "task") {
    const check = str(t.check);
    if (!check) fail(file, `${where} : \`check\` manquant`);
    return { ...base, type, check };
  }
  if (type === "choice" || type === "input") {
    if (!answer && !answerCmd) fail(file, `${where} : \`answer\` ou \`answer_cmd\` requis`);
    if (type === "choice") {
      if (!Array.isArray(t.options) || t.options.length < 2) fail(file, `${where} : au moins 2 \`options\``);
      return { ...base, type, options: t.options.map(String), answer, answerCmd };
    }
    return { ...base, type, answer, answerCmd };
  }
  fail(file, `${where} : type inconnu « ${type} » (task, choice ou input)`);
}

/** Fichiers de départ : le dossier fichiers/ de l'étape, recopié dans /root du poste. */
function readStarterFiles(dir: string): Record<string, string> {
  const base = path.join(dir, STEP_FILES.labFiles);
  return Object.fromEntries(walkFiles(base).map((rel) => [path.posix.join("/root", rel.split(path.sep).join("/")), fs.readFileSync(path.join(base, rel), "utf8")]));
}

function parseEnvironment(file: string, raw: Record<string, unknown>): Pick<LabDefinition, "environment" | "cluster"> {
  const environment = (raw.environment ?? "kubernetes") as LabEnvironment;
  if (!LAB_ENVIRONMENTS.includes(environment)) fail(file, `\`environment\` doit valoir ${LAB_ENVIRONMENTS.join(" ou ")}`);
  if (environment !== "kubernetes" && raw.cluster !== undefined) fail(file, `\`cluster\` ne s'utilise qu'avec l'environnement kubernetes`);
  const workers = Number((raw.cluster as { workers?: unknown } | undefined)?.workers ?? 0);
  if (!Number.isInteger(workers) || workers < 0 || workers > MAX_WORKERS) fail(file, `\`cluster.workers\` doit valoir de 0 à ${MAX_WORKERS}`);
  return { environment, cluster: { workers } };
}

/** Lab d'une étape : lab.yaml (environnement, préparation, questions) + fichiers/ ; titre et description viennent de l'étape. */
export function parseStepLab(dir: string, meta: { id: string; title: string; description?: string }): LabDefinition {
  const file = path.join(dir, STEP_FILES.lab);
  const raw = readYaml(file);
  const tasks = Array.isArray(raw.tasks) ? raw.tasks : [];
  if (tasks.length === 0) fail(file, "`tasks` doit contenir au moins une question");
  if (raw.title !== undefined || raw.description !== undefined) fail(file, "`title` / `description` vont dans l'en-tête de index.mdx, pas dans lab.yaml");
  if (raw.files !== undefined) fail(file, `\`files\` : mets les fichiers de départ dans le dossier ${STEP_FILES.labFiles}/`);
  return {
    id: meta.id,
    title: meta.title,
    description: meta.description,
    playground: false,
    ...parseEnvironment(file, raw),
    setup: str(raw.setup),
    files: readStarterFiles(dir),
    tasks: tasks.map((t: Record<string, unknown>, i: number) => parseTask(file, t, i)),
  };
}

/** Playground : cours/NN-<cours>/playgrounds/<nom>.yaml (title, description, environment ou cluster). Référence : « playgrounds/<nom> ». */
export function parsePlayground(file: string): LabDefinition {
  const raw = readYaml(file);
  const title = str(raw.title);
  if (!title) fail(file, "`title` manquant");
  return {
    id: `${PLAYGROUNDS}/${path.basename(file, ".yaml")}`,
    title,
    description: str(raw.description),
    playground: true,
    ...parseEnvironment(file, raw),
    setup: str(raw.setup),
    files: {},
    tasks: [],
  };
}

/** Fichiers de playgrounds de tous les cours (le nom de fichier est unique dans tout le contenu). */
export function listPlaygroundFiles(contentDir: string): string[] {
  const courses = path.join(contentDir, "cours");
  return listDirs(courses).flatMap((c) => {
    const dir = path.join(courses, c, PLAYGROUNDS_DIR);
    return fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith(".yaml")).sort().map((f) => path.join(dir, f)) : [];
  });
}

/** Références de tous les labs : étapes « lab » des cours, puis playgrounds. */
export function listLabRefs(contentDir: string): string[] {
  const steps = loadCatalog(contentDir).lessons.filter((l) => l.type === "lab").map((l) => l.id);
  return [...steps, ...listPlaygroundFiles(contentDir).map((f) => `${PLAYGROUNDS}/${path.basename(f, ".yaml")}`)];
}

/** Lab complet (questions et réponses comprises), relu à chaque appel : on peut l'éditer à chaud. */
export function loadLab(contentDir: string, ref: string): LabDefinition | undefined {
  if (!LAB_REF.test(ref)) return undefined;
  if (ref.startsWith(`${PLAYGROUNDS}/`)) {
    const file = listPlaygroundFiles(contentDir).find((f) => `${PLAYGROUNDS}/${path.basename(f, ".yaml")}` === ref);
    return file ? parsePlayground(file) : undefined;
  }
  const step = loadCatalog(contentDir).lessonsById.get(ref);
  if (!step || step.type !== "lab" || !step.dir) return undefined;
  return parseStepLab(step.dir, step);
}
