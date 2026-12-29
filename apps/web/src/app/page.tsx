import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, DatabaseZap } from "lucide-react";
import { AssistantLauncher } from "@/components/home/assistant-launcher";
import {
  WorkspaceTabs,
  type WorkspaceCourseItem,
  type WorkspaceLabItem,
  type WorkspaceStepItem,
} from "@/components/home/workspace-tabs";
import { ChapterIcon, ContainerIcon, LabIcon, PlayIcon, QuizIcon } from "@/components/icons/cursus-icons";
import { ProgressRing } from "@/components/visuals/cluster-art";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ListSkeleton } from "@/components/loading/skeletons";
import { Skeleton } from "@/components/ui/skeleton";
import { getLabs, getPlaygrounds } from "@/lib/content/labs";
import { getAllLessons, getLessonMeta, getTrack, getTracks } from "@/lib/content/loader";
import { machineCount } from "@/lib/environments";
import type { LessonType } from "@/lib/content/types";
import { cleanLabTitle, formatDuration, formatRelative, pad } from "@/lib/format";
import { nextStep } from "@/lib/next-step";
import { getActivityDays, getLabResults, getProgress, getQuizStats, getRecentCompletions, getStreak } from "@/lib/progress";
import { siteConfig } from "@/lib/site";
import { cn } from "@/lib/utils";

const STEP_TYPE_ICON: Record<LessonType, React.ComponentType<{ className?: string }>> = {
  lecon: ChapterIcon,
  video: PlayIcon,
  quiz: QuizIcon,
  lab: LabIcon,
};

async function HeroSummary() {
  const [progress, allLabs] = [await getProgress(), getLabs()];
  const lessons = getAllLessons();
  const remaining = lessons.filter((l) => !progress.completed.has(l.id)).reduce((a, l) => a + l.duration, 0);
  const track = getTracks()[0];
  return (
    <p className="text-sm text-muted-foreground">
      {track ? `Parcours actif : ${track.title} · ` : ""}
      <span className="whitespace-nowrap">{formatDuration(remaining)} restantes</span>
      {" · "}
      <span className="whitespace-nowrap">{allLabs.length} labs pratiques</span>
    </p>
  );
}

