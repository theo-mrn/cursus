import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Check, X } from "lucide-react";
import { ProgressBar } from "@/components/course/progress";
import { Metrics, Page, PageHeading, SectionTitle } from "@/components/shell/page";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getLabs } from "@/lib/content/labs";
import { getLessonMeta, getTracks } from "@/lib/content/loader";
import { cleanLabTitle } from "@/lib/format";
import { getActivityDays, getLabResults, getProgress, getQuizHistory, getStreak } from "@/lib/progress";
import { QUIZ_PASS_RATIO } from "@/lib/site";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Progression" };

const WEEKS = 52;
const DAY_LABELS = ["lun", "", "mer", "", "ven", "", ""];
const monthFmt = new Intl.DateTimeFormat("fr-FR", { month: "short" });
const dayFmt = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" });
const attemptFmt = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/** Calendrier d'activité : une case par jour, ambre si actif. */
async function ActivityCalendar() {
  const [days, streak] = await Promise.all([getActivityDays(WEEKS * 7 + 7), getStreak()]);
  const today = new Date();
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  const start = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
  start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7) - (WEEKS - 1) * 7);
  const weeks = Array.from({ length: WEEKS }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => {
      const date = new Date(start);
      date.setUTCDate(start.getUTCDate() + w * 7 + d);
      return date;
    }),
  );
  const active = weeks.flat().filter((d) => days.has(iso(d))).length;

  const todayIso = iso(today);
  return (
    <section aria-label="Activité" className="surface-bevel flex flex-col gap-4 rounded-2xl border border-white/10 bg-card p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-sm font-medium text-foreground">Activité sur {WEEKS} semaines</h2>
        <span className="font-mono text-xs text-muted-foreground tabular-nums">
          {active} jour{active > 1 ? "s" : ""} actif{active > 1 ? "s" : ""} · série de {streak} j
        </span>
      </div>
      <div className="overflow-x-auto pb-1">
        <div className="flex min-w-[700px] gap-2">
          <div className="grid grid-rows-7 gap-[4px] pt-5 text-[10px] leading-none text-muted-foreground">
            {DAY_LABELS.map((l, i) => (
              <span key={i} className="flex items-center">
                {l}
              </span>
            ))}
          </div>
          <div className="grid flex-1 gap-[4px]" style={{ gridTemplateColumns: `repeat(${WEEKS}, minmax(0, 1fr))` }}>
            {weeks.map((week, w) => (
              <div key={w} className="flex flex-col gap-[4px]">
                <span className="h-4 overflow-visible text-[10px] whitespace-nowrap text-muted-foreground">
                  {week[0].getUTCDate() <= 7 ? monthFmt.format(week[0]) : ""}
                </span>
                {week.map((d) => {
                  const key = iso(d);
                  const future = d > today;
                  const on = days.has(key);
                  const isToday = key === todayIso;
                  return (
                    <span
                      key={key}
                      title={`${dayFmt.format(d)}${on ? " · actif" : isToday ? " · aujourd'hui" : ""}`}
                      className={cn(
                        "aspect-square w-full rounded-[3px]",
                        future ? "bg-transparent" : on ? "bg-primary" : "bg-white/[0.06]",
                        isToday && "ring-1 ring-white/45 ring-offset-1 ring-offset-card",
                      )}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="flex items-center justify-end gap-3 text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-[2px] bg-white/[0.06]" aria-hidden />
          Inactif
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-[2px] bg-primary" aria-hidden />
          Actif
        </span>
      </div>
    </section>
  );
}

function Count({ done, total, className }: { done: number; total: number; className?: string }) {
  return (
    <span className={cn("font-mono text-xs tabular-nums", done >= total && total > 0 ? "text-success" : "text-muted-foreground", className)}>
      {done}/{total}
    </span>
  );
}

async function Courses() {
  const progress = await getProgress();
  return (
    <div className="flex flex-col gap-5">
      {getTracks().map((t) => {
        const done = t.lessons.filter((l) => progress.completed.has(l.id)).length;
        return (
          <div key={t.slug} className="overflow-hidden rounded-2xl border border-white/10 bg-card">
            <Link href={t.href} className="flex flex-col gap-3 border-b border-white/[0.06] p-5 transition-colors hover:bg-white/[0.03]">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-base font-semibold tracking-tight text-foreground">{t.title}</span>
                <span className="font-mono text-xs text-muted-foreground tabular-nums">
                  {done}/{t.lessons.length} étapes
                </span>
              </div>
              <ProgressBar value={(done / t.lessons.length) * 100} />
            </Link>
            <Table>
              <TableHeader>
                <TableRow className="border-white/[0.06] hover:bg-transparent">
                  <TableHead className="w-10 pl-5 text-xs text-muted-foreground">#</TableHead>
                  <TableHead className="text-xs text-muted-foreground">Chapitre</TableHead>
                  <TableHead className="hidden w-40 text-xs text-muted-foreground sm:table-cell">Avancement</TableHead>
                  <TableHead className="w-16 pr-5 text-right text-xs text-muted-foreground">Étapes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {t.modules.map((m, mi) => {
                  const mDone = m.lessons.filter((l) => progress.completed.has(l.id)).length;
                  return (
                    <TableRow key={m.slug} className="border-white/[0.06]">
                      <TableCell className="pl-5 font-mono text-xs text-muted-foreground tabular-nums">{mi + 1}</TableCell>
                      <TableCell className="whitespace-normal">{m.title}</TableCell>
                      <TableCell className="hidden sm:table-cell">
                        <ProgressBar value={(mDone / m.lessons.length) * 100} />
                      </TableCell>
                      <TableCell className="pr-5 text-right">
                        <Count done={mDone} total={m.lessons.length} />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        );
      })}
    </div>
  );
}

async function Labs() {
  const labs = await Promise.all(getLabs().map(async (lab) => ({ lab, res: await getLabResults(lab.id) })));
  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-card">
      <Table>
        <TableBody>
          {labs.map(({ lab, res }) => {
            const n = res.passed.size;
            const total = lab.tasks.length;
            return (
              <TableRow key={lab.id} className="relative border-white/[0.06]">
                <TableCell className="py-3 pl-4 whitespace-normal">
                  <Link href={lab.href} className="after:absolute after:inset-0">
                    {cleanLabTitle(lab.title)}
                  </Link>
                  <span className="mt-1.5 flex gap-1" aria-label={`${n} questions validées sur ${total}`}>
                    {lab.tasks.map((_, i) => (
                      <span key={i} className={cn("h-1 w-3 rounded-full", res.passed.has(i) ? "bg-success" : "bg-white/[0.12]")} />
                    ))}
                  </span>
                </TableCell>
                <TableCell className="w-0 pr-4 text-right">
                  <Count done={n} total={total} />
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}

async function QuizHistory() {
  const rows = await getQuizHistory(12);
  if (rows.length === 0) {
    return <p className="rounded-2xl border border-white/10 bg-card px-4 py-5 text-sm text-muted-foreground">Aucune tentative de quiz enregistrée.</p>;
  }
  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-card">
      <Table>
        <TableBody>
          {rows.map((r, i) => {
            const lesson = getLessonMeta(r.lessonId);
            const passed = r.score / r.total >= QUIZ_PASS_RATIO;
            return (
              <TableRow key={i} className="border-white/[0.06]">
                <TableCell className="w-0 pl-4">
                  {passed ? <Check aria-label="Réussi" className="size-4 text-success" /> : <X aria-label="Échoué" className="size-4 text-destructive" />}
                </TableCell>
                <TableCell className="max-w-0 py-3">
                  <span className="block truncate">{lesson?.title ?? r.quizId}</span>
                  <span className="block text-xs text-muted-foreground">{attemptFmt.format(r.createdAt)}</span>
                </TableCell>
                <TableCell className="w-0 pr-4 text-right font-mono text-xs tabular-nums">
                  {r.score}/{r.total}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}

async function Summary() {
  const [progress, streak, history] = await Promise.all([getProgress(), getStreak(), getQuizHistory(500)]);
  const lessons = getTracks().flatMap((t) => t.lessons);
  const best = new Map<string, number>();
  for (const r of history) best.set(r.quizId, Math.max(best.get(r.quizId) ?? 0, r.score / r.total));
  return (
    <Metrics
      items={[
        { label: "Série", value: streak, unit: streak > 1 ? "jours" : "jour" },
        { label: "Étapes terminées", value: lessons.filter((l) => progress.completed.has(l.id)).length, unit: `/ ${lessons.length}` },
        { label: "Quiz réussis", value: [...best.values()].filter((v) => v >= QUIZ_PASS_RATIO).length },
        { label: "Tentatives de quiz", value: history.length },
      ]}
    />
  );
}

export default function ProgressionPage() {
  return (
    <Page>
      <PageHeading title="Progression" />
      <Suspense fallback={<Skeleton className="h-[74px] rounded-xl" />}>
        <Summary />
      </Suspense>
      <Suspense fallback={<Skeleton className="h-52 rounded-2xl" />}>
        <ActivityCalendar />
      </Suspense>
      <div className="grid items-start gap-8 lg:grid-cols-[1fr_360px]">
        <section className="flex min-w-0 flex-col gap-4">
          <SectionTitle title="Parcours" />
          <Suspense fallback={<Skeleton className="h-40 rounded-2xl" />}>
            <Courses />
          </Suspense>
        </section>
        <section className="flex min-w-0 flex-col gap-4">
          <SectionTitle title="Derniers quiz" />
          <Suspense fallback={<Skeleton className="h-24 rounded-2xl" />}>
            <QuizHistory />
          </Suspense>
          <SectionTitle title="Labs" className="mt-4" />
          <Suspense fallback={<Skeleton className="h-24 rounded-2xl" />}>
            <Labs />
          </Suspense>
        </section>
      </div>
    </Page>
  );
}
