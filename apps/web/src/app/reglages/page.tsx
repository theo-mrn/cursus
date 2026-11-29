import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { sql } from "drizzle-orm";
import { CircleCheck, CircleX, Download } from "lucide-react";
import { Page, PageHeading, SectionTitle } from "@/components/shell/page";
import { ResetProgress, StopLabs } from "@/components/settings/settings-controls";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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

function SettingsCard({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function StatusRow({ label, ok, detail, command }: { label: string; ok: boolean; detail: string; command?: string }) {
  const Icon = ok ? CircleCheck : CircleX;
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 first:pt-0 last:pb-0">
      <span>{label}</span>
      <span className="flex items-center gap-1.5 text-muted-foreground">
        <Icon className={ok ? "size-4 text-success" : "size-4 text-destructive"} />
        {detail}
        {command && <code className="rounded-sm bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">{command}</code>}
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
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col divide-y">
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
    <Page className="max-w-[880px]">
      <PageHeading title="Réglages" description="Sauvegarde de ta progression et état de l'environnement local." />

      <section className="flex flex-col gap-4">
        <SectionTitle title="Mes données" />
        <SettingsCard title="Exporter" description="Toute ta progression (leçons, quiz, labs, série, notes) dans un fichier JSON.">
          <a href="/api/export" download className={cn(buttonVariants({ variant: "outline" }))}>
            <Download data-icon="inline-start" />
            Télécharger cursus-progression.json
          </a>
        </SettingsCard>
        <SettingsCard title="Remettre à zéro" description="Pour refaire un cours depuis le début.">
          <ResetProgress tracks={tracks} />
        </SettingsCard>
      </section>

      <section className="flex flex-col gap-4">
        <SectionTitle title="Environnement" />
        <SettingsCard title="Services locaux" description="Tout tourne sur ta machine : Postgres pour la progression, Docker pour les clusters des labs.">
          <Suspense fallback={<Skeleton className="h-40 rounded-lg" />}>
            <Environment />
          </Suspense>
        </SettingsCard>
      </section>

      <section className="flex flex-col gap-4">
        <SectionTitle title="Raccourcis clavier" />
        <Card className="py-0">
          <Table>
            <TableBody>
              {SHORTCUTS.map((s) => (
                <TableRow key={s.label} className="hover:bg-transparent">
                  <TableCell className="px-4 py-3 whitespace-normal">{s.label}</TableCell>
                  <TableCell className="px-4 py-3 text-right">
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
        </Card>
      </section>
    </Page>
  );
}
