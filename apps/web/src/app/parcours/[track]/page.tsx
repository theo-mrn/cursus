import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CurriculumAccordion } from "@/components/course/curriculum";
import { CourseCover } from "@/components/course/cover";
import { CurriculumAccordionWithProgress, TrackProgressSummary } from "@/components/lesson/track-progress";
import { CheckCircle2, Info } from "lucide-react";
import { Metrics } from "@/components/shell/page";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { buttonVariants } from "@/components/ui/button";
import { Badge, levelTone } from "@/components/ui/cursus-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { getTrack, getTracks } from "@/lib/content/loader";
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
    <Link href={next.href} prefetch className={buttonVariants({ size: "lg", className: "w-full" })}>
      {started ? "Reprendre le cours" : "Démarrer le cours"}
    </Link>
  );
}

export default function CoursePage({ params }: Props) {
  return (
    <Suspense fallback={<Skeleton className="m-8 h-80 rounded-xl" />}>
      <CourseView params={params} />
    </Suspense>
  );
}

async function CourseView({ params }: Pick<Props, "params">) {
  const track = getTrack((await params).track);
  if (!track || track.lessons.length === 0) notFound();
  const labs = track.lessons.filter((l) => l.lab || l.type === "lab").length;
  const quizzes = track.lessons.filter((l) => l.type === "quiz").length;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 pt-8 pb-24 md:px-8">
      <div className="grid items-start gap-8 lg:grid-cols-[1fr_360px]">
        <div className="flex min-w-0 flex-col gap-5">
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink render={<Link href="/parcours" />}>Catalogue</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>{track.category}</BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>{track.title}</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
          <div className="flex flex-wrap gap-2">
            <Badge tone={levelTone(track.level)}>{track.level}</Badge>
            <Badge>Kubernetes 1.36</Badge>
          </div>
          <h1 className="text-4xl font-semibold tracking-tight md:text-5xl">{track.title}</h1>
          <p className="max-w-2xl text-lg text-muted-foreground">{track.description}</p>
          <Metrics
            className="max-w-2xl lg:grid-cols-4"
            items={[
              { label: "Chapitres", value: track.modules.length },
              { label: "Durée", value: formatDuration(track.duration) },
              { label: "Labs", value: labs },
              { label: "Quiz", value: quizzes },
            ]}
          />
        </div>

        <Card className="pt-0 lg:sticky lg:top-6">
          <CourseCover command={track.command} className="h-36" />
          <CardContent className="flex flex-col gap-4">
            <Suspense fallback={<div className="h-8" />}>
              <TrackProgressSummary track={track} />
            </Suspense>
            <Suspense
              fallback={
                <Link href={track.lessons[0].href} className={buttonVariants({ size: "lg", className: "w-full" })}>
                  Démarrer le cours
                </Link>
              }
            >
              <StartButton track={track} />
            </Suspense>
            <a href="#programme" className={buttonVariants({ variant: "outline", size: "lg", className: "w-full" })}>
              Voir le programme
            </a>
            <Separator />
            <ul className="flex flex-col gap-2.5 text-sm text-muted-foreground">
              {["Terminal en ligne, rien à installer", "Vérifications automatiques des labs", "Un vrai cluster Kubernetes par lab"].map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <CheckCircle2 className="size-4 shrink-0 text-success" />
                  {t}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-[1fr_360px]">
        <section id="programme" className="flex min-w-0 scroll-mt-6 flex-col gap-4">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="text-2xl font-semibold tracking-tight">Programme</h2>
            <span className="text-sm text-muted-foreground">
              {pluralize(track.modules.length, "chapitre")} · {pluralize(track.lessons.length, "étape")} · {formatDuration(track.duration)}
            </span>
          </div>
          <Suspense fallback={<CurriculumAccordion track={track} />}>
            <CurriculumAccordionWithProgress track={track} />
          </Suspense>
        </section>

        <aside className="flex flex-col gap-4">
          <Card size="sm">
            <CardHeader>
              <CardTitle>Environnement du lab</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="divide-y text-sm">
                {[
                  ["Kubernetes", "v1.36 (kubeadm)"],
                  ["Nœuds", "controlplane, node01"],
                  ["Outils", "kubectl, vim, bash"],
                  ["Session", "30 min d'inactivité"],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 py-2">
                    <dt className="text-muted-foreground">{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            </CardContent>
          </Card>
          <Alert>
            <Info />
            <AlertTitle>Prérequis</AlertTitle>
            <AlertDescription>Être à l&apos;aise avec la ligne de commande et savoir lancer un conteneur Docker.</AlertDescription>
          </Alert>
          <Card size="sm">
            <CardHeader>
              <CardTitle>Ensuite</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              {siteConfig.upcomingTracks.slice(1, 3).map((t) => (
                <div key={t.title} className="flex items-center justify-between text-sm">
                  <span>{t.title}</span>
                  <Badge>Bientôt</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
