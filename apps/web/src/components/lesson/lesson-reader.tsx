"use client";

import { useRef, useState } from "react";
import { ArrowUpRight, Minus, PanelLeft, Plus, X } from "lucide-react";
import { ContainerIcon, TerminalIcon } from "@/components/icons/cursus-icons";
import { LabWorkspace } from "@/components/lab/lab-workspace";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { LabInfo } from "@/lib/content/labs";
import { ENVIRONMENTS } from "@/lib/environments";
import { useNumberPref } from "@/lib/prefs";
import { cn } from "@/lib/utils";
import { AppBar } from "./app-bar";

type PlaygroundItem = Omit<LabInfo, "lesson">;

const PG_DEFAULT = 48;
const PG_MIN = 25;
const PG_MAX = 75;

const nodeLabel = (count: number) => `${count} ${count > 1 ? "nœuds" : "nœud"}`;

/**
 * Lecteur de leçon : programme latéral repliable, barre haute, texte (+ sommaire) et,
 * à la demande, un Playground (celui du cours) ouvert en écran partagé redimensionnable sans quitter la leçon.
 */
export function LessonReader({
  title,
  sidebar,
  outline,
  article,
  toc,
  playgrounds,
}: {
  title: string;
  sidebar: React.ReactNode;
  outline: React.ReactNode;
  article: React.ReactNode;
  toc: React.ReactNode;
  playgrounds: PlaygroundItem[];
}) {
  const [sidebarPref, setSidebarPref] = useNumberPref("lesson-sidebar", 1, 0, 1);
  const sidebarOpen = sidebarPref === 1;

  const [pgWidth, setPgWidth] = useNumberPref("lesson-playground-split", PG_DEFAULT, PG_MIN, PG_MAX);
  const [dragWidth, setDragWidth] = useState<number | null>(null);
  const splitRef = useRef<HTMLDivElement>(null);

  const [activeId, setActiveId] = useState<string | null>(null);
  const active = playgrounds.find((p) => p.id === activeId) ?? null;

  const sidebarToggle = (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setSidebarPref(sidebarOpen ? 0 : 1)}
            aria-label={sidebarOpen ? "Masquer le programme" : "Afficher le programme"}
            aria-expanded={sidebarOpen}
            className="hidden shrink-0 text-muted-foreground hover:text-foreground lg:inline-flex"
          >
            <PanelLeft className="size-4" />
          </Button>
        }
      />
      <TooltipContent>{sidebarOpen ? "Masquer le programme" : "Afficher le programme"}</TooltipContent>
    </Tooltip>
  );

  const playgroundButton =
    playgrounds.length > 0 ? (
      <Button
        variant="outline"
        size="sm"
        onClick={() => setActiveId((id) => (id ? null : playgrounds[0].id))}
        aria-pressed={!!active}
        aria-label="Playground"
        className={cn(
          "gap-2",
          active && "border-primary/40 bg-amber-soft text-amber-text hover:bg-amber-soft hover:text-amber-text",
        )}
      >
        <TerminalIcon className="size-3.5" />
        <span className="hidden sm:inline">Playground</span>
      </Button>
    ) : null;

  const activeIndex = active ? playgrounds.findIndex((p) => p.id === active.id) : -1;
  const stepNodes = (delta: -1 | 1) => {
    const target = playgrounds[activeIndex + delta];
    if (target) setActiveId(target.id);
  };

  const nodeSwitcher =
    active && playgrounds.length > 1 ? (
      <Popover>
        <PopoverTrigger
          render={
            <Button
              variant="outline"
              size="sm"
              aria-label={`Nœuds du cluster : ${active.nodes.length}`}
              title={`Cluster : ${nodeLabel(active.nodes.length)} (${active.nodes.join(", ")})`}
              className="h-7 shrink-0 gap-1.5 px-2 text-xs tabular-nums"
            >
              <ContainerIcon className="size-3.5 text-muted-foreground" />
              <span className="font-mono font-medium">{active.nodes.length}</span>
            </Button>
          }
        />
        <PopoverContent align="start" className="w-56">
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-foreground">Nœuds</span>
              <div
                role="group"
                aria-label="Nombre de nœuds du cluster"
                className="inline-flex h-7 items-center rounded-md border border-input bg-input/30 text-xs"
              >
                <button
                  type="button"
                  onClick={() => stepNodes(-1)}
                  disabled={activeIndex <= 0}
                  aria-label="Retirer un nœud"
                  className="grid h-full w-7 place-items-center rounded-l-[5px] text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground disabled:pointer-events-none disabled:opacity-35"
                >
                  <Minus className="size-3" />
                </button>
                <span className="grid h-full min-w-7 place-items-center border-x border-white/[0.08] px-1.5 font-mono font-medium text-foreground tabular-nums select-none">
                  {active.nodes.length}
                </span>
                <button
                  type="button"
                  onClick={() => stepNodes(1)}
                  disabled={activeIndex >= playgrounds.length - 1}
                  aria-label="Ajouter un nœud"
                  className="grid h-full w-7 place-items-center rounded-r-[5px] text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground disabled:pointer-events-none disabled:opacity-35"
                >
                  <Plus className="size-3" />
                </button>
              </div>
            </div>
            <p className="truncate font-mono text-[11px] text-muted-foreground">{active.nodes.join(" · ")}</p>
          </div>
        </PopoverContent>
      </Popover>
    ) : null;

  const paneActions = active ? (
    <div className="flex shrink-0 items-center gap-0.5">
      <Tooltip>
        <TooltipTrigger
          render={
            <a
              href={active.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Ouvrir le playground dans un nouvel onglet"
              className="grid size-7 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <ArrowUpRight className="size-3.5" />
            </a>
          }
        />
        <TooltipContent>Ouvrir dans un nouvel onglet</TooltipContent>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger
          render={
            <Button variant="ghost" size="icon-sm" aria-label="Fermer le playground" onClick={() => setActiveId(null)}>
              <X className="size-3.5" />
            </Button>
          }
        />
        <TooltipContent>Fermer</TooltipContent>
      </Tooltip>
    </div>
  ) : null;

  return (
    <div className="flex min-h-0 min-w-0 flex-1 overflow-hidden">
      {sidebarOpen && (
        <aside className="hidden w-76 shrink-0 flex-col border-r border-white/[0.08] bg-sidebar lg:flex">
          {sidebar}
        </aside>
      )}

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <AppBar
          title={title}
          outlineMobileOnly
          hideBrandOnDesktop
          outline={outline}
          leading={sidebarToggle}
          actions={playgroundButton}
        />

        <div
          ref={splitRef}
          style={{ "--pg-w": `${dragWidth ?? pgWidth}%` } as React.CSSProperties}
          className={cn(
            "flex min-h-0 flex-1 overflow-hidden",
            dragWidth !== null && "cursor-col-resize select-none [&_iframe]:pointer-events-none",
          )}
        >
          <div className="min-h-0 min-w-0 flex-1 overflow-y-auto">
            <div
              className={cn(
                "mx-auto flex w-full items-start gap-10 px-4 pt-10 pb-20 md:px-8",
                active ? "max-w-[780px]" : "max-w-[1080px] md:px-10",
              )}
            >
              {article}
              {!active && toc}
            </div>
          </div>

          {active && (
            <>
              <div
                role="separator"
                aria-orientation="vertical"
                aria-label="Largeur du playground"
                aria-valuenow={Math.round(dragWidth ?? pgWidth)}
                aria-valuemin={PG_MIN}
                aria-valuemax={PG_MAX}
                tabIndex={0}
                title="Glisser pour redimensionner · double-clic : réinitialiser"
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setDragWidth(pgWidth);
                }}
                onPointerMove={(e) => {
                  if (dragWidth === null || !splitRef.current) return;
                  const rect = splitRef.current.getBoundingClientRect();
                  setDragWidth(Math.min(PG_MAX, Math.max(PG_MIN, ((rect.right - e.clientX) / rect.width) * 100)));
                }}
                onPointerUp={() => {
                  if (dragWidth !== null) setPgWidth(dragWidth);
                  setDragWidth(null);
                }}
                onDoubleClick={() => setPgWidth(PG_DEFAULT)}
                onKeyDown={(e) => {
                  if (e.key === "ArrowLeft") setPgWidth(pgWidth + 2);
                  if (e.key === "ArrowRight") setPgWidth(pgWidth - 2);
                }}
                className="group relative z-10 -mx-1 hidden w-2 shrink-0 cursor-col-resize rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none lg:block"
              >
                <span
                  className={cn(
                    "absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 transition-colors group-hover:bg-primary group-focus-visible:bg-primary",
                    dragWidth !== null && "bg-primary",
                  )}
                />
              </div>

              <section
                aria-label={`Playground ${ENVIRONMENTS[active.environment].label}`}
                className="fixed inset-0 z-30 flex min-h-0 flex-col bg-term lg:static lg:w-(--pg-w) lg:min-w-[300px] lg:shrink-0 lg:border-l lg:border-white/[0.08]"
              >
                <LabWorkspace
                  key={active.id}
                  lab={active}
                  initialPassed={[]}
                  embedded
                  headerStart={nodeSwitcher}
                  headerEnd={paneActions}
                />
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
