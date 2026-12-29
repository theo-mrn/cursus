/**
 * Schéma récapitulatif, en fin de leçon. Image fabriquée par packages/video (pnpm schema:render)
 * à partir de content/cours/<cours>/schemas/<nom>.html, avec la charte des vidéos.
 * Un clic l'ouvre en grand.
 */
export function Schema({ src, alt, title = "En un schéma" }: { src: string; alt: string; title?: string }) {
  return (
    <figure className="surface-bevel rounded-2xl border border-white/10 bg-card p-2">
      <div className="flex items-center justify-between gap-3 px-2 pt-1 pb-2">
        <figcaption className="text-xs font-medium text-muted-foreground">{title}</figcaption>
        <a
          href={src}
          target="_blank"
          rel="noreferrer"
          className="text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          Agrandir ↗
        </a>
      </div>
      <a href={src} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl border border-white/[0.06] bg-background">
        {/* Image statique déjà à la bonne taille (2x) : pas besoin de next/image. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} className="block h-auto w-full" loading="lazy" />
      </a>
    </figure>
  );
}
