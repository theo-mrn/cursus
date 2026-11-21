import { Clapperboard } from "lucide-react";

/**
 * Lecteur vidéo. `src` pointe vers un fichier de /public (ex: /videos/pods.mp4)
 * ou une URL. Sans `src`, on affiche un emplacement réservé : les vidéos seront
 * générées par IA dans une phase ultérieure.
 */
export function Video({ src, title, poster }: { src?: string; title?: string; poster?: string }) {
  if (!src) {
    return (
      <div className="flex aspect-video w-full flex-col items-center justify-center gap-3 rounded-xl border border-dashed bg-muted/40 text-center">
        <div className="flex size-12 items-center justify-center rounded-full bg-primary/10">
          <Clapperboard className="size-5 text-primary" />
        </div>
        <div>
          <p className="font-medium">{title ?? "Vidéo de la leçon"}</p>
          <p className="text-sm text-muted-foreground">Vidéo en préparation, elle apparaîtra ici.</p>
        </div>
      </div>
    );
  }
  return (
    <figure className="overflow-hidden rounded-xl border bg-black">
      <video className="aspect-video w-full" src={src} poster={poster} controls preload="metadata">
        Ton navigateur ne supporte pas la lecture vidéo.
      </video>
      {title && <figcaption className="bg-card px-4 py-2 text-sm text-muted-foreground">{title}</figcaption>}
    </figure>
  );
}
