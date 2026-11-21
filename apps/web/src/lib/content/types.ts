export const LESSON_TYPES = ["lecon", "video", "quiz", "lab"] as const;
export type LessonType = (typeof LESSON_TYPES)[number];

export const LESSON_TYPE_LABELS: Record<LessonType, string> = {
  lecon: "Leçon",
  video: "Vidéo",
  quiz: "QCM",
  lab: "Lab pratique",
};

export interface LessonMeta {
  /** Identifiant stable, utilisé en base : "kubernetes/pods/premier-pod" */
  id: string;
  trackSlug: string;
  moduleSlug: string;
  slug: string;
  title: string;
  description?: string;
  /** Durée estimée en minutes */
  duration: number;
  type: LessonType;
  /** Chemin (dans /public) ou URL de la vidéo associée */
  video?: string;
  /** Identifiant du lab interactif associé (phase 2) */
  lab?: string;
  order: number;
  href: string;
}

export interface ModuleMeta {
  slug: string;
  title: string;
  description?: string;
  order: number;
  lessons: LessonMeta[];
}

export interface TrackMeta {
  slug: string;
  title: string;
  tagline: string;
  description: string;
  level: string;
  order: number;
  href: string;
  modules: ModuleMeta[];
  lessons: LessonMeta[];
  duration: number;
}

export interface Lesson {
  meta: LessonMeta;
  track: TrackMeta;
  module: ModuleMeta;
  source: string;
  prev?: LessonMeta;
  next?: LessonMeta;
}

export interface GlossaryEntry {
  id: string;
  /** Terme officiel (souvent anglais), tel qu'on le croise dans la doc et les commandes */
  term: string;
  /** Traduction / équivalent français */
  fr: string;
  definition: string;
  aliases?: string[];
}
