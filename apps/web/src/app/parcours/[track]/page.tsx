import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, BookOpen, Clock, Gauge, Layers } from "lucide-react";
import { DbWarning } from "@/components/db-warning";
import { CourseOutline } from "@/components/lesson/course-outline";
import { CourseOutlineWithProgress, TrackProgressSummary } from "@/components/lesson/track-progress";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getTrack, getTracks } from "@/lib/content/loader";
import type { TrackMeta } from "@/lib/content/types";
import { formatDuration, pluralize } from "@/lib/format";
import { getProgress } from "@/lib/progress";

type Props = PageProps<"/parcours/[track]">;

export function generateStaticParams() {
  return getTracks().map((t) => ({ track: t.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const track = getTrack((await params).track);
  return track ? { title: track.title, description: track.tagline } : {};
}

async function ContinueButton({ track }: { track: TrackMeta }) {
  const progress = await getProgress();
  const started = track.lessons.some((l) => progress.visited.has(l.id) || progress.completed.has(l.id));
  const next = track.lessons.find((l) => !progress.completed.has(l.id)) ?? track.lessons[0];
  return (
    <div className="space-y-3">
      {!progress.available && <DbWarning />}
      <Link href={next.href} className={buttonVariants({ size: "lg", className: "h-10 px-4" })}>
        {started ? "Continuer" : "Commencer le parcours"}
        <ArrowRight data-icon="inline-end" />
      </Link>
    </div>
  );
}

export default function TrackPage({ params }: Props) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-5xl space-y-5 px-4 py-10 sm:px-8 lg:py-14">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-6 w-96 max-w-full" />
          <Skeleton className="mt-14 h-64 w-full rounded-xl" />
        </main>
      }
    >
      <TrackView params={params} />
    </Suspense>
  );
}

async function TrackView({ params }: Pick<Props, "params">) {
  const track = getTrack((await params).track);
  if (!track || track.lessons.length === 0) notFound();

  const stats = [
    { icon: Layers, label: pluralize(track.modules.length, "module") },
    { icon: BookOpen, label: pluralize(track.lessons.length, "leçon") },
    { icon: Clock, label: formatDuration(track.duration) },
    { icon: Gauge, label: track.level },
  ];

  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-8 lg:py-14">
      <div className="grid gap-10 lg:grid-cols-[1fr_280px]">
        <header className="space-y-5">
          <Link href="/parcours" className="text-sm text-muted-foreground hover:text-foreground">
            ← Tous les parcours
          </Link>
          <h1 className="text-4xl font-bold tracking-tight">{track.title}</h1>
          <p className="text-xl text-muted-foreground text-pretty">{track.tagline}</p>
          <p className="leading-7 text-foreground/85">{track.description}</p>
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
            {stats.map(({ icon: Icon, label }) => (
              <li key={label} className="flex items-center gap-1.5">
                <Icon className="size-4" />
                {label}
              </li>
            ))}
          </ul>
        </header>

        <div className="space-y-5 self-end rounded-xl border bg-card p-5">
          <Suspense fallback={<div className="h-6" />}>
            <TrackProgressSummary track={track} />
          </Suspense>
          <Suspense
            fallback={
              <Link href={track.lessons[0].href} className={buttonVariants({ size: "lg", className: "h-10 px-4" })}>
                Commencer le parcours
              </Link>
            }
          >
            <ContinueButton track={track} />
          </Suspense>
        </div>
      </div>

      <h2 className="mt-14 mb-5 text-xl font-semibold">Programme</h2>
      <Suspense fallback={<CourseOutline track={track} variant="full" />}>
        <CourseOutlineWithProgress track={track} variant="full" />
      </Suspense>
    </main>
  );
}
