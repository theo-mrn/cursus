import { Fragment } from "react";
import Link from "next/link";
import { BrandMark } from "@/components/shell/brand";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { AssistantButton } from "./assistant-button";
import { OutlineButton } from "./outline-button";

export type Crumb = { label: string; href?: string };

/**
 * Barre du lecteur, commune à toutes les étapes (leçon, vidéo, quiz, lab) et aux playgrounds :
 * titre (et fil d'Ariane éventuel), « Terminer » si besoin, assistant.
 * `progress` : une fine ligne de progression du cours, posée sur le bord bas de la barre.
 * `outlineMobileOnly` : le programme est déjà affiché à gauche sur grand écran (leçons).
 */
export function AppBar({
  crumbs = [],
  title,
  progress,
  outline,
  outlineMobileOnly,
  leading,
  complete,
  actions,
  hideBrandOnDesktop,
}: {
  crumbs?: Crumb[];
  title: string;
  progress?: React.ReactNode;
  outline?: React.ReactNode;
  outlineMobileOnly?: boolean;
  /** Contrôle placé à gauche du titre (ex. bouton pour réduire le programme). */
  leading?: React.ReactNode;
  /** Bouton « Terminer » de l'étape. */
  complete?: React.ReactNode;
  /** Actions supplémentaires placées à côté du bouton Assistant. */
  actions?: React.ReactNode;
  /** Masque la marque et le séparateur sur grand écran quand la barre latérale du cours est déjà visible. */
  hideBrandOnDesktop?: boolean;
}) {
  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b bg-background px-3 sm:gap-3 sm:px-5">
      <Link href="/" aria-label="Retour à mon espace" className={cn("flex shrink-0 rounded-md p-1 text-foreground", hideBrandOnDesktop && "lg:hidden")}>
        <BrandMark />
      </Link>
      <Separator orientation="vertical" className={cn("my-auto h-5", hideBrandOnDesktop && "lg:hidden")} />
      {outline && <OutlineButton className={outlineMobileOnly ? "lg:hidden" : undefined}>{outline}</OutlineButton>}
      {leading}

      <Breadcrumb className="min-w-0 flex-1">
        <BreadcrumbList className="flex-nowrap">
          {crumbs.map((c, i) => (
            <Fragment key={c.label}>
              <BreadcrumbItem className={cn("shrink-0", i < crumbs.length - 1 ? "hidden md:inline-flex" : "hidden sm:inline-flex")}>
                {c.href ? <BreadcrumbLink render={<Link href={c.href} />}>{c.label}</BreadcrumbLink> : c.label}
              </BreadcrumbItem>
              <BreadcrumbSeparator className={i < crumbs.length - 1 ? "hidden md:block" : "hidden sm:block"} />
            </Fragment>
          ))}
          <BreadcrumbItem className="min-w-0">
            <BreadcrumbPage className="truncate font-medium">{title}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      {complete}
      <div className="flex shrink-0 items-center gap-2">
        {actions}
        <AssistantButton />
      </div>
      {progress}
    </header>
  );
}
