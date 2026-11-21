import { CourseOutline } from "@/components/lesson/course-outline";
import { ProgressBar } from "@/components/progress-bar";
import type { TrackMeta } from "@/lib/content/types";
import { getProgress } from "@/lib/progress";

/** Résumé de progression d'un parcours (barre + compteur). */
export async function TrackProgressSummary({ track }: { track: TrackMeta }) {
  const progress = await getProgress();
  const done = track.lessons.filter((l) => progress.completed.has(l.id)).length;
  const pct = track.lessons.length ? (done / track.lessons.length) * 100 : 0;
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>Progression</span>
        <span className="tabular-nums">
          {done}/{track.lessons.length} · {Math.round(pct)} %
        </span>
      </div>
      <ProgressBar value={pct} />
    </div>
  );
}

export function TrackProgressSkeleton() {
  return (
    <div className="space-y-1.5">
      <div className="h-4 w-full" />
      <ProgressBar value={0} />
    </div>
  );
}

/** Sommaire enrichi de la progression. */
export async function CourseOutlineWithProgress(props: {
  track: TrackMeta;
  currentId?: string;
  variant?: "sidebar" | "full";
}) {
  const progress = await getProgress();
  return <CourseOutline {...props} completed={progress.available ? [...progress.completed] : undefined} />;
}
