import { FlaskConical, Lock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

/**
 * Exercice pratique dans un cluster Kubernetes jetable.
 * Phase 2 : le bouton lancera une sandbox (cluster isolé + terminal web) et la
 * liste `tasks` sera vérifiée automatiquement.
 */
export function Lab({ id, title, tasks, children }: { id: string; title: string; tasks?: string[]; children?: React.ReactNode }) {
  return (
    <div className="overflow-hidden rounded-xl border bg-card" data-lab-id={id}>
      <div className="flex items-center gap-3 border-b bg-muted/40 px-4 py-3">
        <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10">
          <FlaskConical className="size-4 text-primary" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Lab pratique</p>
          <p className="truncate font-semibold">{title}</p>
        </div>
        <Badge variant="secondary">Bientôt</Badge>
      </div>
      <div className="space-y-4 px-4 py-4 text-[15px]">
        {children && <div className="text-foreground/85 [&>*+*]:mt-2">{children}</div>}
        {tasks && tasks.length > 0 && (
          <ol className="space-y-2">
            {tasks.map((task, i) => (
              <li key={i} className="flex gap-3">
                <span className="flex size-5 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold text-muted-foreground">
                  {i + 1}
                </span>
                <span>{task}</span>
              </li>
            ))}
          </ol>
        )}
        <Button disabled className="w-full sm:w-auto">
          <Lock data-icon="inline-start" />
          Lancer l&apos;environnement
        </Button>
      </div>
    </div>
  );
}
