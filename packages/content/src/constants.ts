/**
 * Constantes du contenu, sans accès au disque : importables côté navigateur
 * (@cursus/content/constants), contrairement au reste du paquet.
 */
export const LESSON_TYPES = ["lecon", "video", "quiz", "lab"] as const;

/** Part de bonnes réponses pour réussir un quiz, sauf `pass_ratio` dans son quiz.yaml. */
export const DEFAULT_PASS_RATIO = 0.7;
