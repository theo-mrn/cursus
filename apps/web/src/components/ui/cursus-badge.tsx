import { Badge as UiBadge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

/* Badge à tonalité, sur le Badge shadcn. Débutant = success, Intermédiaire = cyan,
   Avancé ou « Nouveau » = amber, neutre = méta (durée, type d'étape…). */
export type BadgeTone = "neutral" | "amber" | "cyan" | "success" | "danger";

const tones: Record<BadgeTone, string> = {
  neutral: "",
  amber: "bg-amber-soft text-amber-text",
  cyan: "bg-cyan-soft text-cyan",
  success: "bg-success-soft text-success",
  danger: "bg-danger-soft text-destructive",
};

export function Badge({ tone = "neutral", dot, children, className }: { tone?: BadgeTone; dot?: boolean; children: React.ReactNode; className?: string }) {
  return (
    <UiBadge variant="secondary" className={cn(tones[tone], className)}>
      {dot && <span className="size-1.5 rounded-full bg-current" aria-hidden />}
      {children}
    </UiBadge>
  );
}

export function levelTone(level: string): BadgeTone {
  if (level.startsWith("Débutant")) return "success";
  if (level.startsWith("Intermédiaire")) return "cyan";
  if (level.startsWith("Avancé")) return "amber";
  return "neutral";
}
