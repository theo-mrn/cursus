"use client";

import { useOptimistic, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, CircleCheck } from "lucide-react";
import { setLessonCompleted } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface NextStepSummary {
  href: string;
  title: string;
  kind?: string;
  duration?: number;
}

const ctaClassName =
  "cta-amber inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold whitespace-nowrap transition-all hover:bg-[#ffc043] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50";

/**
 * Marque une étape (leçon, vidéo, quiz, lab) comme terminée, à la main, puis passe à l'étape suivante
 * (`nextHref`) ; sur une étape déjà terminée, un clic annule (sans changer de page).
 * `compact` : version de la barre du haut, discrète, présente sur toutes les étapes.
 */
export function CompleteButton({
  lessonId,
  completed,
  compact,
  nextHref,
  next,
}: {
  lessonId: string;
  completed: boolean;
  compact?: boolean;
  nextHref?: string;
  next?: NextStepSummary;
}) {
  const router = useRouter();
  const [optimistic, setOptimistic] = useOptimistic(completed);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const targetHref = next?.href ?? nextHref;

  function toggle() {
    setError(null);
    const completing = !optimistic;
    startTransition(async () => {
      setOptimistic(completing);
      const res = await setLessonCompleted(lessonId, completing);
      if (!res.ok) setError(res.error);
      else if (completing && targetHref) router.push(targetHref);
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
        title={error ?? (optimistic ? "Étape terminée · cliquer pour annuler" : targetHref ? "Marquer comme terminée et passer à la suite" : "Marquer l'étape comme terminée")}
        className={optimistic ? "text-success" : undefined}
      >
        <CircleCheck data-icon="inline-start" />
        <span className="hidden md:inline">{optimistic ? "Terminée" : "Terminer"}</span>
      </Button>
    );

  return (
    <div className="surface-bevel relative flex flex-col gap-4 overflow-hidden rounded-2xl border border-white/10 bg-card p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
      {!optimistic && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/70 to-transparent"
        />
      )}

      <div className="flex min-w-0 flex-col gap-1">
        {optimistic ? (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-2 text-base font-semibold text-foreground">
              <CheckCircle2 className="size-4.5 shrink-0 text-success" />
              Étape terminée
            </span>
            <button
              type="button"
              onClick={toggle}
              disabled={pending}
              className="text-xs text-muted-foreground underline-offset-2 transition-colors hover:text-foreground hover:underline disabled:opacity-50"
            >
              Annuler
            </button>
          </div>
        ) : next ? (
          <>
            <span className="text-xs text-muted-foreground">Étape suivante</span>
            <span className="truncate text-base font-semibold text-foreground">{next.title}</span>
            {(next.kind || next.duration !== undefined) && (
              <span className="font-mono text-xs text-muted-foreground tabular-nums">
                {[next.kind, next.duration !== undefined ? `${next.duration} min` : null].filter(Boolean).join(" · ")}
              </span>
            )}
          </>
        ) : (
          <span className="text-base font-semibold text-foreground">Dernière étape du parcours</span>
        )}
        {error && <span className="text-xs text-destructive">{error}</span>}
      </div>

      {optimistic ? (
        targetHref ? (
          <Link href={targetHref} prefetch className={cn(ctaClassName)}>
            <span>Continuer</span>
            <ArrowRight className="size-4" />
          </Link>
        ) : null
      ) : (
        <button type="button" onClick={toggle} disabled={pending} className={ctaClassName}>
          <span>{targetHref ? "Terminer et continuer" : "Marquer comme terminée"}</span>
          {targetHref && <ArrowRight className="size-4" />}
        </button>
      )}
    </div>
  );
}
