import { CircleAlert, Info, Lightbulb, TriangleAlert, type LucideIcon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { cn } from "@/lib/utils";

// Encadrés des leçons, sur l'Alert shadcn : info = cyan, astuce = vert, attention = ambre, danger = rouge.
const variants: Record<string, { label: string; icon: LucideIcon; tone: string }> = {
  info: { label: "À savoir", icon: Info, tone: "border-cyan/30 bg-cyan-soft *:[svg]:text-cyan" },
  astuce: { label: "Astuce", icon: Lightbulb, tone: "border-success/30 bg-success-soft *:[svg]:text-success" },
  attention: { label: "Attention", icon: TriangleAlert, tone: "border-amber/40 bg-amber-soft *:[svg]:text-amber-text" },
  danger: { label: "Danger", icon: CircleAlert, tone: "border-destructive/40 bg-danger-soft *:[svg]:text-destructive" },
};

export function Callout({ type = "info", title, children }: { type?: keyof typeof variants; title?: string; children: React.ReactNode }) {
  const v = variants[type] ?? variants.info;
  const Icon = v.icon;
  return (
    <Alert className={cn("my-6", v.tone)}>
      <Icon />
      <AlertTitle>{title ?? v.label}</AlertTitle>
      {/* min-w-0 : sans lui, la case de grille s'élargit à la ligne de code la plus longue au lieu de la laisser défiler. */}
      <AlertDescription className="min-w-0 text-foreground/85 [&_:not(pre)>code]:rounded [&_:not(pre)>code]:bg-background/60 [&_:not(pre)>code]:px-1 [&_:not(pre)>code]:font-mono [&_:not(pre)>code]:text-[13px] [&>*+*]:mt-2">{children}</AlertDescription>
    </Alert>
  );
}
