import Link from "next/link";
import { CheckCircle2, Circle, CircleDot, FileText, FlaskConical, ListChecks, PlayCircle, type LucideIcon } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/cursus-badge";
import { LESSON_KIND } from "@/components/icons/cursus-icons";
import type { LessonType, ModuleMeta, TrackMeta } from "@/lib/content/types";
import { formatDuration, pluralize } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Icône du type d'étape : leçon, vidéo, quiz ou lab. */
export const STEP_ICON: Record<LessonType, LucideIcon> = { lecon: FileText, video: PlayCircle, quiz: ListChecks, lab: FlaskConical };

const currentModuleOf = (track: TrackMeta, currentId?: string) => track.modules.find((m) => m.lessons.some((l) => l.id === currentId))?.slug;

function StepStatus({ current, done }: { current: boolean; done: boolean }) {
  if (done) return <CheckCircle2 aria-label="Terminée" className="size-4 shrink-0 text-success" />;
  if (current) return <CircleDot aria-label="En cours" className="size-4 shrink-0 text-primary" />;
  return <Circle aria-hidden className="size-4 shrink-0 text-muted-foreground/40" />;
}

function ChapterHeader({ module, index, done, current }: { module: ModuleMeta; index: number; done: number; current: boolean }) {
  const complete = done === module.lessons.length && done > 0;
  return (
    <span className="flex min-w-0 flex-1 items-center gap-3">
      <span
        className={cn(
          "grid size-7 shrink-0 place-items-center rounded-md text-xs font-semibold tabular-nums",
          complete ? "bg-success-soft text-success" : current ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
        )}
      >
        {complete ? <CheckCircle2 className="size-4" /> : index + 1}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block leading-snug font-medium">{module.title}</span>
        <span className="mt-0.5 block text-xs font-normal text-muted-foreground">
          {done}/{module.lessons.length} étapes
        </span>
      </span>
    </span>
  );
}

/**
 * Programme dans le lecteur : un accordéon par chapitre, le chapitre en cours déplié.
 * La clé suit le chapitre en cours : en changeant de chapitre, l'accordéon se recale dessus.
 */
export function Syllabus({ track, completed, currentId }: { track: TrackMeta; completed?: string[]; currentId?: string }) {
  const done = new Set(completed ?? []);
  const currentModule = currentModuleOf(track, currentId);
  return (
    <nav aria-label="Programme du cours">
      <Accordion key={currentModule} multiple defaultValue={currentModule ? [currentModule] : []} className="gap-2">
        {track.modules.map((module, mi) => (
          <AccordionItem key={module.slug} value={module.slug} className="border-none">
            <AccordionTrigger className="items-center rounded-lg px-3 py-3 hover:bg-muted hover:no-underline aria-expanded:bg-muted/60">
              <ChapterHeader module={module} index={mi} current={module.slug === currentModule} done={module.lessons.filter((l) => done.has(l.id)).length} />
            </AccordionTrigger>
            <AccordionContent className="pt-2 pb-3">
              <ul className="ml-[26px] flex flex-col gap-1 border-l pl-3">
                {module.lessons.map((l) => {
                  const current = l.id === currentId;
                  const Icon = STEP_ICON[l.type];
                  return (
                    <li key={l.id}>
                      <Link
                        href={l.href}
                        aria-current={current ? "page" : undefined}
                        className={cn(
                          "flex items-center gap-3 rounded-md px-2.5 py-2.5 text-sm no-underline! transition-colors",
                          current ? "bg-accent font-medium text-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                        )}
                      >
                        <StepStatus current={current} done={done.has(l.id)} />
                        <span className="min-w-0 flex-1 leading-snug">{l.title}</span>
                        <Icon aria-label={LESSON_KIND[l.type]} className="size-3.5 shrink-0 text-muted-foreground" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </nav>
  );
}

/** Programme de la page cours : chapitres repliables, le chapitre de la prochaine étape déplié. */
export function CurriculumAccordion({ track, completed, currentId }: { track: TrackMeta; completed?: string[]; currentId?: string }) {
  const done = new Set(completed ?? []);
  const openModule = currentModuleOf(track, currentId) ?? track.modules[0]?.slug;
  return (
    <Accordion multiple defaultValue={openModule ? [openModule] : []} className="overflow-hidden rounded-xl border bg-card">
      {track.modules.map((module, mi) => {
        const duration = module.lessons.reduce((a, l) => a + l.duration, 0);
        return (
          <AccordionItem key={module.slug} value={module.slug}>
            <AccordionTrigger className="items-center rounded-none px-4 py-3.5 hover:bg-muted/50 hover:no-underline">
              <ChapterHeader module={module} index={mi} current={module.slug === openModule} done={module.lessons.filter((l) => done.has(l.id)).length} />
              <span className="mr-3 hidden text-xs font-normal text-muted-foreground sm:inline">
                {pluralize(module.lessons.length, "étape")} · {formatDuration(duration)}
              </span>
            </AccordionTrigger>
            <AccordionContent className="pb-2">
              <ol className="flex flex-col">
                {module.lessons.map((l) => {
                  const Icon = STEP_ICON[l.type];
                  const current = l.id === currentId;
                  return (
                    <li key={l.id}>
                      <Link
                        href={l.href}
                        className={cn("flex items-center gap-3 px-4 py-2.5 text-sm no-underline! transition-colors hover:bg-muted/50", current && "bg-muted/50")}
                      >
                        <StepStatus current={current} done={done.has(l.id)} />
                        <Icon className="size-4 shrink-0 text-muted-foreground" />
                        <span className="flex-1">{l.title}</span>
                        {current && !done.has(l.id) && <Badge tone="amber">Suivant</Badge>}
                        <span className="w-14 text-right text-xs text-muted-foreground tabular-nums">{formatDuration(l.duration)}</span>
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
