import Link from "next/link";
import { ProgressBar } from "@/components/course/progress";
import { getTracks } from "@/lib/content/loader";
import { getProgress } from "@/lib/progress";

/** Groupe « En cours » de la sidebar : la progression de chaque cours. */
export async function SidebarCourses() {
  const [tracks, progress] = [getTracks(), await getProgress()];
  return (
    <div className="flex flex-col gap-1">
      {tracks.map((t) => {
        const done = t.lessons.filter((l) => progress.completed.has(l.id)).length;
        return (
          <Link key={t.slug} href={t.href} className="rounded-md p-2 transition-colors hover:bg-sidebar-accent">
            <ProgressBar value={t.lessons.length ? (done / t.lessons.length) * 100 : 0} label={t.title} />
          </Link>
        );
      })}
    </div>
  );
}
