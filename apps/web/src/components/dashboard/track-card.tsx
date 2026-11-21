import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Clock } from "lucide-react";
import { TrackProgressSummary } from "@/components/lesson/track-progress";
import type { TrackMeta } from "@/lib/content/types";
import { formatDuration, pluralize } from "@/lib/format";

export function TrackCard({ track }: { track: TrackMeta }) {
  return (
    <Link
      href={track.href}
      className="group flex flex-col gap-5 rounded-xl border bg-card p-5 transition-colors hover:border-primary/50"
    >
      <div className="flex items-start gap-4">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden>
            <path d="M12 2.5 20.5 7v10L12 21.5 3.5 17V7z" />
            <circle cx="12" cy="12" r="3" />
            <path d="M12 5.5V9M12 15v3.5M6.5 8.8l3 1.7M14.5 13.5l3 1.7M6.5 15.2l3-1.7M14.5 10.5l3-1.7" strokeLinecap="round" />
          </svg>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold">{track.title}</h3>
            <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">{track.level}</span>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">{track.tagline}</p>
        </div>
        <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
      </div>
      <div className="mt-auto space-y-3">
        <div className="flex gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <BookOpen className="size-3.5" />
            {pluralize(track.lessons.length, "leçon")}
          </span>
          <span className="flex items-center gap-1.5">
            <Clock className="size-3.5" />
            {formatDuration(track.duration)}
          </span>
        </div>
        <Suspense fallback={<div className="h-6" />}>
          <TrackProgressSummary track={track} />
        </Suspense>
      </div>
    </Link>
  );
}

export function UpcomingTrackCard({ title, tagline }: { title: string; tagline: string }) {
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-dashed p-5">
      <div className="flex items-center gap-2">
        <h3 className="font-semibold text-muted-foreground">{title}</h3>
        <span className="rounded-full border px-2 py-0.5 text-[11px] text-muted-foreground">À venir</span>
      </div>
      <p className="text-sm text-muted-foreground">{tagline}</p>
    </div>
  );
}
