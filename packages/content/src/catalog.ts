import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { LAB_ENVIRONMENTS } from "./constants.ts";
import { fail } from "./errors.ts";
import { listDirs, parseOrdered, readYaml, str } from "./fs-utils.ts";
import type { Catalog, Lesson, LessonMeta, LessonType, ModuleMeta, TrackMeta } from "./types.ts";

/**
 * Organisation du contenu :
 *
 *   cours/NN-<cours>/cours.yaml                     fiche du cours
 *   cours/NN-<cours>/NN-<chapitre>/chapitre.yaml    fiche du chapitre
 *   …/NN-<chapitre>/NN-<étape>.mdx                  leçon (ou vidéo : `type: video`)
 *   …/NN-<chapitre>/NN-<étape>/index.mdx            étape en dossier, avec :
 *        quiz.yaml   → quiz
 *        lab.yaml    → lab (+ fichiers/ : fichiers de départ du poste)
 *   cours/NN-<cours>/playgrounds/<nom>.yaml         clusters libres du cours
 *   cours/NN-<cours>/videos/<nom>/video.yaml        sources des vidéos (voir packages/video)
 *   cours/NN-<cours>/schemas/<nom>.html             sources des schémas récapitulatifs (idem)
 *
 * Le type d'une étape se déduit de son dossier ; les numéros NN fixent l'ordre et
 * ne font pas partie des identifiants (on peut réordonner sans perdre la progression).
 */
export const STEP_FILES = { quiz: "quiz.yaml", lab: "lab.yaml", lessonIndex: "index.mdx", labFiles: "fichiers" } as const;

/** Dossier des playgrounds d'un cours. */
export const PLAYGROUNDS_DIR = "playgrounds";
/** Dossier des sources vidéo d'un cours. */
export const VIDEOS_DIR = "videos";
/** Dossier des sources des schémas récapitulatifs d'un cours. */
export const SCHEMAS_DIR = "schemas";
/** Dossiers d'un cours qui ne sont pas des chapitres. */
const COURSE_RESOURCE_DIRS: readonly string[] = [PLAYGROUNDS_DIR, VIDEOS_DIR, SCHEMAS_DIR];

/** Les dossiers de chapitres d'un cours. */
export function chapterDirs(trackDir: string): string[] {
  return listDirs(trackDir).filter((d) => !COURSE_RESOURCE_DIRS.includes(d));
}

function stepType(file: string, dir: string | undefined, declared: unknown): LessonType {
  if (dir && fs.existsSync(path.join(dir, STEP_FILES.lab))) return "lab";
  if (dir && fs.existsSync(path.join(dir, STEP_FILES.quiz))) return "quiz";
  if (declared === "quiz" || declared === "lab") fail(file, `\`type: ${declared}\` : mets l'étape dans un dossier avec ${declared === "quiz" ? STEP_FILES.quiz : STEP_FILES.lab}`);
  if (declared !== undefined && declared !== "video" && declared !== "lecon") fail(file, `\`type\` inconnu « ${String(declared)} » (seul « video » se déclare ; quiz et lab se déduisent du dossier)`);
  return declared === "video" ? "video" : "lecon";
}

function loadStep(trackSlug: string, moduleSlug: string, moduleDir: string, entry: string): LessonMeta | undefined {
  const full = path.join(moduleDir, entry);
  const isDir = fs.statSync(full).isDirectory();
  if (!isDir && !entry.endsWith(".mdx")) return undefined;
  const file = isDir ? path.join(full, STEP_FILES.lessonIndex) : full;
  if (isDir && !fs.existsSync(file)) fail(path.join(full, STEP_FILES.lessonIndex), "fichier manquant : chaque étape en dossier a un index.mdx");

  const { order, slug } = parseOrdered(entry);
  const { data } = matter(fs.readFileSync(file, "utf8"));
  const type = stepType(file, isDir ? full : undefined, data.type);
  const id = `${trackSlug}/${moduleSlug}/${slug}`;
  return {
    id,
    trackSlug,
    moduleSlug,
    slug,
    title: str(data.title) ?? slug,
    description: str(data.description),
    duration: Number(data.duration ?? 5),
    type,
    videos: (Array.isArray(data.video) ? data.video : [data.video]).map(str).filter((v): v is string => !!v),
    lab: type === "lab" ? id : undefined,
    order,
    href: `/parcours/${trackSlug}/${moduleSlug}/${slug}`,
    file,
    dir: isDir ? full : undefined,
  };
}

function loadModule(trackSlug: string, trackDir: string, dirName: string): ModuleMeta {
  const { order, slug } = parseOrdered(dirName);
  const moduleDir = path.join(trackDir, dirName);
  const infoFile = path.join(moduleDir, "chapitre.yaml");
  const info = fs.existsSync(infoFile) ? readYaml(infoFile) : {};
  const lessons = fs
    .readdirSync(moduleDir)
    .filter((e) => !e.startsWith(".") && e !== "chapitre.yaml")
    .sort()
    .flatMap((e) => loadStep(trackSlug, slug, moduleDir, e) ?? []);
  return { slug, order, title: str(info.title) ?? slug, description: str(info.description), lessons };
}

function loadTrack(coursesDir: string, dirName: string): TrackMeta {
  const { order, slug } = parseOrdered(dirName);
  const trackDir = path.join(coursesDir, dirName);
  const infoFile = path.join(trackDir, "cours.yaml");
  const info = fs.existsSync(infoFile) ? readYaml(infoFile) : {};
  const modules = chapterDirs(trackDir).map((d) => loadModule(slug, trackDir, d));
  const lessons = modules.flatMap((m) => m.lessons);
  return {
    slug,
    order,
    title: str(info.title) ?? slug,
    tagline: str(info.tagline) ?? "",
    description: str(info.description) ?? "",
    level: str(info.level) ?? "Débutant",
    command: str(info.command) ?? `cursus start ${slug}`,
    category: str(info.category) ?? "DevOps",
    environment: LAB_ENVIRONMENTS.find((e) => e === info.environment) ?? "kubernetes",
    prerequisites: str(info.prerequisites),
    href: `/parcours/${slug}`,
    modules,
    lessons,
    duration: lessons.reduce((acc, l) => acc + l.duration, 0),
  };
}

/** Tout le catalogue (métadonnées seulement : le corps des étapes est lu à la demande). */
export function loadCatalog(contentDir: string): Catalog {
  const tracks = listDirs(path.join(contentDir, "cours")).map((d) => loadTrack(path.join(contentDir, "cours"), d));
  const lessons = tracks.flatMap((t) => t.lessons);
  return { tracks, lessons, lessonsById: new Map(lessons.map((l) => [l.id, l])) };
}

/** Une étape avec son corps MDX, son cours, son chapitre et ses voisines. */
export function readLesson(catalog: Catalog, id: string): Lesson | undefined {
  const meta = catalog.lessonsById.get(id);
  if (!meta) return undefined;
  const track = catalog.tracks.find((t) => t.slug === meta.trackSlug)!;
  const module = track.modules.find((m) => m.slug === meta.moduleSlug)!;
  const index = track.lessons.indexOf(meta);
  const { content } = matter(fs.readFileSync(meta.file, "utf8"));
  return { meta, track, module, source: content, prev: track.lessons[index - 1], next: track.lessons[index + 1] };
}
