import { DatabaseZap } from "lucide-react";

export function DbWarning() {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-warning/40 bg-warning/5 px-4 py-3 text-sm">
      <DatabaseZap className="mt-0.5 size-4 shrink-0 text-warning" />
      <div>
        <p className="font-medium">Progression indisponible</p>
        <p className="text-muted-foreground">
          La base de données ne répond pas. Lance <code className="rounded bg-muted px-1 font-mono text-xs">pnpm db:up</code> à la
          racine du projet : les cours restent consultables en attendant.
        </p>
      </div>
    </div>
  );
}