/** Carte principale « Reprendre » dans l'en-tête neutre. */
async function ResumeCard() {
  const progress = await getProgress();
  if (!progress.available) {
    return (
      <Alert variant="destructive" className="rounded-2xl">
        <DatabaseZap />
        <AlertTitle>Base de données injoignable</AlertTitle>
        <AlertDescription>
          Lance <code className="font-mono">pnpm db:up</code> pour retrouver ta progression.
        </AlertDescription>
      </Alert>
    );
  }
  const { lesson, label } = nextStep(getAllLessons(), progress.completed, progress.lastVisited?.lessonId);
  if (!lesson) {
    return (
      <div className="flex flex-col justify-center gap-3 rounded-2xl border border-white/10 bg-card p-7">
        <span className="inline-flex items-center gap-2 text-sm font-medium text-success">
          <CheckCircle2 className="size-4" />
          Parcours terminé
        </span>
        <h2 className="text-xl font-semibold tracking-tight text-foreground">Toutes les étapes disponibles sont validées.</h2>
      </div>
    );
  }

  const track = getTrack(lesson.trackSlug)!;
  const mi = track.modules.findIndex((m) => m.slug === lesson.moduleSlug);
  const mod = track.modules[mi];
  const li = mod.lessons.findIndex((l) => l.id === lesson.id);
  const done = track.lessons.filter((l) => progress.completed.has(l.id)).length;
  const pct = track.lessons.length ? Math.round((done / track.lessons.length) * 100) : 0;
  const StepIcon = STEP_TYPE_ICON[lesson.type];

  return (
    <section aria-label="Reprendre" className="surface-bevel relative flex flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-card p-5 sm:p-7">
      <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/75 to-transparent" />

      <div className="relative z-10 flex flex-1 flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
            {track.title} · Chapitre {pad(mi + 1)}
          </span>
          <span className="font-mono text-xs text-muted-foreground tabular-nums">
            <strong className="font-semibold text-foreground">{pct} %</strong> · {done}/{track.lessons.length}
          </span>
        </div>

        <h2 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">{mod.title}</h2>

        <div className="mt-auto">
          <p className="mb-2 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">{label}</p>
          <div className="flex flex-col gap-4 rounded-xl border border-white/10 bg-background/95 p-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-4">
            <div className="flex min-w-0 items-center gap-3">
              <StepIcon className="size-4 shrink-0 text-muted-foreground" />
              <div className="min-w-0">
                <p className="truncate font-medium text-foreground">{lesson.title}</p>
                <p className="font-mono text-xs text-muted-foreground tabular-nums">
                  Étape {li + 1}/{mod.lessons.length} · {formatDuration(lesson.duration)}
                </p>
              </div>
            </div>
            <Link
              href={lesson.href}
              prefetch
              className="cta-amber group/cta inline-flex shrink-0 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-[background-color,transform] hover:bg-[#ffc043] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Continuer
              <ArrowRight className="size-4 transition-transform group-hover/cta:translate-x-0.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Barre de progression ambre intégrée */}
      <div className="relative z-10 mt-5 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]" aria-hidden>
        <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${pct > 0 ? Math.max(pct, 3) : 0}%` }} />
      </div>
    </section>
  );
}

/** Carte compacte de télémétrie en haut à droite — typographie pure, zéro tuiles d'icônes. */
async function GlobalStatsCard() {
  const [progress, quiz] = await Promise.all([getProgress(), getQuizStats()]);
  const lessons = getAllLessons();
  const done = lessons.filter((l) => progress.completed.has(l.id)).length;
  const allLabs = getLabs();
  const labRes = await Promise.all(allLabs.map(async (lab) => ({ res: await getLabResults(lab.id), total: lab.tasks.length })));
  const labsDone = labRes.filter((l) => l.res.passed.size >= l.total && l.total > 0).length;
  const remaining = lessons.filter((l) => !progress.completed.has(l.id)).reduce((a, l) => a + l.duration, 0);

  const overallPct = lessons.length ? Math.round((done / lessons.length) * 100) : 0;
  const labsPct = allLabs.length ? Math.round((labsDone / allLabs.length) * 100) : 0;
  const items = [
    { value: `${done}/${lessons.length}`, label: "Étapes", mono: true, pct: overallPct, bar: "bg-primary" },
    { value: `${labsDone}/${allLabs.length}`, label: "Labs", mono: true, pct: labsPct, bar: "bg-success" },
    { value: String(quiz.passedQuizzes), label: "Quiz réussis", mono: true },
    { value: formatDuration(remaining), label: "Restant", mono: false },
  ];

  return (
    <section aria-label="Activité globale" className="surface-bevel rounded-2xl border border-white/10 bg-card p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">Activité globale</h2>
        <ProgressRing value={overallPct} size={38} />
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-4">
        {items.map(({ value, label, mono, pct, bar }) => (
          <div key={label} className="flex flex-col gap-1">
            <dd className={cn("text-lg font-semibold tracking-tight whitespace-nowrap text-foreground tabular-nums", mono && "font-mono")}>{value}</dd>
            <dt className="text-xs text-muted-foreground">{label}</dt>
            {pct !== undefined && (
              <div className="mt-0.5 h-1 w-full overflow-hidden rounded-full bg-white/[0.07]" aria-hidden>
                <div className={cn("h-full rounded-full transition-[width]", bar)} style={{ width: `${pct > 0 ? Math.max(pct, 4) : 0}%` }} />
              </div>
            )}
          </div>
        ))}
      </dl>
    </section>
  );
}

/** Calendrier compact 12 semaines + série réelle. */
async function EngagementCard() {
  const weeksCount = 12;
  const [days, streak] = await Promise.all([getActivityDays(weeksCount * 7 + 7), getStreak()]);
  const today = new Date();
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  const start = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
  start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7) - (weeksCount - 1) * 7);
  const weeks = Array.from({ length: weeksCount }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => {
      const date = new Date(start);
      date.setUTCDate(start.getUTCDate() + w * 7 + d);
      return date;
    }),
  );
  const activeCount = weeks.flat().filter((d) => days.has(iso(d))).length;

  const todayIso = iso(today);
  return (
    <section aria-label="Engagement" className="surface-bevel flex flex-col gap-4 rounded-2xl border border-white/10 bg-card p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">Engagement · 12 sem.</span>
        <span className="font-mono text-xs text-muted-foreground tabular-nums">
          série <strong className="font-semibold text-foreground">{streak} j</strong>
        </span>
      </div>
      <div className="flex justify-between gap-1" aria-label={`${activeCount} jours actifs sur les 12 dernières semaines`}>
        {weeks.map((week, w) => (
          <div key={w} className="flex flex-col gap-1">
            {week.map((d) => {
              const key = iso(d);
              const future = d > today;
              const on = days.has(key);
              const isToday = key === todayIso;
              return (
                <span
                  key={key}
                  title={key + (on ? " · actif" : isToday ? " · aujourd'hui" : "")}
                  className={cn(
                    "size-3 rounded-[3px]",
                    future ? "bg-transparent" : on ? "bg-primary" : "bg-white/[0.06]",
                    isToday && "ring-1 ring-white/45 ring-offset-1 ring-offset-card",
                  )}
                />
              );
            })}
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between border-t border-white/[0.06] pt-3 text-xs">
        <span className="text-muted-foreground tabular-nums">
          {activeCount} jour{activeCount > 1 ? "s" : ""} actif{activeCount > 1 ? "s" : ""}
        </span>
        <Link href="/progression" className="inline-flex items-center gap-1 font-medium text-muted-foreground transition-colors hover:text-foreground">
          Progression
          <ArrowRight className="size-3" />
        </Link>
      </div>
    </section>
  );
}

async function RecentActivityCard() {
  const rows = await getRecentCompletions(5);
  const now = new Date();
  const items = rows.map((r) => ({ lesson: getLessonMeta(r.lessonId), at: r.completedAt! })).filter((r) => r.lesson);
  return (
    <section aria-label="Activité récente" className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-card p-5">
      <span className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">Activité récente</span>
      {items.length === 0 ? (
        <p className="text-xs text-muted-foreground">Aucune leçon terminée pour l&apos;instant.</p>
      ) : (
        <ol className="divide-y divide-white/[0.06]">
          {items.map(({ lesson, at }) => (
            <li key={lesson!.id} className="flex items-baseline justify-between gap-3 py-2.5 text-xs first:pt-1 last:pb-0">
              <Link href={lesson!.href} className="min-w-0 truncate text-foreground/90 transition-colors hover:text-foreground hover:underline">
                {lesson!.title}
              </Link>
              <span className="shrink-0 font-mono text-[11px] whitespace-nowrap text-muted-foreground">{formatRelative(at, now)}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function PlaygroundsCard() {
  const playgrounds = getPlaygrounds();
  if (!playgrounds.length) return null;
  return (
    <section aria-label="Playgrounds" className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-card p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">Playgrounds</span>
        <Link href="/playgrounds" className="text-xs text-muted-foreground transition-colors hover:text-foreground">
          Tous
        </Link>
      </div>
      <ul className="divide-y divide-white/[0.06]">
        {playgrounds.map((p) => (
          <li key={p.id}>
            <Link href={p.href} className="group flex items-center gap-3 py-2.5 transition-colors first:pt-1 last:pb-0">
              <ContainerIcon className="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-foreground" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-foreground">{p.title}</p>
                <p className="truncate font-mono text-[11px] text-muted-foreground">{p.nodes.join(" · ")}</p>
              </div>
              <ArrowRight className="size-3.5 shrink-0 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

async function LowerWorkspace() {
  const progress = await getProgress();
  const tracks = getTracks();
  const allLessons = getAllLessons();
  const { lesson } = nextStep(allLessons, progress.completed, progress.lastVisited?.lessonId);

  // Construire la file du chapitre actif (fenêtre de 6 étapes centrée autour de l'étape courante)
  let chapterHeader: { title: string; done: number; total: number; trackHref: string } | undefined;
  let chapterSteps: WorkspaceStepItem[] = [];
  if (lesson) {
    const track = getTrack(lesson.trackSlug)!;
    const mi = track.modules.findIndex((m) => m.slug === lesson.moduleSlug);
    const mod = track.modules[mi];
    const li = mod.lessons.findIndex((l) => l.id === lesson.id);
    const startIdx = Math.max(0, Math.min(li - 2, mod.lessons.length - 6));
    const slice = mod.lessons.slice(startIdx, startIdx + 6);
    chapterHeader = {
      title: `${pad(mi + 1)} · ${mod.title}`,
      done: mod.lessons.filter((l) => progress.completed.has(l.id)).length,
      total: mod.lessons.length,
      trackHref: track.href,
    };
    chapterSteps = slice.map((l) => ({
      id: l.id,
      title: l.title,
      href: l.href,
      type: l.type,
      durationLabel: formatDuration(l.duration),
      done: progress.completed.has(l.id),
      current: l.id === lesson.id,
    }));
  }

  // Index des chapitres pour afficher des libellés lisibles sur les labs
  const chapterMap = new Map<string, string>();
  for (const t of tracks) {
    t.modules.forEach((m, mi) => {
      chapterMap.set(`${t.slug}/${m.slug}`, `Ch. ${pad(mi + 1)} · ${m.title}`);
    });
  }

  const courses: WorkspaceCourseItem[] = tracks.map((t) => ({
    slug: t.slug,
    title: t.title,
    tagline: t.tagline,
    category: t.category,
    level: t.level,
    command: t.command,
    href: t.href,
    modulesCount: t.modules.length,
    labsCount: t.lessons.filter((l) => l.lab || l.type === "lab").length,
    durationLabel: formatDuration(t.duration),
    done: t.lessons.filter((l) => progress.completed.has(l.id)).length,
    total: t.lessons.length,
  }));

  const rawLabs = getLabs();
  const labs: WorkspaceLabItem[] = await Promise.all(
    rawLabs.map(async (lab) => {
      const res = await getLabResults(lab.id);
      const key = lab.lesson ? `${lab.lesson.trackSlug}/${lab.lesson.moduleSlug}` : "";
      return {
        id: lab.id,
        title: cleanLabTitle(lab.title),
        chapterLabel: chapterMap.get(key) ?? "Lab pratique",
        href: lab.href,
        passed: res.passed.size,
        total: lab.tasks.length,
        machines: machineCount(lab.environment, lab.nodes.length),
      };
    }),
  );

  const sidebar = (
    <>
      <Suspense fallback={<Skeleton className="h-44 rounded-2xl" />}>
        <EngagementCard />
      </Suspense>
      <Suspense fallback={<Skeleton className="h-48 rounded-2xl" />}>
        <RecentActivityCard />
      </Suspense>
      <PlaygroundsCard />
    </>
  );

  return (
    <WorkspaceTabs
      chapterHeader={chapterHeader}
      chapterSteps={chapterSteps}
      courses={courses}
      labs={labs}
      upcomingTracks={siteConfig.upcomingTracks}
      sidebar={sidebar}
    />
  );
}

export default function HomePage() {
  return (
    <div className="flex min-h-full flex-col">
      {/* En-tête de l'espace */}
      <div>
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 pt-6 pb-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-[26px]">Mon espace</h1>
            <Suspense fallback={<div className="h-5 w-72 rounded bg-white/[0.04]" />}>
              <HeroSummary />
            </Suspense>
          </div>

          <div className="grid items-stretch gap-5 lg:grid-cols-[1fr_340px]">
            <Suspense fallback={<Skeleton className="h-56 rounded-2xl" />}>
              <ResumeCard />
            </Suspense>
            <div className="flex flex-col justify-between gap-4">
              <Suspense fallback={<Skeleton className="h-40 rounded-2xl" />}>
                <GlobalStatsCard />
              </Suspense>
              <AssistantLauncher />
            </div>
          </div>
        </div>
      </div>

      {/* Workspace à onglets */}
      <Suspense
        fallback={
          <div className="mx-auto mt-8 w-full max-w-7xl px-4 sm:px-6 lg:px-8">
            <ListSkeleton />
          </div>
        }
      >
        <LowerWorkspace />
      </Suspense>
    </div>
  );
}
