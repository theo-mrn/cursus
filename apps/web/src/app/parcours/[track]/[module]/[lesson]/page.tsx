import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AssistantContextSetter } from "@/components/assistant/assistant-context-setter";
import { Syllabus } from "@/components/course/curriculum";
import { LabWorkspace } from "@/components/lab/lab-workspace";
import { ChapterIcon, LabIcon, LESSON_KIND, PlayIcon, QuizIcon } from "@/components/icons/cursus-icons";
import { AppBar } from "@/components/lesson/app-bar";
import { CompleteButton, type NextStepSummary } from "@/components/lesson/complete-button";
import { LessonReader } from "@/components/lesson/lesson-reader";
import { TableOfContents } from "@/components/lesson/table-of-contents";
import { SyllabusWithProgress, TrackProgressBarLink, TrackProgressHeader, TrackProgressLine } from "@/components/lesson/track-progress";
import { VisitTracker } from "@/components/lesson/visit-tracker";
import { getMdxComponents } from "@/components/mdx";
import { Quiz } from "@/components/mdx/quiz";
import { Video } from "@/components/mdx/video";
import { LabSkeleton, LessonSkeleton } from "@/components/loading/skeletons";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { cleanLabTitle } from "@/lib/format";
import { getLab, getPlaygrounds } from "@/lib/content/labs";
import { getAllLessons, getLesson, getQuiz } from "@/lib/content/loader";
import type { Lesson } from "@/lib/content/types";
import { MdxContent } from "@/lib/content/mdx";
import { getLabResults, getProgress } from "@/lib/progress";

type Props = PageProps<"/parcours/[track]/[module]/[lesson]">;

