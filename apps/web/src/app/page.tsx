import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, BookCheck, CheckCircle2, CircleHelp, Clock, Flame, PartyPopper } from "lucide-react";
import { TrackCard } from "@/components/dashboard/track-card";
import { DbWarning } from "@/components/db-warning";
import { LessonTypeIcon } from "@/components/lesson/lesson-type-icon";
import { Skeleton } from "@/components/ui/skeleton";
import { buttonVariants } from "@/components/ui/button";
import { getAllLessons, getLessonMeta, getTrack, getTracks } from "@/lib/content/loader";
import { LESSON_TYPE_LABELS } from "@/lib/content/types";
import { formatDuration, formatRelative } from "@/lib/format";
import { getProgress, getQuizStats, getRecentCompletions } from "@/lib/progress";

async function ResumeCard() {
  const progress = await getProgress();
  const lessons = getAllLessons();
  if (lessons.length === 0) return null;

  const last = progress.lastVisited && getLessonMeta(progress.lastVisited.lessonId);
  let target = lessons.find((l) => !progress.completed.has(l.id));
  let label = "Commence ton apprentissage";

  if (last && !progress.completed.has(last.id)) {
    target = last;
    label = "Reprendre là où tu t'es arrêté";
  } else if (last) {
    const idx = lessons.findIndex((l) => l.id === last.id);
    target = lessons.slice(idx + 1).find((l) => !progress.completed.has(l.id)) ?? target;
    label = "Leçon suivante";
  }

  if (!target) {
    return (
      <div className="flex items-center gap-4 rounded-2xl border bg-card p-6">
        <PartyPopper className="size-8 text-success" />
        <div>
          <p className="text-lg font-semibold">Tout est terminé, bravo !</p>
          <p className="text-muted-foreground">De nouveaux modules arrivent bientôt.</p>
        </div>
      </div>
    );
  }

  const track = getTrack(target.trackSlug)!;
  const mod = track.modules.find((m) => m.slug === target.moduleSlug)!;

  return (
    <div className="space-y-3">
      {!progress.available && <DbWarning />}
      <Link
        href={target.href}
        className="group relative flex flex-col gap-6 overflow-hidden rounded-2xl border bg-card p-6 transition-colors hover:border-primary/50 sm:flex-row sm:items-center sm:p-7"
      >
        <div className="pointer-events-none absolute -top-24 -right-24 size-64 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative min-w-0 flex-1 space-y-2">
          <p className="text-sm font-medium text-primary">{label}</p>
          <h2 className="text-2xl font-semibold tracking-tight">{target.title}</h2>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
            <span>
              {track.title} · {mod.title}
            </span>
            <span className="flex items-center gap-1.5">
              <LessonTypeIcon type={target.type} className="size-3.5" />
              {LESSON_TYPE_LABELS[target.type]}
            </span>
            <span className="flex items-center gap-1.5">
              <Clock className="size-3.5" />
              {formatDuration(target.duration)}
            </span>
          </p>
        </div>
        <span className={buttonVariants({ size: "lg", className: "relative h-10 px-4" })}>
          Continuer
          <ArrowRight data-icon="inline-end" />
        </span>
      </Link>
    </div>
  );
}

async function Stats() {
  const [progress, quiz] = await Promise.all([getProgress(), getQuizStats()]);
  const lessons = getAllLessons();
  const done = lessons.filter((l) => progress.completed.has(l.id));
  const remaining = lessons.filter((l) => !progress.completed.has(l.id)).reduce((a, l) => a + l.duration, 0);
  const pct = lessons.length ? Math.round((done.length / lessons.length) * 100) : 0;

  const items = [
    { icon: BookCheck, label: "Leçons terminées", value: `${done.length}`, hint: `sur ${lessons.length}` },
    { icon: Flame, label: "Progression globale", value: `${pct} %`, hint: "tous parcours" },
    {
      icon: CircleHelp,
      label: "QCM réussis",
      value: `${quiz.passedQuizzes}`,
      hint: quiz.averageScore !== null ? `moyenne ${quiz.averageScore} %` : "aucune tentative",
    },
    { icon: Clock, label: "Temps restant", value: formatDuration(remaining), hint: "estimé" },
  ];

  return <StatsGrid items={items} />;
}

function StatsGrid({ items }: { items: { icon: typeof Clock; label: string; value: string; hint: string }[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {items.map(({ icon: Icon, label, value, hint }) => (
        <div key={label} className="rounded-xl border bg-card p-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Icon className="size-4" />
            {label}
          </div>
          <p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
          <p className="text-xs text-muted-foreground">{hint}</p>
        </div>
      ))}
    </div>
  );
}

async function RecentActivity() {
  const rows = await getRecentCompletions(6);
  const now = new Date();
  const items = rows
    .map((r) => ({ lesson: getLessonMeta(r.lessonId), at: r.completedAt! }))
    .filter((r) => r.lesson);

  if (items.length === 0) {
    return <p className="px-1 text-sm text-muted-foreground">Rien pour l&apos;instant. Ta première leçon terminée apparaîtra ici.</p>;
  }
  return (
    <ul className="space-y-1">
      {items.map(({ lesson, at }) => (
        <li key={lesson!.id}>
          <Link href={lesson!.href} className="flex items-center gap-3 rounded-lg px-2 py-2 text-sm hover:bg-muted/50">
            <CheckCircle2 className="size-4 shrink-0 text-success" />
            <span className="min-w-0 flex-1 truncate">{lesson!.title}</span>
            <span className="shrink-0 text-xs text-muted-foreground">{formatRelative(at, now)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function DashboardPage() {
  const tracks = getTracks();
  return (
    <main className="mx-auto max-w-6xl space-y-10 px-4 py-10 sm:px-8 lg:py-12">
      <header className="space-y-1.5">
        <h1 className="text-3xl font-bold tracking-tight">Content de te revoir</h1>
        <p className="text-muted-foreground">Un peu chaque jour, c&apos;est comme ça qu&apos;on maîtrise Kubernetes.</p>
      </header>

      <Suspense fallback={<Skeleton className="h-36 rounded-2xl" />}>
        <ResumeCard />
      </Suspense>

      <Suspense fallback={<div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-27 rounded-xl" />)}</div>}>
        <Stats />
      </Suspense>

      <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
        <section className="space-y-4">
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-semibold">Tes parcours</h2>
            <Link href="/parcours" className="text-sm text-muted-foreground hover:text-foreground">
              Tout voir
            </Link>
          </div>
          <div className="grid gap-4">
            {tracks.map((t) => (
              <TrackCard key={t.slug} track={t} />
            ))}
          </div>
        </section>
        <section className="space-y-4">
          <h2 className="text-lg font-semibold">Activité récente</h2>
          <div className="rounded-xl border bg-card p-2">
            <Suspense fallback={<Skeleton className="h-24" />}>
              <RecentActivity />
            </Suspense>
          </div>
        </section>
      </div>
    </main>
  );
}
