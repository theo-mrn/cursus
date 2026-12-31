"use client";

import { useState } from "react";
import { PanelLoader } from "@/components/loading/skeletons";
import { dashboardUrl } from "@/lib/sandbox";

/**
 * Onglet « Dashboard » : le vrai dashboard Wazuh du lab, déjà connecté (apps/sandbox/src/dashboard.ts).
 * Chargé à la première ouverture, puis gardé : la recherche en cours survit à un passage par le terminal.
 */
export function DashboardPanel({ path, active }: { path: string; active: boolean }) {
  const [opened, setOpened] = useState(active);
  const [loaded, setLoaded] = useState(false);
  if (active && !opened) setOpened(true);
  if (!opened) return null;
  return (
    <>
      <iframe
        src={dashboardUrl(path)}
        title="Dashboard Wazuh"
        allow="clipboard-read; clipboard-write; fullscreen"
        onLoad={() => setLoaded(true)}
        className="absolute inset-0 size-full border-0 bg-white"
      />
      {!loaded && <PanelLoader label="Chargement du dashboard…" />}
    </>
  );
}
