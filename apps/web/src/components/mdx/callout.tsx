import { Info, Lightbulb, OctagonAlert, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

const variants = {
  info: { icon: Info, label: "À savoir", className: "border-primary/30 bg-primary/5 [&_svg]:text-primary" },
  astuce: { icon: Lightbulb, label: "Astuce", className: "border-success/30 bg-success/5 [&_svg]:text-success" },
  attention: { icon: TriangleAlert, label: "Attention", className: "border-warning/40 bg-warning/5 [&_svg]:text-warning" },
  danger: { icon: OctagonAlert, label: "Danger", className: "border-destructive/40 bg-destructive/5 [&_svg]:text-destructive" },
} as const;

export function Callout({
  type = "info",
  title,
  children,
}: {
  type?: keyof typeof variants;
  title?: string;
  children: React.ReactNode;
}) {
  const v = variants[type] ?? variants.info;
  const Icon = v.icon;
  return (
    <div className={cn("not-prose flex gap-3 rounded-xl border px-4 py-3.5", v.className)}>
      <Icon className="mt-1 size-4 shrink-0" />
      <div className="min-w-0 flex-1 text-[15px] leading-7">
        <p className="font-semibold text-foreground">{title ?? v.label}</p>
        <div className="text-foreground/85 [&>*+*]:mt-2 [&_code]:rounded [&_code]:bg-background/60 [&_code]:px-1 [&_code]:font-mono [&_code]:text-[0.85em]">
          {children}
        </div>
      </div>
    </div>
  );
}
