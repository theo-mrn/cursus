"use client";

import { useEffect, useState } from "react";
import type { LabEnvironment } from "@cursus/content";
import { Check, Circle, CircleAlert, Loader2, LogIn, PowerOff, ServerCrash, X } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/cursus-badge";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Progress } from "@/components/ui/progress";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ENVIRONMENTS } from "@/lib/environments";
import { formatClock } from "@/lib/format";
import type { SandboxSession } from "@/lib/sandbox";
import { cn } from "@/lib/utils";
import type { Phase } from "./use-sandbox-session";

const STATUS: Record<Phase, { label: string; tone: "neutral" | "amber" | "success" | "danger" }> = {
  starting: { label: "Connexion…", tone: "neutral" },
  provisioning: { label: "Démarrage…", tone: "amber" },
  ready: { label: "Connecté", tone: "success" },
  error: { label: "Erreur", tone: "danger" },
  unreachable: { label: "Service indisponible", tone: "danger" },
  "signed-out": { label: "Connexion expirée", tone: "danger" },
  stopped: { label: "Arrêté", tone: "neutral" },
};

export function StatusLabel({ phase, expiresAt }: { phase: Phase; expiresAt?: string }) {
  // Minuteur local : seul ce libellé se met à jour chaque seconde.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!expiresAt) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [expiresAt]);
  const remaining = expiresAt ? new Date(expiresAt).getTime() - now : null;
  const { label, tone } = STATUS[phase];

  if (remaining === null) {
    return (
      <Badge tone={tone} dot className="ml-auto shrink-0">
        {label}
      </Badge>
    );
  }
  return (
    <Tooltip>
      <TooltipTrigger render={<span className="ml-auto inline-flex shrink-0" />}>
        <Badge tone={tone} dot className="font-mono tabular-nums" aria-label={`${label} · ${formatClock(remaining)}`}>
          {formatClock(remaining)}
        </Badge>
      </TooltipTrigger>
      <TooltipContent>{label} · arrêt automatique dans {formatClock(remaining)}</TooltipContent>
    </Tooltip>
  );
}

/** Temps écoulé depuis la demande : un démarrage de trois minutes doit se voir avancer. */
function Elapsed({ since }: { since: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  return <span className="font-mono text-xs text-muted-foreground tabular-nums">{formatClock(now - new Date(since).getTime())}</span>;
}

function StepIcon({ state }: { state: string }) {
  if (state === "done") return <Check className="size-4 text-success" />;
  if (state === "running") return <Loader2 className="size-4 animate-spin text-primary" />;
  if (state === "error") return <X className="size-4 text-destructive" />;
  return <Circle className="size-4 text-muted-foreground/50" />;
}

export function EnvironmentState({ environment, phase, session, error, onRetry }: { environment: LabEnvironment; phase: Phase; session: SandboxSession | null; error: string | null; onRetry: () => void }) {
  if (phase === "signed-out") {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <LogIn />
          </EmptyMedia>
          <EmptyTitle>Ta connexion au site a expiré</EmptyTitle>
          <EmptyDescription>Recharge la page pour t&apos;identifier de nouveau : tu reviendras ici.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button onClick={() => window.location.reload()}>Recharger la page</Button>
        </EmptyContent>
      </Empty>
    );
  }
  if (phase === "unreachable") {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ServerCrash />
          </EmptyMedia>
          <EmptyTitle>Le service des labs ne répond pas</EmptyTitle>
          {process.env.NODE_ENV === "development" ? (
            <EmptyDescription>
              Lance <code className="font-mono text-foreground">pnpm dev</code> à la racine du projet et vérifie que Docker tourne.
            </EmptyDescription>
          ) : (
            <EmptyDescription>Vérifie ta connexion à Internet, puis réessaie. Après une mise à jour du site, le service met environ une minute à revenir.</EmptyDescription>
          )}
        </EmptyHeader>
        <EmptyContent>
          <Button variant="outline" onClick={onRetry}>
            Réessayer
          </Button>
        </EmptyContent>
      </Empty>
    );
  }
  if (phase === "stopped") {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <PowerOff />
          </EmptyMedia>
          <EmptyTitle>Environnement arrêté</EmptyTitle>
          <EmptyDescription>Tes réponses validées sont conservées.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button onClick={onRetry}>Relancer l&apos;environnement</Button>
        </EmptyContent>
      </Empty>
    );
  }
  const info = ENVIRONMENTS[environment];
  const steps = session?.steps ?? [];
  const done = steps.filter((s) => s.state === "done").length;
  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="flex items-baseline justify-between gap-3">
          Préparation de {info.yours}
          {session && phase === "provisioning" && <Elapsed since={session.createdAt} />}
        </CardTitle>
        <CardDescription>{info.startup}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <Progress value={steps.length ? (done / steps.length) * 100 : null} aria-label="Avancement du démarrage" />
        <ol className="flex flex-col gap-2 text-sm">
          {steps.map((s) => (
            <li key={s.id} className="flex items-center gap-2.5">
              <StepIcon state={s.state} />
              <span className={cn(s.state === "pending" ? "text-muted-foreground" : "text-foreground")}>{s.label}</span>
            </li>
          ))}
          {steps.length === 0 && (
            <li className="flex items-center gap-2.5 text-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
              Connexion au service…
            </li>
          )}
        </ol>
        {phase === "error" && (
          <Alert variant="destructive">
            <CircleAlert />
            <AlertTitle>L&apos;environnement n&apos;a pas pu démarrer</AlertTitle>
            <AlertDescription className="flex flex-col items-start gap-3">
              <span>{error}</span>
              <Button variant="outline" size="sm" onClick={onRetry}>
                Réessayer
              </Button>
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}
