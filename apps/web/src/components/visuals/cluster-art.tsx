import { Fragment } from "react";
import { Check } from "lucide-react";

/** Mini-anneau de progression vectoriel (0–100). */
export function ProgressRing({ value, size = 34 }: { value: number; size?: number }) {
  const pct = Math.max(0, Math.min(100, value));
  const stroke = 3;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (pct / 100) * circumference;

  return (
    <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }} aria-hidden>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="rgba(255,255,255,0.09)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={pct >= 100 ? "#34d399" : "#ffb224"}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
        />
      </svg>
      <span className="absolute font-mono text-[9px] font-semibold text-foreground tabular-nums">{Math.round(pct)}%</span>
    </div>
  );
}

/** Cercle de progression compact pour un chapitre (check vert quand terminé, anneau ambre sinon). `done` absent : progression pas encore connue. */
export function ChapterProgressCircle({ done: known, total }: { done?: number; total: number }) {
  const done = known ?? 0;
  const complete = total > 0 && done >= total;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  const size = 30;
  const stroke = 2.5;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (pct / 100) * circumference;

  if (complete) {
    return (
      <span
        aria-label="Chapitre terminé"
        className="grid size-[30px] shrink-0 place-items-center rounded-full bg-success text-[#071a11]"
      >
        <Check className="size-3.5" strokeWidth={2.5} />
      </span>
    );
  }

  return (
    <span
      className="relative grid size-[30px] shrink-0 place-items-center"
      aria-label={known === undefined ? "Progression en cours de chargement" : `${pct} % terminé`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth={stroke} />
        {pct > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#ffb224"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
          />
        )}
      </svg>
      <span className={pct > 0 ? "absolute font-mono text-[9px] font-medium text-foreground tabular-nums" : "absolute font-mono text-[9px] font-medium text-muted-foreground tabular-nums"}>
        {known !== undefined && `${pct}%`}
      </span>
    </span>
  );
}

/** Schéma de topologie réel pour les Playgrounds : 1 ou N nœuds, ou une chaîne de machines (Wazuh). */
export function TopologyDiagram({ nodes, chain = false }: { nodes: string[]; chain?: boolean }) {
  if (chain) {
    // Sens de circulation des événements : de la machine surveillée vers le stockage.
    return (
      <div className="flex items-center justify-center rounded-xl border border-white/[0.07] bg-background px-4 py-5">
        {[...nodes].reverse().map((node, i) => (
          <Fragment key={node}>
            {i > 0 && (
              <svg viewBox="0 0 28 36" fill="none" className="h-9 w-7 shrink-0" aria-hidden>
                <line x1="0" y1="18" x2="28" y2="18" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
                <circle cx="14" cy="18" r="2.2" fill="#ffb224" />
              </svg>
            )}
            <span className="rounded-lg border border-white/12 bg-card px-2.5 py-2 font-mono text-xs text-foreground/90">{node}</span>
          </Fragment>
        ))}
      </div>
    );
  }

  const control = nodes[0] ?? "controlplane";
  const workers = nodes.slice(1);

  return (
    <div className="flex items-center justify-center rounded-xl border border-white/[0.07] bg-background px-4 py-5">
      {workers.length === 0 ? (
        <div className="flex flex-col items-center gap-2">
          <div className="flex items-center gap-2.5 rounded-lg border border-primary/40 bg-card px-4 py-2.5">
            <span className="size-2 rounded-sm bg-primary" aria-hidden />
            <span className="font-mono text-xs font-medium text-foreground">{control}</span>
          </div>
          <span className="font-mono text-[10px] text-muted-foreground">control plane · workloads</span>
        </div>
      ) : (
        <div className="flex w-full max-w-sm items-center justify-between gap-2">
          <div className="flex shrink-0 items-center gap-2 rounded-lg border border-primary/40 bg-card px-3 py-2">
            <span className="size-2 rounded-sm bg-primary" aria-hidden />
            <span className="font-mono text-xs font-medium text-foreground">{control}</span>
          </div>

          {workers.length === 1 ? (
            <svg viewBox="0 0 56 36" fill="none" className="h-9 w-14 shrink-0" aria-hidden>
              <line x1="0" y1="18" x2="56" y2="18" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
              <circle cx="28" cy="18" r="2.2" fill="#ffb224" />
            </svg>
          ) : (
            <svg viewBox="0 0 64 72" fill="none" className="h-[72px] w-14 shrink-0" aria-hidden>
              <line x1="0" y1="36" x2="28" y2="36" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
              <line x1="28" y1="16" x2="28" y2="56" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
              <line x1="28" y1="16" x2="64" y2="16" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
              <line x1="28" y1="56" x2="64" y2="56" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
              <circle cx="28" cy="36" r="2.2" fill="#ffb224" />
            </svg>
          )}

          <div className="flex shrink-0 flex-col gap-2">
            {workers.map((worker) => (
              <div key={worker} className="flex items-center gap-2 rounded-lg border border-white/12 bg-card px-3 py-1.5">
                <span className="size-1.5 rounded-full bg-success" aria-hidden />
                <span className="font-mono text-xs text-foreground/90">{worker}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
