"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Circle, CircleDot } from "lucide-react";
import { cn } from "@/lib/utils";
import type { LessonType } from "@/lib/content/types";

export interface WorkspaceStepItem {
  id: string;
  title: string;
  href: string;
  type: LessonType;
  durationLabel: string;
  done: boolean;
  current: boolean;
}

export interface WorkspaceCourseItem {
  slug: string;
  title: string;
  tagline: string;
  category: string;
  level: string;
  command: string;
  href: string;
  modulesCount: number;
  labsCount: number;
  durationLabel: string;
  done: number;
  total: number;
}

export interface WorkspaceLabItem {
  id: string;
  title: string;
  chapterLabel: string;
  href: string;
  passed: number;
  total: number;
  machines: string;
}

export interface WorkspaceUpcomingItem {
  title: string;
  tagline: string;
  category: string;
  command: string;
}

const TYPE_TAG: Record<LessonType, string | null> = { lecon: null, video: "vidéo", quiz: "quiz", lab: "lab" };

function levelTextClass(level: string) {
  if (level.startsWith("Débutant")) return "text-success";
  if (level.startsWith("Intermédiaire")) return "text-cyan";
  if (level.startsWith("Avancé")) return "text-amber-text";
  return "text-muted-foreground";
}

function CourseTile({ item, featured }: { item: WorkspaceCourseItem; featured?: boolean }) {
  const pct = item.total ? Math.round((item.done / item.total) * 100) : 0;
  return (
    <Link
      href={item.href}
      className="surface-bevel group flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-card p-5 transition-[transform,border-color] duration-150 hover:-translate-y-0.5 hover:border-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <div className={cn("flex flex-1 flex-col gap-4", featured && "sm:flex-row sm:items-end sm:justify-between sm:gap-8")}>
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-md border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
              {item.category}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <h3 className={cn("font-semibold tracking-tight text-foreground", featured ? "text-xl" : "text-base")}>{item.title}</h3>
            <p className="text-sm text-muted-foreground">{item.tagline}</p>
          </div>
          <div className="mt-auto flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs text-muted-foreground">
            <span className={cn("font-medium", levelTextClass(item.level))}>{item.level}</span>
            <span className="font-mono whitespace-nowrap tabular-nums">
              {item.modulesCount} chapitre{item.modulesCount > 1 ? "s" : ""} · {item.labsCount} labs · {item.durationLabel}
            </span>
          </div>
        </div>
        <div className={cn("flex shrink-0 flex-col gap-2", featured ? "sm:w-52" : "w-full border-t border-white/[0.06] pt-3.5")}>
          <div className="flex items-center justify-between gap-3 font-mono text-xs tabular-nums">
            <span className="text-muted-foreground">
              {item.done}/{item.total} étapes
            </span>
            <span className="font-semibold text-foreground">{pct} %</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]" aria-hidden>
            <div className={cn("h-full rounded-full transition-[width]", pct >= 100 ? "bg-success" : "bg-primary")} style={{ width: `${pct > 0 ? Math.max(pct, 3) : 0}%` }} />
          </div>
        </div>
      </div>
    </Link>
  );
}

