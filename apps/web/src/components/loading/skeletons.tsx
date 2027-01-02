import { Loader2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/** Écrans d'attente : ils reprennent la forme de la page, pour que rien ne saute à son arrivée. */
function Loading({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div role="status" className={className}>
      <span className="sr-only">Chargement…</span>
      {children}
    </div>
  );
}

function Lines({ widths }: { widths: string[] }) {
  return (
    <div className="flex flex-col gap-3">
      {widths.map((w, i) => (
        <Skeleton key={i} className={cn("h-4", w)} />
      ))}
    </div>
  );
}

/** Programme d'un cours, à gauche du lecteur. */
export function SidebarSkeleton() {
  return (
    <Loading className="hidden w-76 shrink-0 flex-col gap-6 border-r border-white/[0.08] bg-sidebar p-4 lg:flex">
      <Skeleton className="h-5 w-32" />
      <Skeleton className="h-1.5 w-full rounded-full" />
      <div className="flex flex-col gap-5 pt-4">
        {Array.from({ length: 10 }, (_, i) => (
          <Skeleton key={i} className={cn("h-4", i % 3 ? "w-48" : "w-56")} />
        ))}
      </div>
    </Loading>
  );
}

/** Leçon, vidéo ou quiz : le texte seul, le programme restant affiché à gauche. */
export function LessonSkeleton() {
  return (
    <Loading className="flex h-dvh overflow-hidden">
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-14 shrink-0 items-center gap-3 border-b px-5">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="ml-auto h-7 w-24" />
        </div>
        <div className="mx-auto flex w-full max-w-[740px] flex-col gap-8 px-4 pt-10">
          <div className="flex flex-col gap-4 border-b border-white/[0.08] pb-7">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-9 w-3/4" />
            <Skeleton className="h-4 w-full" />
          </div>
          <Lines widths={["w-full", "w-11/12", "w-full", "w-2/3"]} />
          <Skeleton className="h-40 w-full rounded-xl" />
          <Lines widths={["w-full", "w-10/12", "w-1/2"]} />
        </div>
      </div>
    </Loading>
  );
}

/** Lab ou playground : consignes à gauche (sauf playground), terminal à droite. */
export function LabSkeleton({ playground }: { playground?: boolean }) {
  return (
    <Loading className="flex h-dvh flex-col">
      <div className="flex h-14 shrink-0 items-center gap-3 border-b px-5">
        <Skeleton className="h-4 w-52" />
        <Skeleton className="ml-auto h-7 w-24" />
      </div>
      <div className="flex min-h-0 flex-1">
        {!playground && (
          <div className="hidden w-[25%] min-w-72 shrink-0 flex-col gap-6 border-r p-5 md:flex">
            <Lines widths={["w-full", "w-2/3"]} />
            <Skeleton className="h-64 w-full rounded-lg" />
            <Lines widths={["w-full", "w-11/12", "w-1/2"]} />
          </div>
        )}
        <div className="relative min-w-0 flex-1 bg-term">
          <PanelLoader label="Ouverture de l'environnement…" />
        </div>
      </div>
    </Loading>
  );
}

/** Page d'un cours : présentation, carte de reprise, chapitres. */
export function CourseSkeleton() {
  return (
    <Loading className="mx-auto grid w-full max-w-7xl gap-x-8 gap-y-16 px-4 pt-6 sm:px-6 lg:grid-cols-[1fr_320px] lg:px-8">
      <div className="flex flex-col gap-5">
        <Skeleton className="h-4 w-56" />
        <Skeleton className="h-10 w-72" />
        <Lines widths={["w-full max-w-2xl", "w-2/3 max-w-xl"]} />
      </div>
      <Skeleton className="h-36 rounded-2xl" />
      <div className="flex flex-col gap-3">
        <Skeleton className="mb-1 h-5 w-28" />
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-16 rounded-2xl" />
        ))}
      </div>
    </Loading>
  );
}

/** Liste de lignes dans une carte (labs, étapes, activité). */
export function ListSkeleton({ rows = 6, className }: { rows?: number; className?: string }) {
  return (
    <Loading className={cn("divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/10 bg-card", className)}>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4 px-5 py-4">
          <Skeleton className="size-8 shrink-0 rounded-lg bg-white/[0.07]" />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <Skeleton className={cn("h-4 bg-white/[0.07]", i % 2 ? "w-1/2" : "w-2/3")} />
            <Skeleton className="h-3 w-1/3 bg-white/[0.07]" />
          </div>
          <Skeleton className="h-4 w-12 shrink-0 bg-white/[0.07]" />
        </div>
      ))}
    </Loading>
  );
}

/** Attente dans un panneau déjà en place (terminal, éditeur, navigateur). */
export function PanelLoader({ label }: { label: string }) {
  return (
    <div role="status" className="absolute inset-0 flex items-center justify-center gap-2.5 bg-term text-sm text-muted-foreground">
      <Loader2 className="size-4 animate-spin text-primary" aria-hidden />
      {label}
    </div>
  );
}
