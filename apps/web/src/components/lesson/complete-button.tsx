"use client";

import { useOptimistic, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckIcon, CircleCheck } from "lucide-react";
import { setLessonCompleted } from "@/app/actions";
import { Button } from "@/components/ui/button";

/**
 * Marque une étape (leçon, vidéo, quiz, lab) comme terminée, à la main, puis passe à l'étape suivante
 * (`nextHref`) ; sur une étape déjà terminée, un clic annule (sans changer de page).
 * `compact` : version de la barre du haut, discrète, présente sur toutes les étapes.
 */
export function CompleteButton({ lessonId, completed, compact, nextHref }: { lessonId: string; completed: boolean; compact?: boolean; nextHref?: string }) {
  const router = useRouter();
  const [optimistic, setOptimistic] = useOptimistic(completed);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function toggle() {
    setError(null);
    const completing = !optimistic;
    startTransition(async () => {
      setOptimistic(completing);
      const res = await setLessonCompleted(lessonId, completing);
      if (!res.ok) setError(res.error);
      else if (completing && nextHref) router.push(nextHref);
    });
  }

  if (compact)
    return (
      <Button
        variant={optimistic ? "secondary" : "outline"}
        size="sm"
        onClick={toggle}
        disabled={pending}
        aria-pressed={optimistic}
        title={error ?? (optimistic ? "Étape terminée · cliquer pour annuler" : nextHref ? "Marquer comme terminée et passer à la suite" : "Marquer l'étape comme terminée")}
        className={optimistic ? "text-success" : undefined}
      >
        <CircleCheck data-icon="inline-start" />
        <span className="hidden md:inline">{optimistic ? "Terminée" : "Terminer"}</span>
      </Button>
    );

  return optimistic ? (
    <Button variant="outline" size="lg" onClick={toggle} disabled={pending} title={error ?? "Annuler"} className="h-10 px-4 text-success">
      <CheckIcon data-icon="inline-start" />
      Terminée
    </Button>
  ) : (
    <Button size="lg" onClick={toggle} disabled={pending} title={error ?? undefined} className="h-10 px-4">
      {nextHref ? "Terminer et continuer" : "Marquer comme terminée"}
    </Button>
  );
}
