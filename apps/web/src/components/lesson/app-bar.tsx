import { Fragment } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { BrandMark } from "@/components/shell/brand";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { AssistantButton } from "./assistant-button";
import { OutlineButton } from "./outline-button";

type StepLink = { href: string; title: string };
export type Crumb = { label: string; href?: string };

function StepArrow({ link, dir }: { link?: StepLink; dir: "prev" | "next" }) {
  const Icon = dir === "prev" ? ChevronLeft : ChevronRight;
  const label = dir === "prev" ? "Étape précédente" : "Étape suivante";
  const cls = cn(buttonVariants({ variant: "ghost", size: "icon-sm" }), "rounded-md");
  if (!link)
    return (
      <span aria-hidden className={cn(cls, "pointer-events-none opacity-30")}>
        <Icon />
      </span>
    );
  return (
    <Link href={link.href} prefetch aria-label={`${label} : ${link.title}`} title={link.title} className={cls}>
      <Icon />
    </Link>
  );
}

/**
 * Barre du lecteur, commune à toutes les étapes (leçon, vidéo, quiz, lab) et aux playgrounds :
 * fil d'Ariane sur une ligne, navigation entre étapes, « Terminer », assistant.
 * `progress` : une fine ligne de progression du cours, posée sur le bord bas de la barre.
 * `outlineMobileOnly` : le programme est déjà affiché à gauche sur grand écran (leçons).
 */
export function AppBar({
  crumbs,
  title,
  step,
  progress,
  outline,
  outlineMobileOnly,
  complete,
}: {
  crumbs: Crumb[];
  title: string;
  step?: { index: number; total: number; prev?: StepLink; next?: StepLink };
  progress?: React.ReactNode;
  outline?: React.ReactNode;
  outlineMobileOnly?: boolean;
  /** Bouton « Terminer » de l'étape. */
  complete?: React.ReactNode;
}) {
  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b bg-background/95 px-3 backdrop-blur sm:gap-3 sm:px-4">
      <Link href="/" aria-label="Retour à mon espace" className="flex shrink-0 rounded-md p-1 text-foreground">
        <BrandMark />
      </Link>
      <Separator orientation="vertical" className="my-auto h-5" />
      {outline && <OutlineButton className={outlineMobileOnly ? "lg:hidden" : undefined}>{outline}</OutlineButton>}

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

      {step && (
        <nav aria-label="Étapes du cours" className="flex shrink-0 items-center rounded-lg border p-0.5">
          <StepArrow link={step.prev} dir="prev" />
          <span className="hidden min-w-14 px-1 text-center text-xs text-muted-foreground tabular-nums sm:inline">
            {step.index + 1} / {step.total}
          </span>
          <StepArrow link={step.next} dir="next" />
        </nav>
      )}
      {complete}
      <div className="flex shrink-0 items-center gap-1">
        <AssistantButton />
      </div>
      {progress}
    </header>
  );
}
