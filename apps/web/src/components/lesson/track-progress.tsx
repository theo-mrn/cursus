import { CurriculumAccordion, Syllabus } from "@/components/course/curriculum";
import { ProgressBar } from "@/components/course/progress";
import type { TrackMeta } from "@/lib/content/types";
import { nextStep } from "@/lib/next-step";
import { getProgress } from "@/lib/progress";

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
