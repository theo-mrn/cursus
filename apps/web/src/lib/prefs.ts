"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * Petites préférences d'affichage par navigateur (largeur des panneaux, taille du
 * terminal…), gardées dans localStorage. Valeur par défaut au rendu serveur.
 */
const EVENT = "cursus:pref";

function read(key: string): number | null {
  try {
    const raw = localStorage.getItem(`cursus-${key}`);
    const n = raw === null ? NaN : Number(raw);
    return Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function useNumberPref(key: string, fallback: number, min: number, max: number) {
  const value = useSyncExternalStore(
    subscribe,
    () => read(key) ?? fallback,
    () => fallback,
  );
  const clamped = Math.min(max, Math.max(min, value));
  const set = useCallback(
    (next: number) => {
      try {
        localStorage.setItem(`cursus-${key}`, String(Math.min(max, Math.max(min, next))));
      } catch {}
      window.dispatchEvent(new Event(EVENT));
    },
    [key, min, max],
  );
  return [clamped, set] as const;
}
