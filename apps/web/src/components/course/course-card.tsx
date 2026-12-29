import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { TrackMeta } from "@/lib/content/types";
import { formatDuration } from "@/lib/format";
import { cn } from "@/lib/utils";

function levelTextClass(level: string) {
  if (level.startsWith("Débutant")) return "text-success";
  if (level.startsWith("Intermédiaire")) return "text-cyan";
  if (level.startsWith("Avancé")) return "text-amber-text";
  return "text-muted-foreground";
}

export function CourseCard({ track, done, featured }: { track: TrackMeta; done?: number; featured?: boolean }) {
  const pct = done !== undefined && track.lessons.length ? Math.max(0, Math.min(100, Math.round((done / track.lessons.length) * 100))) : undefined;
  const labs = track.lessons.filter((l) => l.lab || l.type === "lab").length;

  return (
    <Link
      href={track.href}
      className="surface-bevel group relative flex flex-col justify-between gap-5 overflow-hidden rounded-2xl border border-white/10 bg-card p-5 transition-[transform,border-color] duration-150 hover:-translate-y-0.5 hover:border-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:p-6"
    >
      {featured && (
        <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/70 to-transparent" />
      )}
      <div className={cn("relative z-10 flex flex-1 flex-col gap-4", featured && "md:flex-row md:items-center md:justify-between md:gap-8")}>
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center rounded-md border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
              {track.category}
            </span>
          </div>

          <div className="flex flex-col gap-1">
            <h3 className={cn("font-semibold tracking-tight text-foreground", featured ? "text-xl sm:text-2xl" : "text-lg")}>{track.title}</h3>
            <p className="max-w-xl text-sm text-muted-foreground">{track.tagline}</p>
          </div>

          <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
            <span className={cn("font-medium", levelTextClass(track.level))}>{track.level}</span>
            <span className="font-mono whitespace-nowrap tabular-nums">
              {track.modules.length} chapitre{track.modules.length > 1 ? "s" : ""} · {labs} labs · {formatDuration(track.duration)}
            </span>
          </div>
        </div>

        <div className={cn("flex shrink-0 flex-col gap-2.5", featured ? "md:w-56 md:items-end" : "w-full")}>
          {pct !== undefined && (
            <div className="flex w-full items-center justify-between gap-3 font-mono text-xs tabular-nums">
              <span className="text-muted-foreground">
                {done}/{track.lessons.length} étapes
              </span>
              <span className="font-semibold text-foreground">{pct} %</span>
            </div>
          )}
          {pct !== undefined && (
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]" aria-hidden>
              <div className={cn("h-full rounded-full transition-[width]", pct >= 100 ? "bg-success" : "bg-primary")} style={{ width: `${pct > 0 ? Math.max(pct, 3) : 0}%` }} />
            </div>
          )}
          <span className="inline-flex items-center gap-1.5 pt-0.5 text-sm font-medium text-muted-foreground transition-colors group-hover:text-foreground">
            {done ? "Continuer" : "Ouvrir"}
            <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        </div>
      </div>
    </Link>
  );
}

/** Ligne compacte pour un parcours en préparation. */
export function UpcomingCourseCard({ title, tagline, category, command }: { title: string; tagline: string; category: string; command: string }) {
  return (
    <div className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2.5">
          <h3 className="text-sm font-medium text-foreground">{title}</h3>
          <span className="text-xs text-muted-foreground">{category}</span>
        </div>
        <p className="mt-0.5 text-xs text-muted-foreground">{tagline}</p>
      </div>
      <div className="flex shrink-0 items-center gap-4">
        <code className="hidden truncate font-mono text-xs text-muted-foreground/70 md:inline">{command}</code>
        <span className="text-xs text-muted-foreground">Bientôt</span>
      </div>
    </div>
  );
}
