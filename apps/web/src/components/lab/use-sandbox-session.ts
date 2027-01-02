"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PUBLIC_SANDBOX_URL, sandboxApi, sandboxFetch, SignedOutError, type SandboxSession } from "@/lib/sandbox";

/** Signe de vie envoyé au service tant que la page du lab est ouverte (bail côté service : 2 min 30). */
const HEARTBEAT_MS = 20_000;

/**
 * « Je pars » : le service détruit le lab après un court délai, sauf si la page revient (rechargement).
 * sendBeacon part même pendant la fermeture de l'onglet ; sinon fetch keepalive (navigation interne).
 */
function release(id: string) {
  const url = `${PUBLIC_SANDBOX_URL}/sessions/${id}/release`;
  if (typeof navigator !== "undefined" && navigator.sendBeacon?.(url)) return;
  void fetch(url, { method: "POST", keepalive: true }).catch(() => {});
}

export type Phase = "starting" | "provisioning" | "ready" | "error" | "unreachable" | "signed-out" | "stopped";

/**
 * Session de lab côté navigateur : création (ou reprise) auprès du service sandbox,
 * suivi de l'état (chaque seconde pendant le démarrage, puis chaque minute pour
 * l'échéance), arrêt. Un compteur de génération ignore les réponses d'une ancienne connexion.
 *
 * Pour qu'aucun cluster ne tourne une fois la page quittée, plusieurs filets :
 * - signe de vie toutes les 20 s : sans lui (onglet fermé, plantage, réseau coupé, veille),
 *   le service détruit le lab au bout de 2 min 30 ;
 * - départ signalé au démontage (navigation, « Terminer », étape suivante) et à `pagehide`
 *   (fermeture d'onglet, rechargement, autre site) : destruction après 15 s sauf retour ;
 * - « Arrêter » détruit tout de suite. Côté service s'ajoutent l'inactivité (30 min), la durée
 *   max (3 h), l'arrêt du service et un chien de garde Docker indépendant.
 */
export function useSandboxSession(labId: string) {
  const [phase, setPhase] = useState<Phase>("starting");
  const [session, setSession] = useState<SandboxSession | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [readyAt, setReadyAt] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const generation = useRef(0);
  /** Session suivie (pour le signe de vie et le départ, hors du cycle de rendu). */
  const sessionId = useRef<string | null>(null);

  const stopPolling = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }, []);

  const track = useCallback((s: SandboxSession) => {
    sessionId.current = s.id;
    setSession(s);
    setPhase(s.status);
    setError(s.error ?? null);
    if (s.status === "ready") setReadyAt((t) => t ?? Date.now());
  }, []);

  const connect = useCallback(() => {
    stopPolling();
    const gen = ++generation.current;
    const schedule = (id: string, status: SandboxSession["status"]) => {
      timer.current = setTimeout(
        async () => {
          try {
            const next = await sandboxApi<SandboxSession>(`/sessions/${id}`);
            if (gen !== generation.current) return;
            track(next);
            schedule(id, next.status);
          } catch (e) {
            if (gen === generation.current) setPhase(e instanceof SignedOutError ? "signed-out" : "stopped");
          }
        },
        status === "provisioning" ? 1000 : 60_000,
      );
    };
    return sandboxApi<SandboxSession>("/sessions", { method: "POST", body: JSON.stringify({ labId }) }).then(
      (s) => {
        if (gen !== generation.current) return;
        track(s);
        schedule(s.id, s.status);
      },
      (e: Error & { status?: number }) => {
        if (gen !== generation.current) return;
        setPhase(e instanceof SignedOutError ? "signed-out" : e.status ? "error" : "unreachable");
        setError(e.message);
      },
    );
  }, [labId, stopPolling, track]);

  useEffect(() => {
    void connect();
    return () => {
      // Compteur volontairement partagé (pas un nœud DOM) : invalide la connexion en cours.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      generation.current++;
      stopPolling();
      // La page du lab est quittée (navigation, « Terminer », étape suivante) : départ signalé.
      if (sessionId.current) release(sessionId.current);
    };
  }, [connect, stopPolling]);

  // Signe de vie tant que la page est ouverte. Session inconnue du service : elle a été arrêtée.
  useEffect(() => {
    const beat = setInterval(() => {
      const id = sessionId.current;
      if (!id) return;
      sandboxFetch(`/sessions/${id}/heartbeat`, { method: "POST" })
        .then((res) => {
          if (res.status === 404 && sessionId.current === id) {
            sessionId.current = null;
            stopPolling();
            setPhase("stopped");
          }
        })
        .catch((e) => {
          if (e instanceof SignedOutError && sessionId.current === id) {
            stopPolling();
            setPhase("signed-out");
          }
        });
    }, HEARTBEAT_MS);
    return () => clearInterval(beat);
  }, [stopPolling]);

  // Fermeture d'onglet, rechargement, départ vers un autre site : départ signalé. Retour depuis le
  // cache de l'historique (page restaurée telle quelle) : on se reconnecte (reprise ou nouveau lab).
  useEffect(() => {
    const onHide = () => {
      if (sessionId.current) release(sessionId.current);
    };
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) void connect();
    };
    window.addEventListener("pagehide", onHide);
    window.addEventListener("pageshow", onShow);
    return () => {
      window.removeEventListener("pagehide", onHide);
      window.removeEventListener("pageshow", onShow);
    };
  }, [connect]);

  const remove = useCallback(async () => {
    stopPolling();
    const id = sessionId.current ?? session?.id;
    sessionId.current = null;
    if (id) await sandboxApi(`/sessions/${id}`, { method: "DELETE" }).catch(() => {});
  }, [session, stopPolling]);

  return {
    phase,
    session,
    error,
    readyAt,
    /** Relance la connexion (après une erreur). */
    restart() {
      setPhase("starting");
      void connect();
    },
    /** Arrête le lab et libère la mémoire. */
    async stop() {
      await remove();
      setSession(null);
      setPhase("stopped");
    },
    /** Détruit le lab puis en crée un neuf (`beforeReconnect` : remise à zéro côté page). */
    async recreate(beforeReconnect?: () => Promise<void> | void) {
      setPhase("starting");
      await remove();
      setReadyAt(null);
      await beforeReconnect?.();
      void connect();
    },
  };
}
