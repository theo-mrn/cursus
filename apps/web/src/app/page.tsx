import { Suspense } from "react";
import Link from "next/link";
import { CourseCard, UpcomingCourseCard } from "@/components/course/course-card";
import { ProgressBar } from "@/components/course/progress";
import { Metrics, Page, PageHeading, SectionTitle } from "@/components/shell/page";
import { ArrowRight, CheckCircle2, DatabaseZap, PartyPopper } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getLabs } from "@/lib/content/labs";
import { getAllLessons, getLessonMeta, getTrack, getTracks } from "@/lib/content/loader";
import { formatDuration, formatRelative } from "@/lib/format";
import { nextStep } from "@/lib/next-step";
import { getLabResults, getProgress, getQuizStats, getRecentCompletions, getStreak } from "@/lib/progress";
import { siteConfig } from "@/lib/site";


async function Stats() {
  const [progress, quiz, streak] = await Promise.all([getProgress(), getQuizStats(), getStreak()]);
  const lessons = getAllLessons();
  const done = lessons.filter((l) => progress.completed.has(l.id)).length;
  const allLabs = getLabs();
  const labs = await Promise.all(allLabs.map(async (lab) => ({ res: await getLabResults(lab.id), lab })));
  const labsDone = labs.filter((l) => l.res.passed.size >= l.lab.tasks.length).length;
  const remaining = lessons.filter((l) => !progress.completed.has(l.id)).reduce((a, l) => a + l.duration, 0);
  return (
    <Metrics
      items={[
        { label: "Série", value: streak, unit: streak > 1 ? "jours" : "jour" },
        { label: "Leçons terminées", value: done, unit: `/ ${lessons.length}` },
        { label: "Labs réussis", value: labsDone, unit: `/ ${allLabs.length}` },
        { label: "Quiz réussis", value: quiz.passedQuizzes },
        { label: "Temps restant", value: formatDuration(remaining) },
      ]}
    />
  );
}

/** « Reprendre » : la prochaine étape et le bouton principal. */
async function Resume() {
  const progress = await getProgress();
  const { lesson, label } = nextStep(getAllLessons(), progress.completed, progress.lastVisited?.lessonId);
  if (!progress.available) {
    return (
      <Alert variant="destructive">
        <DatabaseZap />
        <AlertTitle>Base de données injoignable</AlertTitle>
        <AlertDescription>
          Lance <code className="font-mono">pnpm db:up</code> pour retrouver ta progression.
        </AlertDescription>
      </Alert>
    );
  }
  if (!lesson) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <PartyPopper className="size-5 text-success" />
            Tous tes cours sont terminés.
          </CardTitle>
        </CardHeader>
      </Card>
    );
  }
  const track = getTrack(lesson.trackSlug)!;
  const mi = track.modules.findIndex((m) => m.slug === lesson.moduleSlug);
  const mod = track.modules[mi];
  const li = mod.lessons.findIndex((l) => l.id === lesson.id);
  const done = track.lessons.filter((l) => progress.completed.has(l.id)).length;

  return (
    <Card aria-label="Reprendre" className="bg-gradient-to-br from-amber-soft/60 via-card to-card">
      <CardHeader>
        <CardDescription className="font-medium text-amber-text">{label}</CardDescription>
        <CardTitle className="text-xl tracking-tight">{lesson.title}</CardTitle>
        <CardDescription>
          {track.title} · Chapitre {mi + 1}, {mod.title} · Étape {li + 1} sur {mod.lessons.length} · {formatDuration(lesson.duration)}
        </CardDescription>
        <CardAction>
          <Link href={lesson.href} prefetch className={buttonVariants({ size: "lg" })}>
            Continuer
            <ArrowRight data-icon="inline-end" />
          </Link>
        </CardAction>
      </CardHeader>
      <CardContent>
        <ProgressBar value={(done / track.lessons.length) * 100} label={`${track.title} · ${done} étapes sur ${track.lessons.length}`} className="max-w-md" />
      </CardContent>
    </Card>
  );
}

async function MyCourses() {
  const progress = await getProgress();
  return (
    <>
      {getTracks().map((t) => (
        <CourseCard key={t.slug} track={t} done={t.lessons.filter((l) => progress.completed.has(l.id)).length} />
      ))}
    </>
  );
}

async function Activity() {
  const rows = await getRecentCompletions(6);
  const now = new Date();
  const items = rows.map((r) => ({ lesson: getLessonMeta(r.lessonId), at: r.completedAt! })).filter((r) => r.lesson);
  if (items.length === 0) return <li className="px-4 py-3 text-sm text-muted-foreground">Aucune activité pour l&apos;instant.</li>;
  return (
    <>
      {items.map(({ lesson, at }) => (
        <li key={lesson!.id} className="flex items-start gap-3 px-4 py-3 text-sm">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" />
          <Link href={lesson!.href} className="flex-1 hover:underline">
            {lesson!.title}
          </Link>
          <span className="text-xs whitespace-nowrap text-muted-foreground">{formatRelative(at, now)}</span>
        </li>
      ))}
    </>
  );
}

export default function HomePage() {
  return (
    <Page>
      <PageHeading title="Salut" description="Reprends là où tu t'es arrêté." />

      <Suspense fallback={<Skeleton className="h-40 rounded-xl" />}>
        <Resume />
      </Suspense>

      <Suspense fallback={<Skeleton className="h-24 rounded-xl" />}>
        <Stats />
      </Suspense>

      <div className="grid items-start gap-8 lg:grid-cols-[1fr_340px]">
        <section aria-label="Mes cours" className="flex min-w-0 flex-col gap-4">
          <SectionTitle
            title="Mes cours"
            action={
              <Link href="/parcours" className={buttonVariants({ variant: "ghost", size: "sm" })}>
                Voir le catalogue
                <ArrowRight data-icon="inline-end" />
              </Link>
            }
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Suspense
              fallback={getTracks().map((t) => (
                <CourseCard key={t.slug} track={t} />
              ))}
            >
              <MyCourses />
            </Suspense>
            {siteConfig.upcomingTracks.slice(0, 1).map((t) => (
              <UpcomingCourseCard key={t.title} {...t} />
            ))}
          </div>
        </section>

        <section aria-label="Activité récente" className="flex flex-col gap-4">
          <SectionTitle title="Activité récente" />
          <Card className="py-1">
            <ol className="divide-y">
              <Suspense fallback={<li className="px-4 py-3 text-sm text-muted-foreground">Chargement…</li>}>
                <Activity />
              </Suspense>
            </ol>
          </Card>
        </section>
      </div>
    </Page>
  );
}
