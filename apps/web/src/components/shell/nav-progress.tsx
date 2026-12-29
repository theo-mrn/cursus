"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

/**
 * Fine barre ambre en haut de l'écran, entre le clic sur un lien et l'arrivée de la page.
 * Elle n'apparaît qu'après un court délai (voir `nav-progress` dans globals.css) : une page
 * instantanée ne la montre pas.
 */
export function NavProgress() {
  const pathname = usePathname();
  /** Page quittée ; la barre reste tant qu'on y est encore. */
  const [leaving, setLeaving] = useState<string | null>(null);
  if (leaving !== null && leaving !== pathname) setLeaving(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = e.target instanceof Element ? e.target.closest("a") : null;
      if (!link?.href || (link.target && link.target !== "_self") || link.hasAttribute("download")) return;
      const url = new URL(link.href);
      if (url.origin !== location.origin || url.pathname === location.pathname || url.pathname.startsWith("/api/")) return;
      setLeaving(location.pathname);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  // Navigation abandonnée (réseau coupé…) : la barre ne reste pas indéfiniment.
  useEffect(() => {
    if (leaving === null) return;
    const t = setTimeout(() => setLeaving(null), 20_000);
    return () => clearTimeout(t);
  }, [leaving]);

  if (leaving === null) return null;
  return (
    <div role="progressbar" aria-label="Chargement de la page" className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-0.5">
      <div className="nav-progress h-full bg-primary" />
    </div>
  );
}
