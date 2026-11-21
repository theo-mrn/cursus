"use client";

import { useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";

const LANG_LABELS: Record<string, string> = {
  bash: "Terminal",
  sh: "Terminal",
  shell: "Terminal",
  console: "Terminal",
  yaml: "YAML",
  yml: "YAML",
  json: "JSON",
  dockerfile: "Dockerfile",
  go: "Go",
  python: "Python",
  plaintext: "Texte",
  text: "Texte",
};

export function CodeBlock({ className, children, ...props }: React.ComponentProps<"pre"> & { "data-language"?: string }) {
  const ref = useRef<HTMLPreElement>(null);
  const [copied, setCopied] = useState(false);
  const lang = props["data-language"];

  async function copy() {
    // Bloc terminal avec invites "$ " : on ne copie que les commandes (sans la sortie),
    // prêtes à coller dans un terminal.
    const raw = ref.current?.innerText ?? "";
    const commands = raw.split("\n").filter((l) => l.startsWith("$ "));
    const text = commands.length ? commands.map((l) => l.slice(2)).join("\n") : raw;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="group relative overflow-hidden rounded-xl border bg-muted/40 dark:bg-black/25">
      <div className="flex items-center justify-between border-b px-4 py-1.5">
        <span className="font-mono text-xs text-muted-foreground">{lang ? (LANG_LABELS[lang] ?? lang) : "Code"}</span>
        <button
          type="button"
          onClick={copy}
          className="flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          aria-label="Copier le code"
        >
          {copied ? <Check className="size-3.5 text-success" /> : <Copy className="size-3.5" />}
          {copied ? "Copié" : "Copier"}
        </button>
      </div>
      <pre ref={ref} className={cn(className)} {...props}>
        {children}
      </pre>
    </div>
  );
}
