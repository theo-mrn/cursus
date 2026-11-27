import { Suspense } from "react";
import type { Metadata } from "next";
import { CourseCard, UpcomingCourseCard } from "@/components/course/course-card";
import { Page, PageHeading, SectionTitle } from "@/components/shell/page";
import { getTracks } from "@/lib/content/loader";
import { getProgress } from "@/lib/progress";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = { title: "Catalogue" };

async function Courses() {
  const progress = await getProgress();
  return (
    <>
      {getTracks().map((t) => (
        <CourseCard key={t.slug} track={t} done={t.lessons.filter((l) => progress.completed.has(l.id)).length} />
      ))}
    </>
  );
}

export default function CataloguePage() {
  return (
    <Page>
      <PageHeading path="~/catalogue" title="Catalogue" description="Des cours en chapitres, avec des labs sur un vrai cluster et des vérifications automatiques." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Suspense
          fallback={getTracks().map((t) => (
            <CourseCard key={t.slug} track={t} />
          ))}
        >
          <Courses />
        </Suspense>
      </div>
      <SectionTitle title="Bientôt" className="mt-4" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {siteConfig.upcomingTracks.map((t) => (
          <UpcomingCourseCard key={t.title} {...t} />
        ))}
      </div>
    </Page>
  );
}
