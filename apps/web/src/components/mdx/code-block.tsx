"use client";

import { useRef } from "react";
import { ChapterIcon, TerminalIcon } from "@/components/icons/cursus-icons";
import { CopyButton } from "@/components/ui/copy-button";
import { cn } from "@/lib/utils";

const TERMINAL = new Set(["bash", "sh", "shell", "console", "zsh"]);

/** Bloc de code façon fenêtre de terminal (onglet mono, copie). */
export function CodeBlock({ className, children, ...props }: React.ComponentProps<"pre"> & { "data-language"?: string; "data-title"?: string }) {
  const ref = useRef<HTMLPreElement>(null);
  const lang = props["data-language"] ?? "";
  const title = props["data-title"] ?? (TERMINAL.has(lang) ? "terminal" : lang || "code");

  // Bloc terminal avec invites "$ " : on ne copie que les commandes, sans leur sortie.
  // Une commande coupée par « \ » en fin de ligne continue sur les lignes suivantes : on les garde.
  function copyText() {
    const raw = ref.current?.innerText ?? "";
    const commands: string[] = [];
    let continuing = false;
    for (const line of raw.split("\n")) {
      if (line.startsWith("$ ")) commands.push(line.slice(2));
      else if (continuing) commands.push(line);
      else continue;
      continuing = line.trimEnd().endsWith("\\");
    }
    return commands.length ? commands.join("\n") : raw;
  }

  return (
    <div data-theme="dark" className="surface-bevel overflow-hidden rounded-xl border border-white/10 bg-term">
      <div className="flex h-9 items-center gap-2 border-b border-white/[0.07] bg-card/60 px-3.5 text-xs text-muted-foreground">
        {TERMINAL.has(lang) && !props["data-title"] ? <TerminalIcon className="size-3.5" /> : <ChapterIcon className="size-3.5" />}
        <span className="font-medium">{title}</span>
        <CopyButton text={copyText} label="Copier le code" className="ml-auto rounded-md px-2 py-1 hover:bg-muted" />
      </div>
      <pre ref={ref} className={cn(className)} {...props}>
        {children}
      </pre>
    </div>
  );
}
