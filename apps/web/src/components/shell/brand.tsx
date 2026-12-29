import { siteConfig } from "@/lib/site";
import { cn } from "@/lib/utils";

/* Logo Cursus (design system, « monogramme crochet ») : fichiers SVG utilisés
   tels quels. Symbole seul = tracé de cursus-mark-dark.svg (crochet en
   currentColor, carré ambre), 16px minimum. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn("size-7 text-foreground", className)}>
      <path d="M49 10H23a8 8 0 0 0-8 8v28a8 8 0 0 0 8 8h26" fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round" />
      <rect x="39" y="26" width="12" height="12" rx="2" fill="var(--amber)" />
    </svg>
  );
}

export function BrandLogo({ className }: { className?: string }) {
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/cursus-wordmark-dark.svg" alt={siteConfig.name} width={83} height={24} className={cn("h-6 w-auto", className)} />
    </>
  );
}
