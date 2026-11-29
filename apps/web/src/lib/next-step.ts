import type { LessonMeta } from "@/lib/content/types";

/**
 * La prochaine étape de l'apprenant, partagée par l'accueil et la route pour
 * qu'ils racontent la même chose : la dernière leçon ouverte si elle n'est pas
 * finie, sinon la suivante non terminée après elle, sinon la première non terminée.
 */
export function nextStep(lessons: LessonMeta[], completed: Set<string>, lastVisitedId?: string) {
  const last = lastVisitedId ? lessons.find((l) => l.id === lastVisitedId) : undefined;
  const firstTodo = lessons.find((l) => !completed.has(l.id));
  if (last && !completed.has(last.id)) return { lesson: last, label: "Reprendre" };
  if (last) {
    const idx = lessons.findIndex((l) => l.id === last.id);
    const after = lessons.slice(idx + 1).find((l) => !completed.has(l.id)) ?? firstTodo;
    return { lesson: after, label: "Leçon suivante" };
  }
  return { lesson: firstTodo, label: "Pour commencer" };
}
