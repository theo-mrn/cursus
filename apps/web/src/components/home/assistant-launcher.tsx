"use client";

import { ArrowUpRight } from "lucide-react";
import { AssistantGlyph } from "@/components/assistant/assistant-mark";
import { useAssistant } from "@/components/assistant/assistant-provider";

/** Carte compacte d'accès rapide à l'assistant depuis l'accueil. */
export function AssistantLauncher() {
  const { toggle } = useAssistant();
  return (
    <button
      type="button"
      onClick={toggle}
      className="surface-bevel group flex w-full items-center gap-3.5 rounded-2xl border border-white/10 border-l-2 border-l-primary/75 bg-card p-4 text-left transition-[transform,border-color,background-color] duration-150 hover:-translate-y-0.5 hover:border-white/20 hover:border-l-primary hover:bg-muted/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <AssistantGlyph className="size-5 shrink-0 text-amber-text" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-foreground">Assistant Cursus</p>
        <p className="truncate text-xs text-muted-foreground">Aide sur tes leçons et ton cluster</p>
      </div>
      <ArrowUpRight className="size-4 shrink-0 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-amber-text" strokeWidth={1.75} />
    </button>
  );
}
