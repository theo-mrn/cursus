import { CircleAlert, Info, Lightbulb, TriangleAlert, type LucideIcon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { cn } from "@/lib/utils";

// Encadrés éditoriaux à filet gauche : l'accent sémantique reste sur le bord gauche, l'icône et le titre.
const variants: Record<string, { label: string; icon: LucideIcon; border: string; text: string }> = {
  info: { label: "À savoir", icon: Info, border: "border-l-cyan", text: "text-cyan" },
  astuce: { label: "Astuce", icon: Lightbulb, border: "border-l-success", text: "text-success" },
  attention: { label: "Attention", icon: TriangleAlert, border: "border-l-amber", text: "text-amber-text" },
  danger: { label: "Danger", icon: CircleAlert, border: "border-l-destructive", text: "text-destructive" },
};

export function Callout({ type = "info", title, children }: { type?: keyof typeof variants; title?: string; children: React.ReactNode }) {
  const v = variants[type] ?? variants.info;
  const Icon = v.icon;
  return (
    <Alert className={cn("surface-bevel my-6 rounded-xl border border-white/[0.08] border-l-2 bg-card px-4 py-3.5", v.border)}>
      <Icon className={v.text} />
      <AlertTitle className={v.text}>{title ?? v.label}</AlertTitle>
      {/* min-w-0 : sans lui, la case de grille s'élargit à la ligne de code la plus longue au lieu de la laisser défiler. */}
      <AlertDescription className="min-w-0 text-[15px] leading-relaxed text-[#d4d4d8] [&_:not(pre)>code]:rounded-[5px] [&_:not(pre)>code]:border [&_:not(pre)>code]:border-white/[0.09] [&_:not(pre)>code]:bg-white/[0.06] [&_:not(pre)>code]:px-1.5 [&_:not(pre)>code]:py-0.5 [&_:not(pre)>code]:font-mono [&_:not(pre)>code]:text-[0.85em] [&_:not(pre)>code]:text-[#f4f4f5] [&>*+*]:mt-2">
        {children}
      </AlertDescription>
    </Alert>
  );
}
