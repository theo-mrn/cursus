"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

function CopySolution({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label="Copier la solution"
            className="ml-auto text-muted-foreground"
            onClick={async () => {
              await navigator.clipboard.writeText(text);
              setCopied(true);
              clearTimeout(timer.current);
              timer.current = setTimeout(() => setCopied(false), 1500);
            }}
          >
            {copied ? <Check className="text-success" /> : <Copy />}
          </Button>
        }
      />
      <TooltipContent>{copied ? "Copié" : "Copier"}</TooltipContent>
    </Tooltip>
  );
}

/** Solution d'une question : demande confirmation, puis s'affiche (copiable). */
export function Solution({ text, state, onShow, onCancel }: { text: string; state: "ask" | "shown"; onShow: () => void; onCancel: () => void }) {
  if (state === "ask") {
    return (
      <div className="flex flex-col gap-3 rounded-lg bg-muted/50 p-3 text-sm">
        <p className="text-muted-foreground">Tu es sûr ? Essaie d&apos;abord l&apos;indice ou l&apos;assistant.</p>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={onShow}>
            Montrer la solution
          </Button>
          <Button variant="ghost" size="sm" onClick={onCancel}>
            Annuler
          </Button>
        </div>
      </div>
    );
  }
  return (
    <div data-theme="dark" className="overflow-hidden rounded-lg border bg-term text-foreground">
      <div className="flex h-9 items-center border-b pr-1.5 pl-3 text-xs text-muted-foreground">
        Solution
        <CopySolution text={text.trim()} />
      </div>
      <pre className="overflow-x-auto px-3.5 py-3 font-mono text-[13px] leading-[22px] whitespace-pre-wrap">{text.trim()}</pre>
    </div>
  );
}
