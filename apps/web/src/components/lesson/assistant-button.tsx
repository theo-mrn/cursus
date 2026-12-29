"use client";

import { AssistantGlyph } from "@/components/assistant/assistant-mark";
import { useAssistant } from "@/components/assistant/assistant-provider";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { cn } from "@/lib/utils";

/** Bouton de la barre du lecteur qui ouvre / ferme l'assistant (⌘J). */
export function AssistantButton() {
  const { open, toggle } = useAssistant();
  return (
    <Button
      variant="outline"
      size="sm"
      onClick={toggle}
      aria-pressed={open}
      aria-label="Assistant"
      className={cn("gap-2 pr-1.5 pl-2", open && "border-primary/40 bg-amber-soft text-amber-text hover:bg-amber-soft hover:text-amber-text")}
    >
      <AssistantGlyph className="size-3.5" />
      <span className="hidden sm:inline">Assistant</span>
      <Kbd className="hidden sm:inline-flex">⌘J</Kbd>
    </Button>
  );
}
