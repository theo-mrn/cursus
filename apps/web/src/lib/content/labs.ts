import "server-only";
import path from "node:path";
import { LAB_REF, labNodes, listPlaygroundFiles, parsePlayground, parseStepLab, PLAYGROUNDS, type LabDefinition } from "@cursus/content";
import { CONTENT_DIR, getAllLessons, getLessonMeta } from "./loader";
import type { LessonMeta } from "./types";

export type LabQuestionType = LabDefinition["tasks"][number]["type"];

/**
 * Vue « publique » d'un lab : ce qu'on affiche à l'apprenant. Scripts de vérification,
 * préparation et bonnes réponses restent dans le service sandbox.
 */
export interface LabInfo {
  /** Référence : id de l'étape (« cours/chapitre/étape ») ou « playgrounds/<nom> » */
  id: string;
  title: string;
  description?: string;
  playground: boolean;
  environment: LabDefinition["environment"];
  /** Machines : controlplane, node01… ou indexer, manager, agent (même règle que le service sandbox) */
  nodes: string[];
  tasks: { type: LabQuestionType; title: string; hint?: string; solution?: string; options?: string[] }[];
  /** Où ouvrir le lab : son étape dans le cours, ou la page du playground */
  href: string;
  /** Étape du cours qui est ce lab */
  lesson?: LessonMeta;
}

function toInfo(lab: LabDefinition): LabInfo {
  const lesson = lab.playground ? undefined : getLessonMeta(lab.id);
  return {
    id: lab.id,
    title: lab.title,
    description: lab.description,
    playground: lab.playground,
    environment: lab.environment,
    nodes: labNodes(lab),
    tasks: lab.tasks.map((t) => ({ type: t.type, title: t.title, hint: t.hint, solution: t.solution, options: t.type === "choice" ? t.options : undefined })),
    href: lesson?.href ?? `/${lab.id}`,
    lesson,
  };
}

/** Lab par sa référence ; s'appuie sur le catalogue déjà en cache pour la requête. */
export function getLab(ref: string): LabInfo | undefined {
  if (!LAB_REF.test(ref)) return undefined;
  if (ref.startsWith(`${PLAYGROUNDS}/`)) {
    const file = listPlaygroundFiles(CONTENT_DIR).find((f) => `${PLAYGROUNDS}/${path.basename(f, ".yaml")}` === ref);
    return file ? toInfo(parsePlayground(file)) : undefined;
  }
  const step = getLessonMeta(ref);
  return step?.type === "lab" && step.dir ? toInfo(parseStepLab(step.dir, step)) : undefined;
}

export function getLabIds(): string[] {
  const playgrounds = listPlaygroundFiles(CONTENT_DIR).map((f) => `${PLAYGROUNDS}/${path.basename(f, ".yaml")}`);
  return [...getAllLessons().filter((l) => l.type === "lab").map((l) => l.id), ...playgrounds];
}

/** Tous les labs : étapes « lab » des cours, puis playgrounds. */
function getAllLabs(): LabInfo[] {
  return getLabIds().flatMap((ref) => getLab(ref) ?? []);
}

/** Les labs à questions (étapes des cours). */
export function getLabs(): LabInfo[] {
  return getAllLabs().filter((l) => !l.playground);
}

export function getPlaygrounds(): LabInfo[] {
  return getAllLabs()
    .filter((l) => l.playground)
    .sort((a, b) => a.environment.localeCompare(b.environment) || a.nodes.length - b.nodes.length);
}

/** Playground par son nom (URL /playgrounds/<nom>). */
export function getPlayground(name: string): LabInfo | undefined {
  return getLab(`${PLAYGROUNDS}/${name}`);
}

export { labNodes };
