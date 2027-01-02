"use client";

import { usePathname } from "next/navigation";
import { useNumberPref } from "@/lib/prefs";
import { cn } from "@/lib/utils";

/** Programme ouvert (1) ou replié (0) : partagé entre la colonne et son bouton, dans la barre du lecteur. */
export const useSidebarPref = () => useNumberPref("lesson-sidebar", 1, 0, 1);

/** Colonne du programme. Masquée (sans être démontée) si elle est repliée, et dans les labs, qui prennent tout l'écran. */
export function ReaderSidebar({ labHrefs, children }: { labHrefs: string[]; children: React.ReactNode }) {
  const pathname = usePathname();
  const [open] = useSidebarPref();
  const visible = open === 1 && !labHrefs.includes(pathname);
  return <aside className={cn("hidden w-76 shrink-0 flex-col border-r border-white/[0.08] bg-sidebar", visible && "lg:flex")}>{children}</aside>;
}
