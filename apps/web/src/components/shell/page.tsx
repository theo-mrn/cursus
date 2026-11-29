import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/** Conteneur d'une page de l'espace élève. */
export function Page({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 pt-8 pb-16 md:px-8", className)}>{children}</div>;
}

/** En-tête de page : titre, description, action à droite. `path` est gardé pour compatibilité (non affiché). */
export function PageHeading({ title, description, action }: { path?: string; title: string; description?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="max-w-2xl text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function SectionTitle({ title, action, className }: { title: string; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-center justify-between gap-4", className)}>
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
      {action}
    </div>
  );
}

/** Chiffres clés : une carte par valeur. */
export function Metrics({ items, className }: { items: { label: string; value: React.ReactNode; unit?: string }[]; className?: string }) {
  return (
    <dl className={cn("grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5", className)}>
      {items.map((it) => (
        <Card key={it.label} size="sm" className="gap-1">
          <CardContent className="flex flex-col gap-1">
            <dt className="text-sm text-muted-foreground">{it.label}</dt>
            <dd className="text-2xl font-semibold tracking-tight tabular-nums">
              {it.value}
              {it.unit && <span className="ml-1 text-sm font-normal text-muted-foreground">{it.unit}</span>}
            </dd>
          </CardContent>
        </Card>
      ))}
    </dl>
  );
}
