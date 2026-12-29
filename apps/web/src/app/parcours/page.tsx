import { Suspense } from "react";
import type { Metadata } from "next";
import { CourseCard, UpcomingCourseCard } from "@/components/course/course-card";
import { Page, PageHeading, SectionTitle } from "@/components/shell/page";
import { getTracks } from "@/lib/content/loader";
import { getProgress } from "@/lib/progress";
import { siteConfig } from "@/lib/site";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Parcours" };

async function Courses() {
  const progress = await getProgress();
  const tracks = getTracks();
  return (
    <>
      {tracks.map((t) => (
        <CourseCard key={t.slug} track={t} featured={tracks.length === 1} done={t.lessons.filter((l) => progress.completed.has(l.id)).length} />
      ))}
    </>
  );
}

export default function CataloguePage() {
  const tracks = getTracks();
  return (
    <Page>
      <PageHeading title="Parcours" description="Cours structurés en chapitres, avec des labs sur un vrai cluster Kubernetes." />
      <div className={cn("grid gap-5", tracks.length >= 2 && "md:grid-cols-2")}>
        <Suspense
          fallback={tracks.map((t) => (
            <CourseCard key={t.slug} track={t} featured={tracks.length === 1} />
          ))}
        >
          <Courses />
        </Suspense>
      </div>
      <section aria-label="En préparation" className="flex flex-col gap-3 pt-2">
        <SectionTitle title="En préparation" />
        <div className="divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/10 bg-card">
          {siteConfig.upcomingTracks.map((t) => (
            <UpcomingCourseCard key={t.title} {...t} />
          ))}
        </div>
      </section>
    </Page>
  );
}
