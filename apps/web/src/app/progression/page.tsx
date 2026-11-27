import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Check, ClipboardList, X } from "lucide-react";
import { ProgressBar } from "@/components/course/progress";
import { Metrics, Page, PageHeading, SectionTitle } from "@/components/shell/page";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getLabs } from "@/lib/content/labs";
import { getLessonMeta, getTracks } from "@/lib/content/loader";
import { formatRelative } from "@/lib/format";
import { getActivityDays, getLabResults, getProgress, getQuizHistory, getStreak } from "@/lib/progress";
import { QUIZ_PASS_RATIO } from "@/lib/site";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Progression" };

const WEEKS = 26;
const DAY_LABELS = ["lun", "", "mer", "", "ven", "", ""];
const monthFmt = new Intl.DateTimeFormat("fr-FR", { month: "short" });
const dayFmt = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" });

/** Calendrier d'activité : une case par jour, ambre si tu as travaillé ce jour-là. */
async function ActivityCalendar() {
  const [days, streak] = await Promise.all([getActivityDays(WEEKS * 7 + 7), getStreak()]);
  const today = new Date();
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  // Début : le lundi d'il y a WEEKS-1 semaines.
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

  return (
    <Card>
      <CardHeader>
        <CardTitle>Activité</CardTitle>
        <CardDescription>
          {active} jour{active > 1 ? "s" : ""} actif{active > 1 ? "s" : ""} sur les {WEEKS} dernières semaines · série de {streak} jour{streak > 1 ? "s" : ""}
        </CardDescription>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        <div className="inline-flex gap-2">
          <div className="grid grid-rows-7 gap-[3px] pt-5 text-[10px] leading-[13px] text-muted-foreground">
            {DAY_LABELS.map((l, i) => (
              <span key={i} className="h-[13px]">
                {l}
              </span>
            ))}
          </div>
          <div className="flex gap-[3px]">
            {weeks.map((week, w) => (
              <div key={w} className="flex flex-col gap-[3px]">
                <span className="h-4 w-[13px] overflow-visible text-[10px] whitespace-nowrap text-muted-foreground">{week[0].getUTCDate() <= 7 ? monthFmt.format(week[0]) : ""}</span>
                {week.map((d) => {
                  const future = d > today;
                  const on = days.has(iso(d));
                  return (
                    <span
                      key={iso(d)}
                      title={`${dayFmt.format(d)}${on ? " · actif" : ""}`}
                      className={cn("size-[13px] rounded-[3px]", future ? "bg-transparent" : on ? "bg-primary" : "bg-foreground/10")}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function Count({ done, total, className }: { done: number; total: number; className?: string }) {
  return <span className={cn("tabular-nums", done >= total ? "text-success" : "text-muted-foreground", className)}>{done}/{total}</span>;
}

async function Courses() {
  const progress = await getProgress();
  return (
    <div className="flex flex-col gap-4">
      {getTracks().map((t) => {
        const done = t.lessons.filter((l) => progress.completed.has(l.id)).length;
        return (
          <Card key={t.slug} className="gap-0 py-0">
            <Link href={t.href} className="flex flex-col gap-3 border-b p-4 transition-colors hover:bg-muted/50">
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-heading text-base font-medium">{t.title}</span>
                <span className="text-muted-foreground tabular-nums">
                  {done}/{t.lessons.length} leçons
                </span>
              </div>
              <ProgressBar value={(done / t.lessons.length) * 100} />
            </Link>
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-10 pl-4 text-muted-foreground">#</TableHead>
                  <TableHead className="text-muted-foreground">Chapitre</TableHead>
                  <TableHead className="hidden w-40 text-muted-foreground sm:table-cell">Avancement</TableHead>
                  <TableHead className="w-14 pr-4 text-right text-muted-foreground">Leçons</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {t.modules.map((m, mi) => {
                  const mDone = m.lessons.filter((l) => progress.completed.has(l.id)).length;
                  return (
                    <TableRow key={m.slug}>
                      <TableCell className="pl-4 text-muted-foreground tabular-nums">{mi + 1}</TableCell>
                      <TableCell className="whitespace-normal">{m.title}</TableCell>
                      <TableCell className="hidden sm:table-cell">
                        <ProgressBar value={(mDone / m.lessons.length) * 100} />
                      </TableCell>
                      <TableCell className="pr-4 text-right">
                        <Count done={mDone} total={m.lessons.length} />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Card>
        );
      })}
    </div>
  );
}

async function Labs() {
  const labs = await Promise.all(getLabs().map(async (lab) => ({ lab, res: await getLabResults(lab.id) })));
  return (
    <Card className="py-0">
      <Table>
        <TableBody>
          {labs.map(({ lab, res }) => {
            const n = res.passed.size;
            const total = lab.tasks.length;
            return (
              <TableRow key={lab.id} className="relative">
                <TableCell className="py-2.5 pl-4 whitespace-normal">
                  <Link href={lab.href} className="after:absolute after:inset-0">
                    {lab.title}
                  </Link>
                  <span className="mt-1.5 flex gap-1" aria-label={`${n} questions validées sur ${total}`}>
                    {lab.tasks.map((_, i) => (
                      <span key={i} className={cn("h-1 w-3 rounded-full", res.passed.has(i) ? "bg-success" : "bg-foreground/15")} />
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
    </Card>
  );
}

async function QuizHistory() {
  const rows = await getQuizHistory(12);
  const now = new Date();
  if (rows.length === 0) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ClipboardList />
          </EmptyMedia>
          <EmptyTitle>Aucun quiz pour l&apos;instant</EmptyTitle>
          <EmptyDescription>Tes tentatives apparaîtront ici.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }
  return (
    <Card className="py-0">
      <Table>
        <TableBody>
          {rows.map((r, i) => {
            const lesson = getLessonMeta(r.lessonId);
            const passed = r.score / r.total >= QUIZ_PASS_RATIO;
            return (
              <TableRow key={i}>
                <TableCell className="w-0 pl-4">
                  {passed ? <Check aria-label="Réussi" className="size-4 text-success" /> : <X aria-label="Échoué" className="size-4 text-destructive" />}
                </TableCell>
                <TableCell className="max-w-0 py-2.5">
                  <span className="block truncate">{lesson?.title ?? r.quizId}</span>
                  <span className="block text-xs text-muted-foreground">{formatRelative(r.createdAt, now)}</span>
                </TableCell>
                <TableCell className="w-0 pr-4 text-right tabular-nums">
                  {r.score}/{r.total}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </Card>
  );
}

async function Summary() {
  const [progress, streak, history] = await Promise.all([getProgress(), getStreak(), getQuizHistory(500)]);
  const lessons = getTracks().flatMap((t) => t.lessons);
  const best = new Map<string, number>();
  for (const r of history) best.set(r.quizId, Math.max(best.get(r.quizId) ?? 0, r.score / r.total));
  return (
    <Metrics
      className="sm:grid-cols-2 lg:grid-cols-4"
      items={[
        { label: "Série", value: streak, unit: streak > 1 ? "jours" : "jour" },
        { label: "Leçons terminées", value: lessons.filter((l) => progress.completed.has(l.id)).length, unit: `/ ${lessons.length}` },
        { label: "Quiz réussis", value: [...best.values()].filter((v) => v >= QUIZ_PASS_RATIO).length },
        { label: "Tentatives de quiz", value: history.length },
      ]}
    />
  );
}

export default function ProgressionPage() {
  return (
    <Page>
      <PageHeading title="Progression" description="Ton activité, ton avancement par chapitre, tes quiz et tes labs." />
      <Suspense fallback={<Skeleton className="h-[86px] rounded-xl" />}>
        <Summary />
      </Suspense>
      <Suspense fallback={<Skeleton className="h-52 rounded-xl" />}>
        <ActivityCalendar />
      </Suspense>
      <div className="flex flex-wrap items-start gap-8">
        <section className="flex min-w-0 flex-[999_1_520px] flex-col gap-4">
          <SectionTitle title="Cours" />
          <Suspense fallback={<Skeleton className="h-40 rounded-xl" />}>
            <Courses />
          </Suspense>
        </section>
        <section className="flex min-w-0 max-w-[420px] flex-[1_1_320px] flex-col gap-4">
          <SectionTitle title="Labs" />
          <Suspense fallback={<Skeleton className="h-24 rounded-xl" />}>
            <Labs />
          </Suspense>
          <SectionTitle title="Derniers quiz" className="mt-4" />
          <Suspense fallback={<Skeleton className="h-24 rounded-xl" />}>
            <QuizHistory />
          </Suspense>
        </section>
      </div>
    </Page>
  );
}
