/** Identifiant d'une vidéo YouTube (watch?v=, youtu.be/, shorts/, embed/), sinon undefined. */
function youtubeId(src: string): string | undefined {
  const m = src.match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/);
  return m?.[1];
}

/**
 * Lecteur vidéo : un lien YouTube s'intègre, un .mp4 se lit directement.
 * Sans `src` : emplacement sur grille de points (vidéo à venir).
 * Les vidéos fabriquées par packages/video sont muettes (le texte est à l'image) et ont leur affiche (.jpg) à côté du .mp4.
 */
export function Video({ src, title, poster }: { src?: string; title?: string; poster?: string }) {
  if (!src) {
    return (
      <div className="surface-bevel rounded-2xl border border-white/10 bg-card p-2">
        <div className="relative grid aspect-video w-full place-items-center overflow-hidden rounded-xl border border-white/[0.06] bg-muted/40">
          <span className="grid size-14 place-items-center rounded-full bg-foreground text-background">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
              <path d="M8 5.5v13l11-6.5z" />
            </svg>
          </span>
          <span className="absolute bottom-3 left-3.5 font-mono text-[12px] text-muted-foreground">{title ? `${title.toLowerCase()} · ` : ""}vidéo en préparation</span>
        </div>
      </div>
    );
  }

  const youtube = youtubeId(src);
  if (youtube) {
    return (
      <figure className="surface-bevel rounded-2xl border border-white/10 bg-card p-2">
        <div className="overflow-hidden rounded-xl bg-black">
          <iframe
            className="aspect-video w-full"
            src={`https://www.youtube-nocookie.com/embed/${youtube}?rel=0`}
            title={title ?? "Vidéo YouTube"}
            allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>
      </figure>
    );
  }

  const generated = src.startsWith("/videos/") && src.endsWith(".mp4");
  return (
    <figure className="surface-bevel rounded-2xl border border-white/10 bg-card p-2">
      <div className="overflow-hidden rounded-xl bg-black">
        <video className="aspect-video w-full" src={src} poster={poster ?? (generated ? src.replace(/\.mp4$/, ".jpg") : undefined)} controls preload="metadata">
          Ton navigateur ne supporte pas la lecture vidéo.
        </video>
      </div>
    </figure>
  );
}
