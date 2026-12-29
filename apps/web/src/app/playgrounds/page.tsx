import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ContainerIcon } from "@/components/icons/cursus-icons";
import { Page, PageHeading } from "@/components/shell/page";
import { TopologyDiagram } from "@/components/visuals/cluster-art";
import { getPlaygrounds } from "@/lib/content/labs";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Playgrounds" };

/** Environnements libres : un cluster et un terminal, sans questions. */
export default function PlaygroundsPage() {
  const playgrounds = getPlaygrounds();
  return (
    <Page>
      <PageHeading
        title="Playgrounds"
        description="Un cluster libre, sans exercice ni vérification. Pour tester une commande ou reproduire un comportement."
      />
      <div className="grid gap-5 lg:grid-cols-3">
        {playgrounds.map((p, index) => (
          <article
            key={p.id}
            className="surface-bevel relative flex flex-col justify-between gap-6 overflow-hidden rounded-2xl border border-white/10 bg-card p-6 transition-[transform,border-color] duration-150 hover:-translate-y-0.5 hover:border-white/20"
          >
            {index === 0 && (
              <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/70 to-transparent" />
            )}
            <div className="flex flex-col gap-5">
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground tabular-nums">
                  <ContainerIcon className="size-4 text-muted-foreground" />
                  {p.nodes.length} nœud{p.nodes.length > 1 ? "s" : ""}
                </span>
                <span className="font-mono text-xs text-muted-foreground">v1.36 (kubeadm)</span>
              </div>

              <div className="flex flex-col gap-1.5">
                <h2 className="text-lg font-semibold tracking-tight text-foreground">{p.title}</h2>
                <p className="text-sm leading-relaxed text-muted-foreground">{p.description}</p>
              </div>

              <TopologyDiagram nodes={p.nodes} />

              <dl className="divide-y divide-white/[0.06] border-y border-white/[0.06] text-xs">
                <div className="flex items-center justify-between gap-4 py-2.5">
                  <dt className="text-muted-foreground">Outils préinstallés</dt>
                  <dd className="font-mono text-foreground/90">kubectl, vim, bash</dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-2.5">
                  <dt className="text-muted-foreground">Expiration</dt>
                  <dd className="font-mono text-foreground/90">30 min d&apos;inactivité</dd>
                </div>
              </dl>
            </div>

            <div>
              <Link
                href={p.href}
                className={cn(
                  "group/cta inline-flex h-10 w-full items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition-[background-color,transform] active:scale-[0.98] sm:w-auto",
                  index === 0 ? "cta-amber hover:bg-[#ffc043]" : "bg-foreground text-background hover:bg-foreground/90",
                )}
              >
                Ouvrir le terminal
                <ArrowRight className="size-4 transition-transform group-hover/cta:translate-x-0.5" />
              </Link>
            </div>
          </article>
        ))}
      </div>
    </Page>
  );
}