function LabTile({ lab }: { lab: WorkspaceLabItem }) {
  const pct = lab.total ? Math.round((lab.passed / lab.total) * 100) : 0;
  const complete = lab.passed >= lab.total && lab.total > 0;
  return (
    <Link
      href={lab.href}
      className="surface-bevel group flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-card p-5 transition-[transform,border-color] duration-150 hover:-translate-y-0.5 hover:border-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate rounded-md border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
            {lab.chapterLabel}
          </span>
          {complete && <Check aria-label="Réussi" className="size-4 shrink-0 text-success" strokeWidth={2.25} />}
        </div>
        <div className="flex flex-col gap-1">
          <h3 className="text-base leading-snug font-semibold tracking-tight text-foreground">{lab.title}</h3>
          <p className="text-sm text-muted-foreground">
            {complete ? "Toutes les questions sont validées." : lab.passed > 0 ? `${lab.passed} question${lab.passed > 1 ? "s" : ""} validée${lab.passed > 1 ? "s" : ""} sur ${lab.total}.` : `${lab.total} questions à vérifier sur le cluster.`}
          </p>
        </div>
      </div>
      <div className="flex flex-col gap-2 border-t border-white/[0.06] pt-3.5">
        <div className="flex items-center justify-between gap-3 font-mono text-xs tabular-nums">
          <span className="text-muted-foreground">
            {lab.total} questions · {lab.machines}
          </span>
          <span className={cn(complete ? "font-medium text-success" : lab.passed > 0 ? "font-medium text-amber-text" : "text-muted-foreground")}>
            {complete ? "Réussi" : `${pct} %`}
          </span>
        </div>
        {lab.total > 0 && lab.total <= 10 ? (
          <div className="flex gap-1.5" aria-hidden>
            {Array.from({ length: lab.total }, (_, i) => (
              <span
                key={i}
                className={cn(
                  "h-1.5 flex-1 rounded-full transition-colors",
                  i < lab.passed ? (complete ? "bg-success" : "bg-primary") : "bg-white/[0.08]",
                )}
              />
            ))}
          </div>
        ) : (
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]" aria-hidden>
            <div className={cn("h-full rounded-full transition-[width]", complete ? "bg-success" : "bg-primary")} style={{ width: `${pct > 0 ? Math.max(pct, 4) : 0}%` }} />
          </div>
        )}
      </div>
    </Link>
  );
}

type TabKey = "learning" | "labs" | "tracks";
type LabFilter = "todo" | "in_progress" | "done";

