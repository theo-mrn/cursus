import { Boxes } from "lucide-react";
import { cn } from "@/lib/utils";

/** Bandeau d'une carte de cours : un dégradé discret, une icône et la commande emblématique du cours. */
export function CourseCover({ command, className }: { command: string; className?: string; active?: boolean }) {
  return (
    <div aria-hidden className={cn("relative flex h-28 items-end overflow-hidden bg-gradient-to-br from-amber-soft via-muted/40 to-transparent px-4 pb-3", className)}>
      <Boxes className="absolute top-4 right-4 size-12 text-amber/60" strokeWidth={1.25} />
      <code className="truncate rounded-md bg-background/70 px-2 py-1 font-mono text-xs text-muted-foreground backdrop-blur">{command}</code>
    </div>
  );
}
