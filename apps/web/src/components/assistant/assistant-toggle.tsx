"use client";

import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAssistant } from "./assistant-provider";

export function AssistantToggle() {
  const { open, toggle } = useAssistant();
  return (
    <Button variant={open ? "secondary" : "outline"} onClick={toggle} aria-pressed={open} aria-label="Ouvrir l'assistant">
      <Sparkles data-icon="inline-start" className="text-primary" />
      <span className="hidden sm:inline">Assistant</span>
      <kbd className="ml-1 hidden rounded border bg-muted px-1.5 font-mono text-[10px] text-muted-foreground lg:inline">⌘J</kbd>
    </Button>
  );
}
