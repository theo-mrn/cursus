import { cn } from "@/lib/utils";

/** Pictogramme de l'assistant : une bulle de dialogue avec une invite de terminal (>_). */
export function AssistantGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className}>
      <path d="M5.5 3.5h13a2.5 2.5 0 0 1 2.5 2.5v8.5a2.5 2.5 0 0 1-2.5 2.5H11l-4.6 3.6a.6.6 0 0 1-.9-.5V17A2.5 2.5 0 0 1 3 14.5V6a2.5 2.5 0 0 1 2.5-2.5Z" />
      <path d="m7.5 8 2.5 2.25L7.5 12.5" />
      <path d="M12.5 12.5h4" />
    </svg>
  );
}

const SIZES = {
  xs: { tile: "size-5 rounded-md", glyph: "size-3" },
  sm: { tile: "size-7 rounded-md", glyph: "size-4" },
  lg: { tile: "size-10 rounded-lg", glyph: "size-5" },
} as const;

/** Marque sobre de l'assistant : surface plate, accentuée uniquement à l'état actif. */
export function AssistantMark({ size = "sm", active, className }: { size?: keyof typeof SIZES; active?: boolean; className?: string }) {
  const s = SIZES[size];
  return (
    <span
      aria-hidden
      className={cn(
        "grid shrink-0 place-items-center border transition-colors",
        active ? "border-primary/40 bg-amber-soft text-amber-text" : "border-border bg-muted text-foreground",
        s.tile,
        className,
      )}
    >
      <AssistantGlyph className={s.glyph} />
    </span>
  );
}