export function generateStaticParams() {
  return getAllLessons().map((l) => ({ track: l.trackSlug, module: l.moduleSlug, lesson: l.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { track, module, lesson } = await params;
  const data = getLesson(track, module, lesson);
  return data ? { title: data.meta.title, description: data.meta.description } : {};
}

async function Completion({ lessonId, compact, nextHref, next }: { lessonId: string; compact?: boolean; nextHref?: string; next?: NextStepSummary }) {
  const progress = await getProgress();
  if (!progress.available)
    return compact ? null : (
      <div className="surface-bevel flex flex-col gap-3 rounded-2xl border border-white/10 bg-card p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <span className="text-sm text-muted-foreground">Progression indisponible</span>
        <Button disabled>Progression indisponible</Button>
      </div>
    );
  return <CompleteButton lessonId={lessonId} completed={progress.completed.has(lessonId)} compact={compact} nextHref={nextHref} next={next} />;
}

export default function LessonPage({ params }: Props) {
  return (
    <Suspense fallback={<LessonSkeleton />}>
      <LessonView params={params} />
    </Suspense>
  );
}

/** Barre commune à toutes les étapes : cours et chapitre, position, programme, progression. */
function StepBar({ lesson, outlineMobileOnly }: { lesson: Lesson; outlineMobileOnly?: boolean }) {
  const { meta, track, module: mod, next } = lesson;
  const mi = track.modules.findIndex((m) => m.slug === mod.slug);
  return (
    <AppBar
      crumbs={[{ label: track.title, href: track.href }, { label: `${mi + 1}. ${mod.title}` }]}
      title={meta.title}
      outlineMobileOnly={outlineMobileOnly}
      complete={
        <Suspense fallback={null}>
          <Completion lessonId={meta.id} compact nextHref={next?.href} />
        </Suspense>
      }
      outline={
        <Suspense fallback={<Syllabus track={track} currentId={meta.id} />}>
          <SyllabusWithProgress track={track} currentId={meta.id} />
        </Suspense>
      }
      progress={
        <Suspense fallback={null}>
          <TrackProgressLine track={track} />
        </Suspense>
      }
    />
  );
}

/** Étape « lab » : le lab occupe tout le lecteur ; le texte de l'étape devient ses consignes. */
async function LabStep({ lesson }: { lesson: Lesson }) {
  const { meta, track, next } = lesson;
  const lab = meta.lab ? getLab(meta.lab) : undefined;
  const results = lab ? await getLabResults(lab.id) : null;
  const info = lab && { ...lab };
  if (info) delete info.lesson;
  return (
    <div className="flex h-dvh flex-col">
      <VisitTracker lessonId={meta.id} />
      <StepBar lesson={lesson} />
      {info && results ? (
        <>
          <AssistantContextSetter title={meta.title} page={{ kind: "lab", labId: info.id }} />
          <LabWorkspace
            lab={{ ...info, courseHref: track.href, next: next && { href: next.href, title: next.title } }}
            initialPassed={[...results.passed]}
            briefing={lesson.source.trim() ? <MdxContent source={lesson.source} components={getMdxComponents()} /> : undefined}
          />
        </>
      ) : (
        // Même rendu qu'une Alert shadcn « destructive » (sans import : le reste du fichier évolue à part).
        <div role="alert" className="m-4 grid max-w-2xl gap-0.5 rounded-lg border bg-card px-3 py-2.5 text-sm text-destructive md:m-8">
          <p className="font-medium">Lab illisible</p>
          <p className="text-destructive/90">
            Vérifie le fichier <code className="font-mono">lab.yaml</code> de cette étape avec <code className="font-mono">pnpm content:check</code>.
          </p>
        </div>
      )}
    </div>
  );
}

function StepTypeIcon({ type }: { type: Lesson["meta"]["type"] }) {
  const Icon = type === "lab" ? LabIcon : type === "quiz" ? QuizIcon : type === "video" ? PlayIcon : ChapterIcon;
  return <Icon className="size-3.5" />;
}

/** Lecteur : une seule page pour toutes les étapes d'un cours (leçon, vidéo, quiz, lab). */
async function LessonView({ params }: Pick<Props, "params">) {
  const { track: trackSlug, module: moduleSlug, lesson: lessonSlug } = await params;
  const lesson = getLesson(trackSlug, moduleSlug, lessonSlug);
  if (!lesson) notFound();

  if (lesson.meta.type === "lab")
    return (
      <Suspense fallback={<LabSkeleton />}>
        <LabStep lesson={lesson} />
      </Suspense>
    );

  const { meta, track, prev, next } = lesson;
  const quiz = getQuiz(meta);
  const kindLabel = LESSON_KIND[meta.type][0].toUpperCase() + LESSON_KIND[meta.type].slice(1);
  const displayTitle = (step: { title: string; type: Lesson["meta"]["type"] }) => (step.type === "lab" ? cleanLabTitle(step.title) : step.title);
  const nextSummary: NextStepSummary | undefined = next
    ? {
        href: next.href,
        title: displayTitle(next),
        kind: LESSON_KIND[next.type][0].toUpperCase() + LESSON_KIND[next.type].slice(1),
        duration: next.duration,
      }
    : undefined;

  // Le playground ouvert depuis une leçon est celui du cours : un cluster, ou un Wazuh.
  const playgrounds = getPlaygrounds()
    .filter((p) => p.environment === track.environment)
    .map((p) => {
      const info = { ...p };
      delete info.lesson;
      return info;
    });

  return (
    <div className="flex h-dvh overflow-hidden">
      <VisitTracker lessonId={meta.id} />
      <AssistantContextSetter title={meta.title} page={{ kind: "lesson", lessonId: meta.id }} />

      {/* Barre latérale pleine hauteur (repliable) + colonne de lecture + playground redimensionnable */}
      <LessonReader
        title={meta.title}
        playgrounds={playgrounds}
        sidebar={
          <>
            <div className="shrink-0 border-b border-white/[0.07] px-4 pt-4 pb-3.5">
              <Suspense fallback={<TrackProgressBarLink track={track} />}>
                <TrackProgressHeader track={track} />
              </Suspense>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-2.5 py-3">
              <Suspense fallback={<Syllabus track={track} currentId={meta.id} />}>
                <SyllabusWithProgress track={track} currentId={meta.id} />
              </Suspense>
            </div>
          </>
        }
        outline={
          <Suspense fallback={<Syllabus track={track} currentId={meta.id} />}>
            <SyllabusWithProgress track={track} currentId={meta.id} />
          </Suspense>
        }
        article={
          <article className="mx-auto flex w-full max-w-[740px] min-w-0 flex-1 flex-col gap-6">
            <header className="flex flex-col gap-3 border-b border-white/[0.08] pb-7">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 font-medium",
                    meta.type === "video" ? "text-amber-text" : "text-muted-foreground",
                  )}
                >
                  <StepTypeIcon type={meta.type} />
                  {kindLabel}
                </span>
                <span className="text-white/20" aria-hidden>·</span>
                <span className="font-mono tabular-nums">{meta.duration} min</span>
              </div>
              <h1 className="text-3xl leading-[1.15] font-semibold tracking-tight sm:text-[34px]">{meta.title}</h1>
              {meta.description && <p className="text-base leading-relaxed text-muted-foreground sm:text-[17px]">{meta.description}</p>}
            </header>
            {meta.videos.map((src) => (
              <Video key={src} src={src} title={meta.title} />
            ))}
            {meta.type === "video" && !meta.videos.length && <Video title={meta.title} />}
            <div className="lesson-content">
              <MdxContent source={lesson.source} components={getMdxComponents()} />
            </div>
            {quiz && <Quiz id={meta.id} title={meta.title} questions={quiz.questions} passRatio={quiz.passRatio} lessonId={meta.id} />}

            {/* Fin de l'étape : une seule carte claire puis navigation discrète précédent / suivant. */}
            <div className="mt-8 flex flex-col gap-4">
              <Suspense
                fallback={
                  <div className="surface-bevel flex flex-col gap-4 rounded-2xl border border-white/10 bg-card p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                    <div className="flex flex-col gap-2">
                      <Skeleton className="h-3.5 w-24 bg-muted" />
                      <Skeleton className="h-5 w-48 bg-muted" />
                    </div>
                    <Skeleton className="h-10 w-48 rounded-full bg-muted" />
                  </div>
                }
              >
                <Completion lessonId={meta.id} next={nextSummary} />
              </Suspense>

              {(prev || next) && (
                <nav
                  aria-label="Navigation entre étapes"
                  className="flex items-center justify-between gap-4 border-t border-white/[0.08] pt-4 text-xs text-muted-foreground sm:text-sm"
                >
                  {prev ? (
                    <Link href={prev.href} prefetch className="inline-flex min-w-0 items-center gap-1.5 transition-colors hover:text-foreground">
                      <ArrowLeft className="size-3.5 shrink-0" />
                      <span className="truncate">{displayTitle(prev)}</span>
                    </Link>
                  ) : (
                    <span />
                  )}
                  {next && (
                    <Link href={next.href} prefetch className="inline-flex min-w-0 items-center gap-1.5 text-right transition-colors hover:text-foreground">
                      <span className="truncate">{displayTitle(next)}</span>
                      <ArrowRight className="size-3.5 shrink-0" />
                    </Link>
                  )}
                </nav>
              )}
            </div>
          </article>
        }
        toc={
          <aside className="hidden w-52 shrink-0 xl:block">
            <div className="sticky top-8 max-h-[calc(100dvh-6rem)] overflow-y-auto">
              <TableOfContents key={meta.id} />
            </div>
          </aside>
        }
      />
    </div>
  );
}
