import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { LessonMeta } from "@/lib/content/types";
import { cn } from "@/lib/utils";

function PagerLink({ lesson, direction }: { lesson: LessonMeta; direction: "prev" | "next" }) {
  const next = direction === "next";
  return (
    <Link
      href={lesson.href}
      prefetch
      className={cn(
        "group flex flex-1 items-center gap-3 rounded-xl border bg-card px-4 py-3.5 transition-colors hover:border-primary/50 hover:bg-accent/40",
        next && "flex-row-reverse text-right",
      )}
    >
      {next ? (
        <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
      ) : (
        <ArrowLeft className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:-translate-x-0.5" />
      )}
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{next ? "Leçon suivante" : "Leçon précédente"}</p>
        <p className="truncate font-medium">{lesson.title}</p>
      </div>
    </Link>
  );
}

export function LessonPager({ prev, next }: { prev?: LessonMeta; next?: LessonMeta }) {
  return (
    <nav className="flex flex-col gap-3 sm:flex-row" aria-label="Navigation entre les leçons">
      {prev ? <PagerLink lesson={prev} direction="prev" /> : <div className="hidden flex-1 sm:block" />}
      {next ? <PagerLink lesson={next} direction="next" /> : <div className="hidden flex-1 sm:block" />}
    </nav>
  );
}