export function WorkspaceTabs({
  chapterHeader,
  chapterSteps,
  courses,
  labs,
  upcomingTracks,
  sidebar,
}: {
  chapterHeader?: { title: string; done: number; total: number; trackHref: string };
  chapterSteps: WorkspaceStepItem[];
  courses: WorkspaceCourseItem[];
  labs: WorkspaceLabItem[];
  upcomingTracks: readonly WorkspaceUpcomingItem[];
  sidebar: React.ReactNode;
}) {
  const [tab, setTab] = useState<TabKey>("learning");
  const [labFilter, setLabFilter] = useState<LabFilter>(() => (labs.some((l) => l.passed > 0 && l.passed < l.total) ? "in_progress" : "todo"));

  const inProgressLabs = labs.filter((l) => l.passed > 0 && l.passed < l.total);
  const todoLabs = labs.filter((l) => l.passed < l.total);
  const doneLabs = labs.filter((l) => l.passed >= l.total && l.total > 0);
  const spotlightLab = inProgressLabs[0] ?? todoLabs[0];

  const visibleLabs = labFilter === "done" ? doneLabs : labFilter === "in_progress" ? inProgressLabs : todoLabs;

  const tabs: { key: TabKey; label: string; count?: number }[] = [
    { key: "learning", label: "Mon apprentissage" },
    { key: "labs", label: "Labs", count: todoLabs.length },
    { key: "tracks", label: "Parcours", count: courses.length },
  ];

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Barre d'onglets horizontale */}
      <div className="mb-8 border-b border-white/8">
        <div role="tablist" aria-label="Vue de l'espace" className="flex gap-6 overflow-x-auto sm:justify-center sm:gap-10">
          {tabs.map((t) => {
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t.key)}
                className={cn(
                  "-mb-px inline-flex items-center gap-2 border-b-2 pb-3.5 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  active ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                <span>{t.label}</span>
                {t.count !== undefined && <span className="font-mono text-xs text-muted-foreground tabular-nums">{t.count}</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* Corps 2 colonnes */}
      <div className="grid items-start gap-8 lg:grid-cols-[1fr_300px]">
        <div className="flex min-w-0 flex-col gap-8">
          {tab === "learning" && (
            <>
              {/* En cours : Parcours + lab actif / suivant */}
              <section aria-label="En cours" className="flex flex-col gap-4">
                <div className="flex items-center justify-between gap-4">
                  <h2 className="text-sm font-medium text-foreground">En cours</h2>
                  <Link href="/parcours" className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground">
                    Tout le catalogue
                    <ArrowRight className="size-3.5" />
                  </Link>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  {courses.map((c) => (
                    <CourseTile key={c.slug} item={c} />
                  ))}
                  {spotlightLab && <LabTile lab={spotlightLab} />}
                </div>
              </section>

              {/* File du chapitre en cours */}
              {chapterHeader && chapterSteps.length > 0 && (
                <section aria-label="Chapitre en cours" className="flex flex-col gap-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-3">
                    <h2 className="text-sm font-medium text-foreground">
                      {chapterHeader.title}{" "}
                      <span className="ml-1.5 font-mono text-xs font-normal text-muted-foreground tabular-nums">
                        {chapterHeader.done}/{chapterHeader.total}
                      </span>
                    </h2>
                    <Link
                      href={`${chapterHeader.trackHref}#programme`}
                      className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                    >
                      Programme complet
                      <ArrowRight className="size-3.5" />
                    </Link>
                  </div>
                  <ol className="divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/10 bg-card">
                    {chapterSteps.map((s) => (
                      <li key={s.id}>
                        <Link
                          href={s.href}
                          aria-current={s.current ? "page" : undefined}
                          className={cn(
                            "flex items-center gap-3.5 px-4 py-3 text-sm transition-colors hover:bg-white/[0.04]",
                            s.current && "border-l-2 border-l-primary bg-amber-soft/50 pl-[14px] font-medium text-foreground",
                            !s.current && s.done && "text-muted-foreground",
                          )}
                        >
                          {s.done ? (
                            <Check aria-label="Terminée" className="size-4 shrink-0 text-success" strokeWidth={2.25} />
                          ) : s.current ? (
                            <CircleDot aria-label="En cours" className="size-4 shrink-0 text-primary" />
                          ) : (
                            <Circle aria-hidden className="size-4 shrink-0 text-muted-foreground/30" />
                          )}
                          <span className="min-w-0 flex-1 truncate">{s.title}</span>
                          {TYPE_TAG[s.type] && <span className="shrink-0 font-mono text-[11px] text-muted-foreground">{TYPE_TAG[s.type]}</span>}
                          <span className="w-14 shrink-0 text-right font-mono text-xs text-muted-foreground tabular-nums">{s.durationLabel}</span>
                        </Link>
                      </li>
                    ))}
                  </ol>
                </section>
              )}
            </>
          )}

          {tab === "labs" && (
            <section aria-label="Labs" className="flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-card p-1">
                  {(
                    [
                      { key: "in_progress", label: "Entamés", count: inProgressLabs.length },
                      { key: "todo", label: "À faire", count: todoLabs.length },
                      { key: "done", label: "Réussis", count: doneLabs.length },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.key}
                      type="button"
                      onClick={() => setLabFilter(f.key)}
                      className={cn(
                        "rounded-full px-3 py-1 text-xs font-medium transition-colors",
                        labFilter === f.key ? "bg-white/[0.1] text-foreground" : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {f.label} <span className="ml-1 font-mono text-muted-foreground tabular-nums">{f.count}</span>
                    </button>
                  ))}
                </div>
                <Link href="/labs" className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground">
                  Voir les {labs.length} labs
                  <ArrowRight className="size-3.5" />
                </Link>
              </div>
              {visibleLabs.length === 0 ? (
                <p className="rounded-2xl border border-white/10 bg-card px-5 py-8 text-center text-sm text-muted-foreground">Aucun lab dans cette catégorie.</p>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {visibleLabs.slice(0, 8).map((lab) => (
                    <LabTile key={lab.id} lab={lab} />
                  ))}
                </div>
              )}
            </section>
          )}

          {tab === "tracks" && (
            <section aria-label="Parcours" className="flex flex-col gap-6">
              <div className="flex flex-col gap-4">
                {courses.map((c) => (
                  <CourseTile key={c.slug} item={c} featured={courses.length === 1} />
                ))}
              </div>
              <div className="flex flex-col gap-3">
                <h2 className="text-sm font-medium text-foreground">En préparation</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  {upcomingTracks.map((t) => (
                    <div key={t.title} className="flex flex-col justify-between gap-3 rounded-2xl border border-white/8 bg-card p-5">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm font-semibold text-foreground">{t.title}</h3>
                          <span className="text-[11px] font-medium tracking-wider text-muted-foreground/70 uppercase">Bientôt</span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {t.category} · {t.tagline}
                        </p>
                      </div>
                      <code className="truncate font-mono text-xs text-muted-foreground/75">
                        <span className="text-muted-foreground/40">$</span> {t.command}
                      </code>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}
        </div>

        {/* Colonne latérale droite : Engagement, Activité récente, Playgrounds */}
        <aside className="flex flex-col gap-5">{sidebar}</aside>
      </div>
    </div>
  );
}
