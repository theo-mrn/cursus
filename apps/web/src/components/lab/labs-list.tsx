"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, CircleDot, Minus, Search } from "lucide-react";
import { cn } from "@/lib/utils";

export interface LabDirectoryEntry {
  id: string;
  title: string;
  href: string;
  total: number;
  passed: number;
  machines: string;
}

export interface LabChapterGroup {
  key: string;
  index: string;
  title: string;
  labs: LabDirectoryEntry[];
}

type StatusFilter = "all" | "todo" | "done";

export function LabsDirectory({ groups }: { groups: LabChapterGroup[] }) {
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [query, setQuery] = useState("");

  const counts = useMemo(() => {
    const all = groups.flatMap((g) => g.labs);
    const done = all.filter((l) => l.passed >= l.total && l.total > 0).length;
    return { all: all.length, todo: all.length - done, done };
  }, [groups]);

  const filteredGroups = useMemo(() => {
    const q = query.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
    return groups
      .map((g) => {
        const chapterMatches = q && g.title.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().includes(q);
        const labs = g.labs.filter((l) => {
          const complete = l.passed >= l.total && l.total > 0;
          if (filter === "todo" && complete) return false;
          if (filter === "done" && !complete) return false;
          if (!q || chapterMatches) return true;
          return l.title.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().includes(q);
        });
        return { ...g, labs };
      })
      .filter((g) => g.labs.length > 0);
  }, [groups, filter, query]);

  return (
    <div className="flex flex-col gap-7">
      {/* Barre de filtres + recherche */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div role="tablist" aria-label="Filtrer les labs" className="inline-flex w-fit items-center gap-1 rounded-full border border-white/10 bg-card p-1">
          {(
            [
              { key: "all", label: "Tous", count: counts.all },
              { key: "todo", label: "À faire", count: counts.todo },
              { key: "done", label: "Réussis", count: counts.done },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={filter === item.key}
              onClick={() => setFilter(item.key)}
              className={cn(
                "rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                filter === item.key ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {item.label}
              <span className={cn("ml-1.5 font-mono tabular-nums", filter === item.key ? "text-background/70" : "text-muted-foreground")}>{item.count}</span>
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" strokeWidth={1.75} />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filtrer un lab ou un chapitre…"
            aria-label="Filtrer les labs"
            className="h-9 w-full rounded-full border border-white/10 bg-card pr-3.5 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:outline-none"
          />
        </div>
      </div>

      {/* Groupes par chapitre */}
      {filteredGroups.length === 0 ? (
        <p className="rounded-2xl border border-white/10 bg-card px-5 py-8 text-center text-sm text-muted-foreground">Aucun lab ne correspond à ce filtre.</p>
      ) : (
        <div className="flex flex-col gap-6">
          {filteredGroups.map((group) => {
            const doneCount = group.labs.filter((l) => l.passed >= l.total && l.total > 0).length;
            return (
              <section key={group.key} aria-label={group.title} className="flex flex-col gap-2.5">
                <div className="flex items-baseline justify-between gap-3 px-1">
                  <h2 className="flex items-baseline gap-2.5 text-sm font-medium text-foreground">
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">{group.index}</span>
                    <span>{group.title}</span>
                  </h2>
                  <span className="font-mono text-xs text-muted-foreground tabular-nums">
                    {doneCount}/{group.labs.length}
                  </span>
                </div>
                <ul className="divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/10 bg-card">
                  {group.labs.map((lab) => {
                    const complete = lab.passed >= lab.total && lab.total > 0;
                    const started = lab.passed > 0 && !complete;
                    return (
                      <li key={lab.id}>
                        <Link
                          href={lab.href}
                          className="group flex items-center gap-3.5 px-4 py-3.5 text-sm transition-colors hover:bg-white/[0.03] focus-visible:bg-white/[0.04] focus-visible:outline-none"
                        >
                          {complete ? (
                            <Check aria-label="Réussi" className="size-4 shrink-0 text-success" strokeWidth={2.25} />
                          ) : started ? (
                            <CircleDot aria-label="En cours" className="size-4 shrink-0 text-primary" />
                          ) : (
                            <Minus aria-hidden className="size-4 shrink-0 text-muted-foreground/30" />
                          )}
                          <span className="min-w-0 flex-1 font-medium text-foreground">{lab.title}</span>
                          <span className="hidden font-mono text-xs whitespace-nowrap text-muted-foreground tabular-nums sm:inline">
                            {lab.total} question{lab.total > 1 ? "s" : ""}
                          </span>
                          <span
                            className={cn(
                              "w-14 shrink-0 text-right font-mono text-xs tabular-nums",
                              complete ? "font-medium text-success" : started ? "font-medium text-amber-text" : "text-muted-foreground/50",
                            )}
                          >
                            {complete ? "Réussi" : started ? `${lab.passed}/${lab.total}` : ""}
                          </span>
                          <ArrowRight className="size-3.5 shrink-0 text-muted-foreground/40 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
