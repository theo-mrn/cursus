/**
 * Constantes du contenu, sans accès au disque : importables côté navigateur
 * (@cursus/content/constants), contrairement au reste du paquet.
 */
export const LESSON_TYPES = ["lecon", "video", "quiz", "lab"] as const;

/** Ce que le service des labs sait démarrer : un cluster kubeadm, ou un Wazuh (indexer, manager, machine surveillée). */
export const LAB_ENVIRONMENTS = ["kubernetes", "wazuh"] as const;

/** Part de bonnes réponses pour réussir un quiz, sauf `pass_ratio` dans son quiz.yaml. */
export const DEFAULT_PASS_RATIO = 0.7;
