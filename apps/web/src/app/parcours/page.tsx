import type { Metadata } from "next";
import { TrackCard, UpcomingTrackCard } from "@/components/dashboard/track-card";
import { getTracks } from "@/lib/content/loader";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = { title: "Parcours" };

export default function TracksPage() {
  const tracks = getTracks();
  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-8 lg:py-14">
      <header className="mb-10 space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Parcours</h1>
        <p className="text-muted-foreground">
          Des parcours progressifs : cours, vidéos, QCM et labs pratiques sur de vrais clusters.
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        {tracks.map((track) => (
          <TrackCard key={track.slug} track={track} />
        ))}
      </div>

      <h2 className="mt-14 mb-4 text-lg font-semibold">Prochainement</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {siteConfig.upcomingTracks.map((t) => (
          <UpcomingTrackCard key={t.title} {...t} />
        ))}
      </div>
    </main>
  );
}
