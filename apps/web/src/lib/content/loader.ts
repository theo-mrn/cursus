import "server-only";
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import {
  LESSON_TYPES,
  type GlossaryEntry,
  type Lesson,
  type LessonMeta,
  type LessonType,
  type ModuleMeta,
  type TrackMeta,
} from "./types";

/**
 * Le contenu vit à la racine du monorepo (`/content`) pour pouvoir être partagé
 * plus tard avec le service de sandboxes et le pipeline de génération de cours.
 *
 * On utilise volontairement l'API synchrone de `fs` : Next.js l'intègre au prérendu
 * sans cache explicite, et en dev chaque requête relit les fichiers (édition à chaud).
 */
export const CONTENT_DIR = process.env.CONTENT_DIR ?? path.join(process.cwd(), "..", "..", "content");
const TRACKS_DIR = path.join(CONTENT_DIR, "parcours");

/** "01-pods" -> { order: 1, slug: "pods" } */
function parseOrdered(name: string) {
  const match = name.match(/^(\d+)-(.+?)(\.mdx?)?$/);
  if (match) return { order: Number(match[1]), slug: match[2] };
  return { order: Number.MAX_SAFE_INTEGER, slug: name.replace(/\.mdx?$/, "") };
}

function readJson<T>(file: string, fallback: T): T {
  if (!fs.existsSync(file)) return fallback;
  return JSON.parse(fs.readFileSync(file, "utf-8")) as T;
}

function listDirs(dir: string) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();
}

function asLessonType(value: unknown): LessonType {
  return LESSON_TYPES.includes(value as LessonType) ? (value as LessonType) : "lecon";
}

interface LessonFile {
  meta: LessonMeta;
  file: string;
}

function loadModule(trackSlug: string, trackDir: string, dirName: string): ModuleMeta & { files: LessonFile[] } {
  const { order, slug } = parseOrdered(dirName);
  const moduleDir = path.join(trackDir, dirName);
  const info = readJson<{ title?: string; description?: string }>(path.join(moduleDir, "module.json"), {});

  const files: LessonFile[] = fs
    .readdirSync(moduleDir)
    .filter((f) => /\.mdx?$/.test(f))
    .sort()
    .map((fileName) => {
      const file = path.join(moduleDir, fileName);
      const { data } = matter(fs.readFileSync(file, "utf-8"));
      const parsed = parseOrdered(fileName);
      const meta: LessonMeta = {
        id: `${trackSlug}/${slug}/${parsed.slug}`,
        trackSlug,
        moduleSlug: slug,
        slug: parsed.slug,
        title: String(data.title ?? parsed.slug),
        description: data.description ? String(data.description) : undefined,
        duration: Number(data.duration ?? 5),
        type: asLessonType(data.type),
        video: data.video ? String(data.video) : undefined,
        lab: data.lab ? String(data.lab) : undefined,
        order: parsed.order,
        href: `/parcours/${trackSlug}/${slug}/${parsed.slug}`,
      };
      return { meta, file };
    });

  return {
    slug,
    order,
    title: info.title ?? slug,
    description: info.description,
    lessons: files.map((f) => f.meta),
    files,
  };
}

function loadTrack(dirName: string) {
  const { order, slug } = parseOrdered(dirName);
  const trackDir = path.join(TRACKS_DIR, dirName);
  const info = readJson<Partial<Pick<TrackMeta, "title" | "tagline" | "description" | "level">>>(
    path.join(trackDir, "parcours.json"),
    {},
  );
  const modules = listDirs(trackDir).map((d) => loadModule(slug, trackDir, d));
  const lessons = modules.flatMap((m) => m.lessons);

  const track: TrackMeta = {
    slug,
    order,
    title: info.title ?? slug,
    tagline: info.tagline ?? "",
    description: info.description ?? "",
    level: info.level ?? "Débutant",
    href: `/parcours/${slug}`,
    modules: modules.map((m) => ({
      slug: m.slug,
      order: m.order,
      title: m.title,
      description: m.description,
      lessons: m.lessons,
    })),
    lessons,
    duration: lessons.reduce((acc, l) => acc + l.duration, 0),
  };
  const files = new Map(modules.flatMap((m) => m.files.map((f) => [f.meta.id, f.file] as const)));
  return { track, files };
}

function loadAll() {
  return listDirs(TRACKS_DIR).map(loadTrack);
}

export function getTracks(): TrackMeta[] {
  return loadAll().map((t) => t.track);
}

export function getTrack(slug: string): TrackMeta | undefined {
  return getTracks().find((t) => t.slug === slug);
}

export function getAllLessons(): LessonMeta[] {
  return getTracks().flatMap((t) => t.lessons);
}

export function getLessonMeta(id: string): LessonMeta | undefined {
  return getAllLessons().find((l) => l.id === id);
}

export function getLesson(trackSlug: string, moduleSlug: string, lessonSlug: string): Lesson | undefined {
  const id = `${trackSlug}/${moduleSlug}/${lessonSlug}`;
  const entry = loadAll().find((t) => t.track.slug === trackSlug);
  const file = entry?.files.get(id);
  if (!entry || !file) return undefined;

  const { track } = entry;
  const index = track.lessons.findIndex((l) => l.id === id);
  const meta = track.lessons[index];
  const mod = track.modules.find((m) => m.slug === moduleSlug)!;
  const { content } = matter(fs.readFileSync(file, "utf-8"));

  return {
    meta,
    track,
    module: mod,
    source: content,
    prev: track.lessons[index - 1],
    next: track.lessons[index + 1],
  };
}

export function getGlossary(): GlossaryEntry[] {
  const entries = readJson<GlossaryEntry[]>(path.join(CONTENT_DIR, "glossaire.json"), []);
  return [...entries].sort((a, b) => a.term.localeCompare(b.term, "fr"));
}
