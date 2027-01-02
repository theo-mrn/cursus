"use client";

import { useOptimistic, useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { setLessonCompleted } from "@/app/actions";
import { ChapterIcon, LabIcon, PlayIcon, QuizIcon } from "@/components/icons/cursus-icons";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { ChapterProgressCircle } from "@/components/visuals/cluster-art";
import type { LessonType } from "@/lib/content/types";
import { cn } from "@/lib/utils";

export interface SyllabusStep {
  id: string;
  title: string;
  href: string;
  type: LessonType;
  duration: number;
  done: boolean;
  nextHref?: string;
}

export interface SyllabusModule {
  slug: string;
  title: string;
  steps: SyllabusStep[];
}

function StepIcon({ type, active }: { type: LessonType; active: boolean }) {
  const Icon = type === "lab" ? LabIcon : type === "quiz" ? QuizIcon : type === "video" ? PlayIcon : ChapterIcon;
  return <Icon className={cn("size-3.5 shrink-0", active ? "text-primary" : "text-muted-foreground")} />;
}

export function SyllabusFiltered({
  modules,
  pending,
}: {
  modules: SyllabusModule[];
  /** Progression pas encore connue : cases en attente, non cliquables. */
  pending?: boolean;
}) {
  const router = useRouter();
  // L'étape ouverte vient de l'adresse : le programme reste monté quand on change d'étape.
  const pathname = usePathname();
  const currentModule = modules.find((m) => m.steps.some((s) => s.href === pathname))?.slug;
  const [filter, setFilter] = useState<"all" | "labs">("all");
  const [overrides, setOverride] = useOptimistic<Record<string, boolean>, { id: string; done: boolean }>({}, (prev, { id, done }) => ({ ...prev, [id]: done }));
  const [, startTransition] = useTransition();

  const isDone = (step: SyllabusStep) => overrides[step.id] ?? step.done;
  const totalLabs = modules.reduce((acc, m) => acc + m.steps.filter((s) => s.type === "lab").length, 0);

  const visibleModules =
    filter === "labs"
      ? modules.map((m) => ({ ...m, steps: m.steps.filter((s) => s.type === "lab") })).filter((m) => m.steps.length > 0)
      : modules;

  const defaultOpen = filter === "labs" ? visibleModules.map((m) => m.slug) : currentModule ? [currentModule] : [];

  function toggleStep(step: SyllabusStep) {
    const nextDone = !isDone(step);
    startTransition(async () => {
      setOverride({ id: step.id, done: nextDone });
      const res = await setLessonCompleted(step.id, nextDone);
      if (!res.ok) return;
      if (nextDone && step.href === pathname && step.nextHref) {
        router.push(step.nextHref);
      } else {
        router.refresh();
      }
    });
  }

  return (
    <nav aria-label="Programme du cours" className="flex flex-col gap-3">
      {totalLabs > 0 && (
        <div className="flex items-center justify-between gap-2 px-1">
          <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
            {modules.length} chapitre{modules.length > 1 ? "s" : ""}
          </span>
          <div role="tablist" aria-label="Filtrer le programme" className="inline-flex items-center rounded-full border border-white/10 bg-background p-0.5">
            {(
              [
                { key: "all", label: "Tous" },
                { key: "labs", label: "Labs" },
              ] as const
            ).map((item) => (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={filter === item.key}
                onClick={() => setFilter(item.key)}
                className={cn(
                  "rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors",
                  filter === item.key ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <Accordion key={`${filter}-${currentModule ?? ""}`} multiple defaultValue={defaultOpen} className="divide-y divide-white/[0.06]">
        {visibleModules.map((module) => {
          const doneCount = module.steps.filter((s) => isDone(s)).length;
          return (
            <AccordionItem key={module.slug} value={module.slug} className="border-none">
              <AccordionTrigger className="items-center gap-2 rounded-none px-1.5 py-2.5 hover:bg-muted/40 hover:no-underline">
                <span className="flex min-w-0 flex-1 items-center gap-2.5 overflow-hidden">
                  <ChapterProgressCircle done={pending ? undefined : doneCount} total={module.steps.length} />
                  <span className="min-w-0 flex-1 overflow-hidden">
                    <span className="block truncate leading-snug font-medium text-foreground">{module.title}</span>
                    <span className="mt-0.5 block font-mono text-[11px] font-normal text-muted-foreground tabular-nums">
                      {pending ? "—" : doneCount}/{module.steps.length} {filter === "labs" ? "labs" : "étapes"}
                    </span>
                  </span>
                </span>
              </AccordionTrigger>
              <AccordionContent className="pt-1 pb-2.5">
                <ul className="flex flex-col gap-0.5">
                  {module.steps.map((s) => {
                    const checked = isDone(s);
                    const current = s.href === pathname;
                    return (
                      <li
                        key={s.id}
                        className={cn(
                          "flex items-center gap-2 rounded-lg py-1.5 pr-1 pl-2 transition-colors",
                          current ? "bg-white/[0.07]" : "hover:bg-muted/40",
                        )}
                      >
                        <Link
                          href={s.href}
                          aria-current={current ? "page" : undefined}
                          className={cn(
                            "flex min-w-0 flex-1 items-center gap-2 text-[13px] no-underline!",
                            current ? "font-medium text-foreground" : "text-muted-foreground hover:text-foreground",
                          )}
                        >
                          <StepIcon type={s.type} active={current} />
                          <span className="min-w-0 flex-1 leading-snug">{s.title}</span>
                        </Link>
                        <span className="shrink-0 font-mono text-[11px] text-muted-foreground/75 tabular-nums">{s.duration}m</span>
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={checked}
                          aria-label={checked ? `Marquer « ${s.title} » comme non terminée` : `Marquer « ${s.title} » comme terminée`}
                          onClick={() => toggleStep(s)}
                          disabled={pending}
                          className="grid size-6 shrink-0 place-items-center rounded focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring"
                        >
                          <span
                            className={cn(
                              "grid size-4 place-items-center rounded-[4px] border transition-colors",
                              pending && "animate-pulse border-transparent bg-muted",
                              !pending && (checked
                                ? "border-success bg-success text-[#071a11]"
                                : "border-white/25 bg-transparent hover:border-white/55"),
                            )}
                          >
                            {checked && <Check className="size-3" strokeWidth={2.75} />}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </AccordionContent>
            </AccordionItem>
          );
        })}
      </Accordion>
    </nav>
  );
}
