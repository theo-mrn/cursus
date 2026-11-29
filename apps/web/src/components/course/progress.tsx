"use client";


import { Progress, ProgressLabel } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

/** Barre de progression (shadcn) : ambre en cours, verte une fois terminé. */
export function ProgressBar({ value, label, className }: { value: number; label?: string | false; className?: string }) {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <Progress value={v} locale="fr-FR" getAriaValueText={() => `${v} %`} aria-label={typeof label === "string" ? label : "Progression"} className={cn("gap-2", v >= 100 && "[&_[data-slot=progress-indicator]]:bg-success", className)}>
      {label !== false && label !== undefined && (
        <>
          <ProgressLabel className="text-sm font-normal text-muted-foreground">{label}</ProgressLabel>
          {/* Valeur écrite à la main : le formatage Intl de ProgressValue diffère entre serveur et navigateur (« 7 % » / « 7% »). */}
          <span className="ml-auto text-sm font-medium tabular-nums">{v}%</span>
        </>
      )}
    </Progress>
  );
}
