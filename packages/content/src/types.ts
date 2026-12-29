/**
 * Modèle du contenu. Un cours est fait de chapitres, un chapitre d'étapes.
 * Chaque étape a un type : leçon, vidéo, quiz ou lab.
 *
 * Vocabulaire du code : track = cours, module = chapitre, lesson = étape.
 */

import type { LAB_ENVIRONMENTS, LESSON_TYPES } from "./constants.ts";

export type LessonType = (typeof LESSON_TYPES)[number];

export interface LessonMeta {
  /** Identifiant stable « cours/chapitre/étape » (slugs, sans les numéros d'ordre). Sert en base. */
  id: string;
  trackSlug: string;
  moduleSlug: string;
  slug: string;
  title: string;
  description?: string;
  /** Durée estimée en minutes */
  duration: number;
  type: LessonType;
  /** Vidéos de l'étape, dans l'ordre : vidéo maison (/videos/….mp4, muette) et/ou liens YouTube */
  videos: string[];
  /** Pour une étape « lab » : identifiant du lab (= id de l'étape) */
  lab?: string;
  order: number;
  href: string;
  /** Fichier MDX de l'étape (`NN-slug.mdx` ou `NN-slug/index.mdx`) */
  file: string;
  /** Dossier de l'étape, si elle en a un (quiz, lab, ressources) */
  dir?: string;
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
  /** Commande affichée dans le bandeau terminal de la carte du cours */
  command: string;
  /** Catégorie (overline de la carte) */
  category: string;
  /** Environnement des labs et du playground ouvert depuis une leçon */
  environment: LabEnvironment;
  /** Ce qu'il faut savoir avant de commencer (page du cours) */
  prerequisites?: string;
  order: number;
  href: string;
  modules: ModuleMeta[];
  lessons: LessonMeta[];
  /** Durée totale en minutes */
  duration: number;
}

export interface Lesson {
  meta: LessonMeta;
  track: TrackMeta;
  module: ModuleMeta;
  /** Corps MDX (sans l'en-tête) */
  source: string;
  prev?: LessonMeta;
  next?: LessonMeta;
}

export interface Catalog {
  tracks: TrackMeta[];
  lessons: LessonMeta[];
  lessonsById: Map<string, LessonMeta>;
}

/**
 * Une question de lab :
 * - `task`   : une action dans l'environnement, vérifiée par un script (`check`) ;
 * - `choice` : un QCM ; bonne réponse fixe (`answer`) ou lue dans l'environnement (`answer_cmd`) ;
 * - `input`  : une réponse à saisir, comparée à `answer` ou à la sortie de `answer_cmd`.
 * `solution` est montrée à l'apprenant ; `solve` (facultatif) est un script non interactif
 * utilisé par l'auto-test (`pnpm lab:test`), `solution` à défaut.
 */
type TaskBase = { title: string; hint?: string; solution?: string; solve?: string };
export type LabTask =
  | (TaskBase & { type: "task"; check: string })
  | (TaskBase & { type: "choice"; options: string[]; answer?: string; answerCmd?: string })
  | (TaskBase & { type: "input"; answer?: string; answerCmd?: string });

export type LabEnvironment = (typeof LAB_ENVIRONMENTS)[number];

export interface LabDefinition {
  /** Id de l'étape (« cours/chapitre/étape ») ou « playgrounds/<nom> » */
  id: string;
  title: string;
  description?: string;
  /** Environnement libre, sans questions */
  playground: boolean;
  /** Ce que le service des labs démarre : un cluster kubeadm (par défaut) ou un Wazuh complet */
  environment: LabEnvironment;
  /** Taille du cluster (environnement kubernetes) */
  cluster: { workers: number };
  /** Script bash exécuté une fois l'environnement prêt */
  setup?: string;
  /** Fichiers de départ, écrits dans /root (chemin absolu → contenu) */
  files: Record<string, string>;
  tasks: LabTask[];
}

export interface QuizQuestion {
  question: string;
  options: string[];
  /** Index des bonnes options */
  answer: number[];
  explanation?: string;
}

export interface Quiz {
  /** Part de bonnes réponses pour réussir (0,7 par défaut) */
  passRatio: number;
  questions: QuizQuestion[];
}
