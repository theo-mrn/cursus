import Link from "next/link";
import { CheckCircle2, Circle } from "lucide-react";
import type { TrackMeta } from "@/lib/content/types";
import { formatDuration } from "@/lib/format";
import { cn } from "@/lib/utils";
import { LessonTypeIcon } from "./lesson-type-icon";

/**
 * Sommaire d'un parcours (modules + leçons). Composant serveur pur : il sert à la
 * fois de version statique (fallback Suspense, sans progression) et de version
 * enrichie avec la progression.
 */
export function CourseOutline({
  track,
  completed,
  currentId,
  variant = "sidebar",
}: {
  track: TrackMeta;
  completed?: string[];
  currentId?: string;
  variant?: "sidebar" | "full";
}) {
  const done = new Set(completed ?? []);
  const full = variant === "full";

  return (
    <div className={cn(full ? "space-y-4" : "space-y-6")}>
      {track.modules.map((module, mi) => {
        const moduleDone = module.lessons.filter((l) => done.has(l.id)).length;
        return (
          <section key={module.slug} className={cn(full && "overflow-hidden rounded-xl border bg-card")}>
            <header className={cn("flex items-baseline gap-3", full ? "border-b bg-muted/30 px-5 py-4" : "mb-2 px-2")}>
              <span className={cn("font-mono text-muted-foreground", full ? "text-sm" : "text-[11px]")}>
                {String(mi + 1).padStart(2, "0")}
              </span>
              <div className="min-w-0 flex-1">
                <h3 className={cn("font-semibold", full ? "text-base" : "text-[13px]")}>{module.title}</h3>
                {full && module.description && <p className="mt-0.5 text-sm text-muted-foreground">{module.description}</p>}
              </div>
              {completed && (
                <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                  {moduleDone}/{module.lessons.length}
                </span>
              )}
            </header>
            <ul className={cn(full ? "divide-y" : "space-y-0.5")}>
              {module.lessons.map((lesson) => {
                const isDone = done.has(lesson.id);
                const isCurrent = lesson.id === currentId;
                return (
                  <li key={lesson.id}>
                    <Link
                      href={lesson.href}
                      aria-current={isCurrent ? "page" : undefined}
                      className={cn(
                        "group flex items-center gap-3 transition-colors",
                        full
                          ? "px-5 py-3 hover:bg-muted/40"
                          : "rounded-lg px-2 py-1.5 text-[13.5px] text-muted-foreground hover:bg-sidebar-accent hover:text-foreground",
                        isCurrent && !full && "bg-sidebar-accent font-medium text-sidebar-accent-foreground",
                      )}
                    >
                      {isDone ? (
                        <CheckCircle2 className="size-4 shrink-0 text-success" aria-label="Terminé" />
                      ) : completed ? (
                        <Circle className="size-4 shrink-0 text-muted-foreground/40" aria-label="À faire" />
                      ) : (
                        <LessonTypeIcon type={lesson.type} className="shrink-0 text-muted-foreground/70" />
                      )}
                      <span className={cn("min-w-0 flex-1", full ? "font-medium" : "truncate")}>{lesson.title}</span>
                      {full && (
                        <span className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
                          <LessonTypeIcon type={lesson.type} className="size-3.5" />
                          {formatDuration(lesson.duration)}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
