import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { CurriculumAccordion } from "@/components/course/curriculum";
import { CurriculumAccordionWithProgress, TrackProgressSummary } from "@/components/lesson/track-progress";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { CourseSkeleton } from "@/components/loading/skeletons";
import { getTrack, getTracks } from "@/lib/content/loader";
import { ENVIRONMENTS } from "@/lib/environments";
import type { TrackMeta } from "@/lib/content/types";
import { formatDuration, pluralize } from "@/lib/format";
import { nextStep } from "@/lib/next-step";
import { getProgress } from "@/lib/progress";
import { siteConfig } from "@/lib/site";

type Props = PageProps<"/parcours/[track]">;

export function generateStaticParams() {
  return getTracks().map((t) => ({ track: t.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const track = getTrack((await params).track);
  return track ? { title: track.title, description: track.tagline } : {};
}

async function StartButton({ track }: { track: TrackMeta }) {
  const progress = await getProgress();
  const started = track.lessons.some((l) => progress.visited.has(l.id) || progress.completed.has(l.id));
  const next = nextStep(track.lessons, progress.completed, progress.lastVisited?.lessonId).lesson ?? track.lessons[0];
  return (
    <Link
      href={next.href}
      prefetch
      className="cta-amber group/cta inline-flex h-11 w-full items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition-[background-color,transform] hover:bg-[#ffc043] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      {started ? "Reprendre le parcours" : "Démarrer le parcours"}
      <ArrowRight className="size-4 transition-transform group-hover/cta:translate-x-0.5" />
    </Link>
  );
}

export default function CoursePage({ params }: Props) {
  return (
    <Suspense fallback={<CourseSkeleton />}>
      <CourseView params={params} />
    </Suspense>
  );
}

async function CourseView({ params }: Pick<Props, "params">) {
  const track = getTrack((await params).track);
  if (!track || track.lessons.length === 0) notFound();
  const labs = track.lessons.filter((l) => l.lab || l.type === "lab").length;
  const quizzes = track.lessons.filter((l) => l.type === "quiz").length;
  const environment = ENVIRONMENTS[track.environment];
  const machines = track.environment === "wazuh" ? "indexer, manager, agent" : "controlplane, node01";

  return (
    <div className="flex min-h-full flex-col">
      {/* En-tête du parcours */}
      <div>
        <div className="mx-auto grid w-full max-w-7xl items-start gap-8 px-4 pt-6 pb-8 sm:px-6 lg:grid-cols-[1fr_320px] lg:px-8">
          <div className="flex min-w-0 flex-col gap-4">
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink render={<Link href="/parcours" />}>Parcours</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>{track.category}</BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>{track.title}</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-0.5 font-medium text-success">{track.level}</span>
              <span className="rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-0.5 font-mono text-muted-foreground">{environment.label}</span>
            </div>

            <h1 className="text-3xl font-semibold tracking-tight text-foreground md:text-4xl">{track.title}</h1>
            <p className="max-w-2xl text-base text-muted-foreground">{track.description}</p>
            <p className="font-mono text-xs text-muted-foreground tabular-nums">
              {pluralize(track.modules.length, "chapitre")} · {pluralize(track.lessons.length, "étape")} · {pluralize(labs, "lab")} · {pluralize(quizzes, "quiz")} ·{" "}
              {formatDuration(track.duration)}
            </p>
          </div>

          <div className="surface-bevel relative overflow-hidden rounded-2xl border border-white/10 bg-card p-5">
            <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/75 to-transparent" />
            <div className="relative z-10 flex flex-col gap-5">
              <Suspense fallback={<div className="h-9" />}>
                <TrackProgressSummary track={track} />
              </Suspense>
              <Suspense
                fallback={
                  <Link
                    href={track.lessons[0].href}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-foreground px-5 text-sm font-semibold text-background"
                  >
                    Démarrer le parcours
                    <ArrowRight className="size-4" />
                  </Link>
                }
              >
                <StartButton track={track} />
              </Suspense>
            </div>
          </div>
        </div>
      </div>

      {/* Corps : programme + référence */}
      <div className="mx-auto grid w-full max-w-7xl items-start gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_320px] lg:px-8">
        <section id="programme" className="flex min-w-0 scroll-mt-20 flex-col gap-4">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="text-lg font-semibold tracking-tight">Programme</h2>
            <span className="font-mono text-xs text-muted-foreground tabular-nums">
              {pluralize(track.modules.length, "chapitre")} · {pluralize(track.lessons.length, "étape")} · {formatDuration(track.duration)}
            </span>
          </div>
          <Suspense fallback={<CurriculumAccordion track={track} />}>
            <CurriculumAccordionWithProgress track={track} />
          </Suspense>
        </section>

        <aside className="flex flex-col gap-5 lg:sticky lg:top-24">
          <section className="rounded-2xl border border-white/10 bg-card p-5">
            <h3 className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">Environnement du lab</h3>
            <dl className="mt-3 divide-y divide-white/[0.06] text-sm">
              {[
                ["Version", environment.version],
                ["Machines", machines],
                ["Outils", environment.tools],
                ["Session", "30 min d'inactivité"],
              ].map(([k, v]) => (
                <div key={k} className="flex items-baseline justify-between gap-4 py-2.5 last:pb-0">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="font-mono text-xs text-foreground">{v}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="rounded-2xl border border-white/10 bg-card p-5">
            <h3 className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">Prérequis</h3>
            <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
              {track.prerequisites ?? "Être à l'aise avec la ligne de commande Linux et savoir lancer un conteneur Docker."}
            </p>
          </section>

          <section className="rounded-2xl border border-white/10 bg-card p-5">
            <h3 className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">À suivre</h3>
            <ul className="mt-3 divide-y divide-white/[0.06] text-sm">
              {siteConfig.upcomingTracks.slice(0, 3).map((t) => (
                <li key={t.title} className="flex items-baseline justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                  <span className="text-foreground/90">{t.title}</span>
                  <span className="text-xs text-muted-foreground">Bientôt</span>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
