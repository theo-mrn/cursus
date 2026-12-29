"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import type { LabEnvironment } from "@cursus/content";
import { AArrowDown, AArrowUp } from "lucide-react";
import { PanelLoader } from "@/components/loading/skeletons";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ENVIRONMENTS } from "@/lib/environments";
import { useNumberPref } from "@/lib/prefs";
import { terminalUrl } from "@/lib/sandbox";
import { cn } from "@/lib/utils";

const Terminal = dynamic(() => import("./terminal").then((m) => m.Terminal), { ssr: false, loading: () => <PanelLoader label="Ouverture du terminal…" /> });

/**
 * Shells du lab : le poste de travail et, comme un « ssh node01 », un shell sur
 * chaque nœud ou machine. Un shell ouvert reste monté.
 */
export function NodeTerminals({ sessionId, nodes, environment }: { sessionId: string; nodes: string[]; environment: LabEnvironment }) {
  const [target, setTarget] = useState("poste");
  const [opened, setOpened] = useState<string[]>(["poste"]);
  const [fontSize, setFontSize] = useNumberPref("terminal-font", 13, 10, 20);

  function open(t: string) {
    setTarget(t);
    setOpened((o) => (o.includes(t) ? o : [...o, t]));
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-9 shrink-0 items-center gap-2 border-b px-2.5">
        <Tabs value={target} onValueChange={(v) => open(String(v))} className="min-w-0 overflow-x-auto">
          <TabsList variant="line" aria-label="Shell" className="h-7">
            {["poste", ...nodes].map((t) => (
              <Tooltip key={t}>
                <TooltipTrigger
                  render={
                    <TabsTrigger value={t} className="flex-none px-2 font-mono text-xs">
                      <span className={cn("size-1.5 rounded-full", opened.includes(t) ? "bg-primary" : "bg-muted-foreground/40")} aria-hidden />
                      {t}
                    </TabsTrigger>
                  }
                />
                <TooltipContent side="bottom">{t === "poste" ? ENVIRONMENTS[environment].workspaceHint : `Shell directement sur ${t} (comme ssh ${t})`}</TooltipContent>
              </Tooltip>
            ))}
          </TabsList>
        </Tabs>
        <div className="ml-auto flex shrink-0 items-center gap-0.5 text-muted-foreground" role="group" aria-label="Taille du texte">
          <Tooltip>
            <TooltipTrigger
              render={
                <Button variant="ghost" size="icon-xs" onClick={() => setFontSize(fontSize - 1)} disabled={fontSize <= 10} aria-label="Texte plus petit">
                  <AArrowDown />
                </Button>
              }
            />
            <TooltipContent side="bottom">Texte plus petit</TooltipContent>
          </Tooltip>
          <span className="w-6 text-center text-xs tabular-nums">{fontSize}</span>
          <Tooltip>
            <TooltipTrigger
              render={
                <Button variant="ghost" size="icon-xs" onClick={() => setFontSize(fontSize + 1)} disabled={fontSize >= 20} aria-label="Texte plus grand">
                  <AArrowUp />
                </Button>
              }
            />
            <TooltipContent side="bottom">Texte plus grand</TooltipContent>
          </Tooltip>
        </div>
      </div>
      <div className="relative min-h-0 flex-1">
        {opened.map((t) => (
          <div key={t} className={cn("absolute inset-0", target !== t && "invisible")}>
            <Terminal url={terminalUrl(sessionId, t === "poste" ? undefined : t)} fontSize={fontSize} />
          </div>
        ))}
      </div>
    </div>
  );
}
