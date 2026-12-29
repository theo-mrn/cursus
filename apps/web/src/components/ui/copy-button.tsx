"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/** Bouton « copier » des blocs de code et solutions : « ✓ copié » pendant 1,5 s. */
export function CopyButton({ text, className, label = "Copier" }: { text: string | (() => string); className?: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <button
      type="button"
      aria-label={label}
      onClick={async () => {
        await navigator.clipboard.writeText(typeof text === "function" ? text() : text);
        setCopied(true);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setCopied(false), 1500);
      }}
      className={cn("text-muted-foreground transition-colors hover:text-foreground", className)}
    >
      {copied ? <span className="text-success">✓ copié</span> : "copier"}
    </button>
  );
}
