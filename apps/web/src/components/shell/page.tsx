import { cn } from "@/lib/utils";

/** Conteneur d'une page de l'espace élève. */
export function Page({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("mx-auto flex w-full max-w-7xl flex-col gap-9 px-4 pt-8 pb-20 sm:px-6 lg:px-8", className)}>{children}</div>;
}

/** En-tête de page : titre sobre, description courte, action à droite. */
export function PageHeading({ title, description, action }: { path?: string; title: string; description?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="max-w-2xl text-sm text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function SectionTitle({ title, action, className }: { title: string; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-center justify-between gap-4", className)}>
      <h2 className="text-sm font-medium text-foreground">{title}</h2>
      {action}
    </div>
  );
}

/** Chiffres clés : bandeau plat séparé par deux filets, sans cartes individuelles. */
export function Metrics({ items, className }: { items: { label: string; value: React.ReactNode; unit?: string }[]; className?: string }) {
  return (
    <dl className={cn("grid grid-cols-2 gap-x-8 gap-y-4 border-y py-4 sm:grid-cols-4", className)}>
      {items.map((it) => (
        <div key={it.label} className="flex flex-col gap-0.5">
          <dt className="text-xs text-muted-foreground">{it.label}</dt>
          <dd className="font-mono text-xl font-semibold tracking-tight text-foreground tabular-nums">
            {it.value}
            {it.unit && <span className="ml-1 text-xs font-normal text-muted-foreground">{it.unit}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}
