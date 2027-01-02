import { Suspense } from "react";
import { Syllabus } from "@/components/course/curriculum";
import { ReaderSidebar } from "@/components/lesson/reader-sidebar";
import { SyllabusWithProgress, TrackProgressBarLink, TrackProgressHeader } from "@/components/lesson/track-progress";
import { SidebarSkeleton } from "@/components/loading/skeletons";
import { getTrack } from "@/lib/content/loader";

type Params = Promise<{ track: string }>;

/**
 * Cadre commun aux étapes d'un cours. Le programme et la progression vivent ici, pas dans la page :
 * ils restent affichés (défilement, chapitres dépliés) quand on passe d'une étape à l'autre.
 */
export default function ReaderLayout({ params, children }: { params: Params; children: React.ReactNode }) {
  return (
    <div className="flex h-dvh overflow-hidden">
      <Suspense fallback={<SidebarSkeleton />}>
        <TrackSidebar params={params} />
      </Suspense>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

async function TrackSidebar({ params }: { params: Params }) {
  const track = getTrack((await params).track);
  if (!track) return null;
  return (
    <ReaderSidebar labHrefs={track.lessons.filter((l) => l.type === "lab").map((l) => l.href)}>
      <div className="shrink-0 border-b border-white/[0.07] px-4 pt-4 pb-3.5">
        <Suspense fallback={<TrackProgressBarLink track={track} />}>
          <TrackProgressHeader track={track} />
        </Suspense>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-2.5 py-3">
        <Suspense fallback={<Syllabus track={track} />}>
          <SyllabusWithProgress track={track} />
        </Suspense>
      </div>
    </ReaderSidebar>
  );
}
