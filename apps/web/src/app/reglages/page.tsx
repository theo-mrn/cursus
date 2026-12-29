import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { sql } from "drizzle-orm";
import { CircleCheck, CircleX, Download } from "lucide-react";
import { Page, PageHeading, SectionTitle } from "@/components/shell/page";
import { ResetProgress, StopLabs } from "@/components/settings/settings-controls";
import { buttonVariants } from "@/components/ui/button";
import { Kbd, KbdGroup } from "@/components/ui/kbd";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table";
import { db } from "@/db";
import { getTracks } from "@/lib/content/loader";
import { SANDBOX_URL } from "@/lib/sandbox";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Réglages" };

const SHORTCUTS: { keys: string[]; label: string }[] = [
  { keys: ["⌘", "K"], label: "Rechercher une leçon ou un lab" },
  { keys: ["⌘", "J"], label: "Ouvrir l'assistant" },
  { keys: ["⌘", "↵"], label: "Vérifier la question en cours (lab)" },
  { keys: ["⌘", "S"], label: "Enregistrer le fichier (éditeur VS Code d'un lab)" },
  { keys: ["1", "…", "9"], label: "Choisir une réponse (quiz)" },
  { keys: ["↵"], label: "Valider, puis question suivante (quiz)" },
];

function StatusRow({ label, ok, detail, command }: { label: string; ok: boolean; detail: string; command?: string }) {
  const Icon = ok ? CircleCheck : CircleX;
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3.5 text-sm">
      <span className="text-foreground">{label}</span>
      <span className="flex items-center gap-2 text-muted-foreground">
        <Icon className={ok ? "size-4 text-success" : "size-4 text-destructive"} />
        <span>{detail}</span>
        {command && <code className="rounded-md border border-white/[0.08] bg-white/[0.04] px-1.5 py-0.5 font-mono text-xs text-foreground">{command}</code>}
      </span>
    </li>
  );
}

async function Environment() {
  await connection();
  const [dbOk, sandbox] = await Promise.all([
    db
      .execute(sql`select 1`)
      .then(() => true)
      .catch(() => false),
    fetch(`${SANDBOX_URL}/health`, { cache: "no-store", signal: AbortSignal.timeout(2000) })
      .then((r) => r.json() as Promise<{ ok: boolean; docker: boolean; sessions: number }>)
      .catch(() => null),
  ]);
  const running = sandbox?.sessions ?? 0;
  return (
    <div className="flex flex-col gap-5">
      <ul className="divide-y divide-white/[0.06] border-y border-white/[0.08]">
        <StatusRow label="Base de données (progression)" ok={dbOk} detail={dbOk ? "En ligne" : "Injoignable"} command={dbOk ? undefined : "pnpm db:up"} />
        <StatusRow label="Service des labs" ok={!!sandbox} detail={sandbox ? "En ligne" : "Injoignable"} command={sandbox ? undefined : "pnpm dev:sandbox"} />
        {sandbox && <StatusRow label="Docker" ok={sandbox.docker} detail={sandbox.docker ? "Disponible" : "Indisponible : lance Docker Desktop"} />}
        {sandbox && <StatusRow label="Labs en cours" ok detail={`${running} cluster${running > 1 ? "s" : ""}`} />}
      </ul>
      {sandbox && <StopLabs running={running} />}
    </div>
  );
}

export default function SettingsPage() {
  const tracks = getTracks().map((t) => ({ slug: t.slug, title: t.title }));
  return (
    <Page className="max-w-4xl">
      <PageHeading title="Réglages" description="Sauvegarde de ta progression et état de l'environnement local." />

      <section className="flex flex-col gap-4">
        <SectionTitle title="Mes données" />
        <div className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
          <div className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-1">
              <h3 className="text-sm font-medium text-foreground">Exporter la progression</h3>
              <p className="text-sm text-muted-foreground">Leçons, quiz, labs, série et notes dans un fichier JSON.</p>
            </div>
            <a href="/api/export" download className={cn(buttonVariants({ variant: "outline" }), "shrink-0 rounded-full")}>
              <Download data-icon="inline-start" />
              Télécharger JSON
            </a>
          </div>
          <div className="flex flex-col gap-4 py-5">
            <div className="flex flex-col gap-1">
              <h3 className="text-sm font-medium text-foreground">Remettre à zéro</h3>
              <p className="text-sm text-muted-foreground">Pour recommencer un parcours ou toute la progression.</p>
            </div>
            <ResetProgress tracks={tracks} />
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <SectionTitle title="Environnement local" />
        <p className="text-sm text-muted-foreground">Tout tourne sur ta machine : Postgres pour la progression, Docker pour les clusters des labs.</p>
        <Suspense fallback={<Skeleton className="h-40 rounded-xl" />}>
          <Environment />
        </Suspense>
      </section>

      <section className="flex flex-col gap-4">
        <SectionTitle title="Raccourcis clavier" />
        <div className="overflow-hidden border-y border-white/[0.08]">
          <Table>
            <TableBody>
              {SHORTCUTS.map((s) => (
                <TableRow key={s.label} className="border-white/[0.06] hover:bg-transparent">
                  <TableCell className="px-0 py-3 whitespace-normal text-foreground">{s.label}</TableCell>
                  <TableCell className="px-0 py-3 text-right">
                    <KbdGroup>
                      {s.keys.map((k, i) => (
                        <Kbd key={i}>{k}</Kbd>
                      ))}
                    </KbdGroup>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </section>
    </Page>
  );
}
