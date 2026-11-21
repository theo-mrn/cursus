import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, Clock } from "lucide-react";
import { AssistantContextSetter } from "@/components/assistant/assistant-context-setter";
import { CompleteButton } from "@/components/lesson/complete-button";
import { CourseOutline } from "@/components/lesson/course-outline";
import { LessonPager } from "@/components/lesson/lesson-pager";
import { LessonTypeIcon } from "@/components/lesson/lesson-type-icon";
import { MobileOutline } from "@/components/lesson/mobile-outline";
import {
  CourseOutlineWithProgress,
  TrackProgressSkeleton,
  TrackProgressSummary,
} from "@/components/lesson/track-progress";
import { VisitTracker } from "@/components/lesson/visit-tracker";
import { getMdxComponents } from "@/components/mdx";
import { Video } from "@/components/mdx/video";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getAllLessons, getLesson } from "@/lib/content/loader";
import { MdxContent } from "@/lib/content/mdx";
import { LESSON_TYPE_LABELS } from "@/lib/content/types";
import { formatDuration } from "@/lib/format";
import { getProgress } from "@/lib/progress";

type Props = PageProps<"/parcours/[track]/[module]/[lesson]">;

export function generateStaticParams() {
  return getAllLessons().map((l) => ({ track: l.trackSlug, module: l.moduleSlug, lesson: l.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { track, module, lesson } = await params;
  const data = getLesson(track, module, lesson);
  return data ? { title: data.meta.title, description: data.meta.description } : {};
}

async function LessonCompletion({ lessonId }: { lessonId: string }) {
  const progress = await getProgress();
  if (!progress.available) return <Button size="lg" disabled>Progression indisponible</Button>;
  return <CompleteButton lessonId={lessonId} completed={progress.completed.has(lessonId)} />;
}

export default function LessonPage({ params }: Props) {
  return (
    <Suspense fallback={<LessonSkeleton />}>
      <LessonView params={params} />
    </Suspense>
  );
}

function LessonSkeleton() {
  return (
    <div className="flex">
      <aside className="sticky top-14 hidden h-[calc(100svh-3.5rem)] w-72 shrink-0 space-y-3 border-r bg-sidebar px-5 py-4 lg:block">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-1.5 w-full" />
        <div className="space-y-2 pt-6">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-6 w-full" />
          ))}
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-4 py-8 sm:px-8 lg:py-10">
        <div className="mx-auto max-w-3xl space-y-4">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="mt-6 h-10 w-3/4" />
          <Skeleton className="h-5 w-2/3" />
          <div className="space-y-3 pt-8">
            {Array.from({ length: 8 }, (_, i) => (
              <Skeleton key={i} className="h-4 w-full" />
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}

async function LessonView({ params }: Pick<Props, "params">) {
  const { track: trackSlug, module: moduleSlug, lesson: lessonSlug } = await params;
  const lesson = getLesson(trackSlug, moduleSlug, lessonSlug);
  if (!lesson) notFound();

  const { meta, track, module: mod } = lesson;
  const moduleIndex = track.modules.findIndex((m) => m.slug === mod.slug);
  const showVideo = meta.type === "video" || meta.video;

  const outline = (
    <Suspense fallback={<CourseOutline track={track} currentId={meta.id} />}>
      <CourseOutlineWithProgress track={track} currentId={meta.id} />
    </Suspense>
  );

  return (
    <div className="flex">
      <VisitTracker lessonId={meta.id} />
      <AssistantContextSetter lessonId={meta.id} lessonTitle={meta.title} trackTitle={track.title} />

      {/* Sommaire du parcours (desktop) */}
      <aside className="sticky top-14 hidden h-[calc(100svh-3.5rem)] w-72 shrink-0 flex-col border-r bg-sidebar lg:flex">
        <div className="space-y-3 border-b px-5 py-4">
          <Link href={track.href} className="block font-semibold hover:text-primary">
            {track.title}
          </Link>
          <Suspense fallback={<TrackProgressSkeleton />}>
            <TrackProgressSummary track={track} />
          </Suspense>
        </div>
        <div className="flex-1 overflow-y-auto px-3 py-5">{outline}</div>
      </aside>

      <main className="min-w-0 flex-1 px-4 py-8 sm:px-8 lg:py-10">
        <div className="mx-auto max-w-3xl">
          <div className="mb-6 flex items-center justify-between gap-4">
            <nav className="flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground" aria-label="Fil d'Ariane">
              <Link href={track.href} className="shrink-0 hover:text-foreground">
                {track.title}
              </Link>
              <ChevronRight className="size-3.5 shrink-0" />
              <span className="truncate">
                Module {moduleIndex + 1} · {mod.title}
              </span>
            </nav>
            <MobileOutline title={track.title}>{outline}</MobileOutline>
          </div>

          <header className="mb-8 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary" className="gap-1.5">
                <LessonTypeIcon type={meta.type} className="size-3.5" />
                {LESSON_TYPE_LABELS[meta.type]}
              </Badge>
              <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <Clock className="size-3.5" />
                {formatDuration(meta.duration)}
              </span>
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl">{meta.title}</h1>
            {meta.description && <p className="text-lg text-muted-foreground text-pretty">{meta.description}</p>}
          </header>

          {showVideo && (
            <div className="mb-10">
              <Video src={meta.video} title={meta.title} />
            </div>
          )}

          <article className="lesson-content">
            <MdxContent source={lesson.source} components={getMdxComponents({ lessonId: meta.id })} />
          </article>

          <footer className="mt-16 space-y-8 border-t pt-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-medium">Tu as fini cette leçon ?</p>
                <p className="text-sm text-muted-foreground">Marque-la comme terminée pour suivre ta progression.</p>
              </div>
              <Suspense fallback={<Button size="lg" disabled>Marquer comme terminée</Button>}>
                <LessonCompletion lessonId={meta.id} />
              </Suspense>
            </div>
            <LessonPager prev={lesson.prev} next={lesson.next} />
          </footer>
        </div>
      </main>
    </div>
  );
}
