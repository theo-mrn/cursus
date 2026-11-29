import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AssistantContextSetter } from "@/components/assistant/assistant-context-setter";
import { STEP_ICON, Syllabus } from "@/components/course/curriculum";
import { LabWorkspace } from "@/components/lab/lab-workspace";
import { LESSON_KIND } from "@/components/icons/cursus-icons";
import { AppBar } from "@/components/lesson/app-bar";
import { CompleteButton } from "@/components/lesson/complete-button";
import { SyllabusWithProgress, TrackProgressLine } from "@/components/lesson/track-progress";
import { VisitTracker } from "@/components/lesson/visit-tracker";
import { getMdxComponents } from "@/components/mdx";
import { Quiz } from "@/components/mdx/quiz";
import { Video } from "@/components/mdx/video";
import { ArrowRight, Clock } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/cursus-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { getLab } from "@/lib/content/labs";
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

async function Completion({ lessonId, compact, nextHref }: { lessonId: string; compact?: boolean; nextHref?: string }) {
  const progress = await getProgress();
  if (!progress.available) return compact ? null : <Button disabled>Progression indisponible</Button>;
  return <CompleteButton lessonId={lessonId} completed={progress.completed.has(lessonId)} compact={compact} nextHref={nextHref} />;
}

export default function LessonPage({ params }: Props) {
  return (
    <Suspense fallback={<Skeleton className="m-8 h-96 rounded-lg bg-surface" />}>
      <LessonView params={params} />
    </Suspense>
  );
}

/** Barre commune à toutes les étapes : cours et chapitre, position, programme, progression. */
function StepBar({ lesson, outlineMobileOnly }: { lesson: Lesson; outlineMobileOnly?: boolean }) {
  const { meta, track, module: mod, prev, next } = lesson;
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
      step={{
        index: track.lessons.findIndex((l) => l.id === meta.id),
        total: track.lessons.length,
        prev: prev && { href: prev.href, title: prev.title },
        next: next && { href: next.href, title: next.title },
      }}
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
  const Icon = STEP_ICON[type];
  return <Icon />;
}

/** Lecteur : une seule page pour toutes les étapes d'un cours (leçon, vidéo, quiz, lab). */
async function LessonView({ params }: Pick<Props, "params">) {
  const { track: trackSlug, module: moduleSlug, lesson: lessonSlug } = await params;
  const lesson = getLesson(trackSlug, moduleSlug, lessonSlug);
  if (!lesson) notFound();

  if (lesson.meta.type === "lab") return <LabStep lesson={lesson} />;

  const { meta, track, next } = lesson;
  const quiz = getQuiz(meta);

  return (
    <div className="flex min-h-full flex-col">
      <VisitTracker lessonId={meta.id} />
      <AssistantContextSetter title={meta.title} page={{ kind: "lesson", lessonId: meta.id }} />

      <StepBar lesson={lesson} outlineMobileOnly />

      <div className="flex flex-1 items-stretch">
        <aside className="hidden w-80 shrink-0 border-r bg-sidebar/40 lg:block">
          <div className="sticky top-14 max-h-[calc(100dvh-3.5rem)] overflow-y-auto px-4 py-5">
            <Suspense fallback={<Syllabus track={track} currentId={meta.id} />}>
              <SyllabusWithProgress track={track} currentId={meta.id} />
            </Suspense>
          </div>
        </aside>

        <main className="min-w-0 flex-1 px-4 pt-10 pb-20 md:px-10">
          <article className="mx-auto flex max-w-3xl flex-col gap-6">
            <header className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={meta.type === "quiz" ? "cyan" : meta.type === "video" ? "amber" : "neutral"}>
                  <StepTypeIcon type={meta.type} />
                  {LESSON_KIND[meta.type][0].toUpperCase() + LESSON_KIND[meta.type].slice(1)}
                </Badge>
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock className="size-3.5" />
                  {meta.duration} min
                </span>
              </div>
              <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">{meta.title}</h1>
              {meta.description && <p className="text-lg text-muted-foreground">{meta.description}</p>}
            </header>
            {meta.videos.map((src) => (
              <Video key={src} src={src} title={meta.title} />
            ))}
            {meta.type === "video" && !meta.videos.length && <Video title={meta.title} />}
            <div className="lesson-content">
              <MdxContent source={lesson.source} components={getMdxComponents()} />
            </div>
            {quiz && <Quiz id={meta.id} title={meta.title} questions={quiz.questions} passRatio={quiz.passRatio} lessonId={meta.id} />}
            {/* Fin de l'étape : la navigation précédente / suivante est aussi dans la barre du haut. */}
            <Separator className="mt-10" />
            <div className="flex flex-wrap items-center justify-between gap-4 py-4">
              <Suspense fallback={<Button size="lg" className="h-10 px-4" disabled>Marquer comme terminée</Button>}>
                <Completion lessonId={meta.id} nextHref={next?.href} />
              </Suspense>
              {next && (
                <Link href={next.href} prefetch className={buttonVariants({ variant: "outline", size: "lg", className: "h-10 px-4" })}>
                  <span className="max-w-64 truncate">{next.title}</span>
                  <ArrowRight data-icon="inline-end" />
                </Link>
              )}
            </div>
          </article>
        </main>
      </div>

    </div>
  );
}
