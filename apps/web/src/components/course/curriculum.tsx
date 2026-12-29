import Link from "next/link";
import { Check, Circle, CircleDot } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { ChapterProgressCircle } from "@/components/visuals/cluster-art";
import { LESSON_KIND } from "@/components/icons/cursus-icons";
import type { LessonType, ModuleMeta, TrackMeta } from "@/lib/content/types";
import { cleanLabTitle, formatDuration, pluralize } from "@/lib/format";
import { cn } from "@/lib/utils";
import { SyllabusFiltered, type SyllabusModule } from "./syllabus-client";

const currentModuleOf = (track: TrackMeta, currentId?: string) => track.modules.find((m) => m.lessons.some((l) => l.id === currentId))?.slug;

function StepStatus({ current, done }: { current: boolean; done: boolean }) {
  if (done) return <Check aria-label="Terminée" className="size-3.5 shrink-0 text-success" strokeWidth={2.25} />;
  if (current) return <CircleDot aria-label="En cours" className="size-3.5 shrink-0 text-primary" />;
  return <Circle aria-hidden className="size-3.5 shrink-0 text-muted-foreground/30" />;
}

/** Tag discret en mono uniquement pour les types non standards (lab, quiz, vidéo). */
export function StepTypeTag({ type }: { type: LessonType }) {
  if (type === "lecon") return null;
  return (
    <span
      className={cn(
        "mt-0.5 shrink-0 self-start font-mono text-[11px]",
        type === "lab" ? "text-foreground/75" : "text-muted-foreground",
      )}
    >
      {LESSON_KIND[type]}
    </span>
  );
}

function ChapterHeader({ module, done }: { module: ModuleMeta; done: number }) {
  return (
    <span className="flex min-w-0 flex-1 items-center gap-3 overflow-hidden">
      <ChapterProgressCircle done={done} total={module.lessons.length} />
      <span className="min-w-0 flex-1 overflow-hidden">
        <span className="block truncate leading-snug font-medium text-foreground">{module.title}</span>
        <span className="mt-0.5 block font-mono text-[11px] font-normal text-muted-foreground tabular-nums">
          {done}/{module.lessons.length} étapes
        </span>
      </span>
    </span>
  );
}

/**
 * Programme dans le lecteur : un accordéon par chapitre, le chapitre en cours déplié,
 * avec un filtre rapide « Tous | Labs ».
 */
export function Syllabus({ track, completed, currentId }: { track: TrackMeta; completed?: string[]; currentId?: string }) {
  const done = new Set(completed ?? []);
  const currentModule = currentModuleOf(track, currentId);
  const nextById = new Map<string, string>();
  track.lessons.forEach((l, i) => {
    const next = track.lessons[i + 1];
    if (next) nextById.set(l.id, next.href);
  });
  const modules: SyllabusModule[] = track.modules.map((module) => ({
    slug: module.slug,
    title: module.title,
    steps: module.lessons.map((l) => ({
      id: l.id,
      title: l.type === "lab" ? cleanLabTitle(l.title) : l.title,
      href: l.href,
      type: l.type,
      duration: l.duration,
      done: done.has(l.id),
      current: l.id === currentId,
      nextHref: nextById.get(l.id),
    })),
  }));
  return <SyllabusFiltered modules={modules} currentModule={currentModule} />;
}

/** Programme de la page cours : chapitres repliables sur filets horizontaux, sans boîte lourde. */
export function CurriculumAccordion({ track, completed, currentId }: { track: TrackMeta; completed?: string[]; currentId?: string }) {
  const done = new Set(completed ?? []);
  const openModule = currentModuleOf(track, currentId) ?? track.modules[0]?.slug;
  return (
    <Accordion multiple defaultValue={openModule ? [openModule] : []} className="border-y">
      {track.modules.map((module) => {
        const duration = module.lessons.reduce((a, l) => a + l.duration, 0);
        return (
          <AccordionItem key={module.slug} value={module.slug}>
            <AccordionTrigger className="items-center rounded-none px-1 py-3.5 hover:bg-muted/30 hover:no-underline">
              <ChapterHeader module={module} done={module.lessons.filter((l) => done.has(l.id)).length} />
              <span className="mr-3 hidden font-mono text-xs font-normal text-muted-foreground tabular-nums sm:inline">
                {pluralize(module.lessons.length, "étape")} · {formatDuration(duration)}
              </span>
            </AccordionTrigger>
            <AccordionContent className="pb-2">
              <ol className="divide-y divide-border/50 border-t border-border/50 pl-11">
                {module.lessons.map((l) => {
                  const current = l.id === currentId;
                  const title = l.type === "lab" ? cleanLabTitle(l.title) : l.title;
                  return (
                    <li key={l.id}>
                      <Link
                        href={l.href}
                        className={cn("flex items-center gap-3 px-2 py-2.5 text-sm no-underline! transition-colors hover:bg-muted/40", current && "bg-muted/30 font-medium text-foreground")}
                      >
                        <StepStatus current={current} done={done.has(l.id)} />
                        <span className="min-w-0 flex-1 truncate">{title}</span>
                        <StepTypeTag type={l.type} />
                        {current && !done.has(l.id) && <span className="shrink-0 font-mono text-[11px] font-medium text-amber-text">suivant</span>}
                        <span className="w-14 shrink-0 text-right font-mono text-xs text-muted-foreground tabular-nums">{formatDuration(l.duration)}</span>
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </AccordionContent>
          </AccordionItem>
        );
      })}
    </Accordion>
  );
}
