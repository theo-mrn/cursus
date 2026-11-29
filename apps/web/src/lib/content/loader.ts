import "server-only";
import path from "node:path";
import { cache } from "react";
import { loadCatalog, parseQuiz, readLesson, type Lesson, type LessonMeta, type Quiz, type TrackMeta } from "@cursus/content";

/** Dossier du contenu (racine du monorepo), partagé avec le service des labs. */
export const CONTENT_DIR = process.env.CONTENT_DIR ?? path.join(process.cwd(), "..", "..", "content");

/**
 * Catalogue lu une seule fois par requête (React cache) : une page appelle ces fonctions
 * des dizaines de fois. En dev, chaque requête relit les fichiers : l'édition est immédiate.
 */
const catalog = cache(() => loadCatalog(CONTENT_DIR));

export function getTracks(): TrackMeta[] {
  return catalog().tracks;
}

export function getTrack(slug: string): TrackMeta | undefined {
  return getTracks().find((t) => t.slug === slug);
}

export function getAllLessons(): LessonMeta[] {
  return catalog().lessons;
}

export function getLessonMeta(id: string): LessonMeta | undefined {
  return catalog().lessonsById.get(id);
}

export function getLesson(trackSlug: string, moduleSlug: string, lessonSlug: string): Lesson | undefined {
  return readLesson(catalog(), `${trackSlug}/${moduleSlug}/${lessonSlug}`);
}

/** Questions d'une étape « quiz » (quiz.yaml). */
export function getQuiz(lesson: LessonMeta): Quiz | undefined {
  return lesson.type === "quiz" && lesson.dir ? parseQuiz(lesson.dir) : undefined;
}
