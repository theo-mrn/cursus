import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { CurriculumAccordion, Syllabus } from "@/components/course/curriculum";
import { ProgressBar } from "@/components/course/progress";
import type { TrackMeta } from "@/lib/content/types";
import { nextStep } from "@/lib/next-step";
import { getProgress } from "@/lib/progress";
import { cn } from "@/lib/utils";

export async function trackCompletion(track: TrackMeta) {
  const progress = await getProgress();
  const done = track.lessons.filter((l) => progress.completed.has(l.id)).length;
  return { progress, done, pct: track.lessons.length ? Math.round((done / track.lessons.length) * 100) : 0 };
}

export async function TrackProgressSummary({ track, label = "Ta progression" }: { track: TrackMeta; label?: string }) {
  const { pct } = await trackCompletion(track);
  return <ProgressBar value={pct} label={label} />;
}

export async function CurriculumAccordionWithProgress({ track }: { track: TrackMeta }) {
  const progress = await getProgress();
  const step = nextStep(track.lessons, progress.completed, progress.lastVisited?.lessonId);
  return <CurriculumAccordion track={track} completed={progress.available ? [...progress.completed] : undefined} currentId={step.lesson?.id} />;
}

export async function SyllabusWithProgress({ track, currentId }: { track: TrackMeta; currentId?: string }) {
  const progress = await getProgress();
  return <Syllabus track={track} completed={[...progress.completed]} currentId={currentId} />;
}

/** Progression du cours en fine ligne sur le bord bas de la barre du lecteur. */
export async function TrackProgressLine({ track }: { track: TrackMeta }) {
  const { pct, done } = await trackCompletion(track);
  return (
    <div
      role="progressbar"
      aria-label={`Progression du cours : ${pct} %`}
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      title={`${track.title} : ${done} étapes sur ${track.lessons.length} (${pct} %)`}
      className="absolute inset-x-0 -bottom-px h-0.5 bg-transparent"
    >
      <div className="h-full bg-primary transition-[width] duration-500" style={{ width: `${pct}%` }} />
    </div>
  );
}

/** Résumé compact en tête du programme (colonne gauche pleine hauteur du lecteur). */
export async function TrackProgressHeader({ track }: { track: TrackMeta }) {
  const { pct, done } = await trackCompletion(track);
  return <TrackProgressBarLink track={track} pct={pct} done={done} />;
}

export function TrackProgressBarLink({ track, pct, done }: { track: TrackMeta; pct?: number; done?: number }) {
  const value = pct === undefined ? undefined : Math.max(0, Math.min(100, pct));
  return (
    <div className="flex flex-col gap-3">
      <Link
        href={track.href}
        className="inline-flex w-fit items-center gap-1.5 text-xs text-muted-foreground no-underline! transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" strokeWidth={1.75} />
        Retour au parcours
      </Link>
      <div className="flex flex-col gap-2">
        <Link href={track.href} className="truncate text-base font-semibold tracking-tight text-foreground no-underline! transition-colors hover:text-white">
          {track.title}
        </Link>
        <div
          role="progressbar"
          aria-label={`Progression du cours ${track.title}`}
          aria-valuenow={value ?? 0}
          aria-valuemin={0}
          aria-valuemax={100}
          className="h-1 w-full overflow-hidden rounded-full bg-white/[0.08]"
        >
          <div
            className={cn("h-full rounded-full transition-[width] duration-500", value !== undefined && value >= 100 ? "bg-success" : "bg-primary")}
            style={{ width: `${value ?? 0}%` }}
          />
        </div>
        <div className="flex items-center justify-between font-mono text-[11px] text-muted-foreground tabular-nums">
          <span>{value === undefined ? "—" : `${value} %`}</span>
          <span>{done === undefined ? `—/${track.lessons.length}` : `${done}/${track.lessons.length} étapes`}</span>
        </div>
      </div>
    </div>
  );
}
