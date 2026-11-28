import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, FlaskConical } from "lucide-react";
import { LabStatusBadge } from "@/components/lab/lab-status";
import { Page, PageHeading } from "@/components/shell/page";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "@/components/ui/item";
import { getLabs } from "@/lib/content/labs";

export const metadata: Metadata = { title: "Labs" };

export default function LabsPage() {
  const labs = getLabs();
  return (
    <Page>
      <PageHeading title="Labs" description="Un vrai cluster Kubernetes par exercice, prêt en une vingtaine de secondes. Chaque étape est vérifiée automatiquement." />
      <ItemGroup className="gap-2">
        {labs.map((lab) => (
          <Item key={lab.id} variant="outline" render={<Link href={lab.href} />} className="bg-card px-4 py-3.5">
            <ItemMedia variant="icon" className="size-9 rounded-lg bg-muted text-muted-foreground">
              <FlaskConical />
            </ItemMedia>
            <ItemContent className="min-w-0">
              <ItemTitle className="text-base">{lab.title}</ItemTitle>
              <ItemDescription>
                {lab.tasks.length} questions · {1 + lab.workers} nœud{lab.workers ? "s" : ""}
                {lab.lesson ? ` · ${lab.lesson.trackSlug}/${lab.lesson.moduleSlug}` : ""}
              </ItemDescription>
            </ItemContent>
            <ItemActions>
              <Suspense fallback={null}>
                <LabStatusBadge id={lab.id} total={lab.tasks.length} todo />
              </Suspense>
              <span className="hidden items-center gap-1 text-sm font-medium text-muted-foreground transition-colors group-hover/item:text-foreground sm:inline-flex">
                Lancer
                <ArrowRight className="size-4" />
              </span>
            </ItemActions>
          </Item>
        ))}
      </ItemGroup>
    </Page>
  );
}
