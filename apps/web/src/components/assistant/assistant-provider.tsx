"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { AssistantPageContext } from "@/lib/assistant/context";

/** Page en cours : de quoi l'afficher, et les identifiants que le serveur relira. */
export interface AssistantContext {
  title: string;
  page: AssistantPageContext;
}

/** État d'un lab ouvert (question en cours, session), mis à jour par l'espace de lab. */
export interface LabState {
  sessionId?: string;
  question: number;
  passed: number[];
}

export interface AssistantMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  error?: boolean;
}

/** Commandes et page en cours : changent rarement (ouverture, navigation). */
interface AssistantControls {
  open: boolean;
  setOpen: (open: boolean) => void;
  toggle: () => void;
  context: AssistantContext | null;
  setContext: (ctx: AssistantContext | null) => void;
  setLabState: (state: LabState | null) => void;
  /** Ouvre le panneau et envoie une question. */
  ask: (content: string) => void;
}

/** Conversation : change à chaque morceau de réponse, seul le panneau s'y abonne. */
interface AssistantChat {
  messages: AssistantMessage[];
  /** Une réponse est en cours (avant ou pendant le texte). */
  pending: boolean;
  send: (content: string) => Promise<void>;
  stop: () => void;
  clear: () => void;
}

const ControlsCtx = createContext<AssistantControls | null>(null);
const ChatCtx = createContext<AssistantChat | null>(null);

export function AssistantProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [context, setContextState] = useState<AssistantContext | null>(null);
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [pending, setPending] = useState(false);
  const labState = useRef<LabState | null>(null);
  const controller = useRef<AbortController | null>(null);
  // Dernières valeurs lues par send(), qui reste ainsi stable (pas de re-rendu en cascade).
  const latest = useRef({ messages, context, pending });
  useEffect(() => {
    latest.current = { messages, context, pending };
  });

  const toggle = useCallback(() => setOpen((o) => !o), []);
  const setLabState = useCallback((state: LabState | null) => {
    labState.current = state;
  }, []);

  // Changer de page change de sujet : on repart d'une conversation vide.
  const pageKey = useRef<string | null>(null);
  const setContext = useCallback((ctx: AssistantContext | null) => {
    const key = ctx ? JSON.stringify(ctx.page) : null;
    // En quittant une page (ctx null), on garde la conversation : la page suivante décide.
    if (key && key !== pageKey.current) {
      if (pageKey.current !== null) {
        controller.current?.abort();
        setMessages([]);
      }
      pageKey.current = key;
    }
    setContextState(ctx);
  }, []);

  // Raccourci clavier : ⌘J / Ctrl+J
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "j") {
        e.preventDefault();
        toggle();
      }
      if (e.key === "Escape" && open && window.matchMedia("(max-width: 1023px)").matches) setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggle, open]);

  const send = useCallback(
    async (content: string) => {
      const { messages, context, pending } = latest.current;
      const text = content.trim();
      if (!text || pending) return;
      const userMessage: AssistantMessage = { id: crypto.randomUUID(), role: "user", content: text };
      const replyId = crypto.randomUUID();
      const history = [...messages.filter((m) => !m.error), userMessage];
      setMessages([...messages, userMessage]);
      setPending(true);
      latest.current = { ...latest.current, pending: true };

      const page = context?.page ?? null;
      const live = page?.kind === "lab" && labState.current ? { ...page, ...labState.current } : page;
      const abort = new AbortController();
      controller.current = abort;

      const append = (chunk: string, error = false) =>
        setMessages((prev) => {
          const existing = prev.find((m) => m.id === replyId);
          if (existing) return prev.map((m) => (m.id === replyId ? { ...m, content: m.content + chunk, error: error || m.error } : m));
          return [...prev, { id: replyId, role: "assistant", content: chunk, error }];
        });

      try {
        const res = await fetch("/api/assistant", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ messages: history.map(({ role, content }) => ({ role, content })), context: live }),
          signal: abort.signal,
        });
        if (!res.ok || !res.body) {
          const data = (await res.json().catch(() => ({}))) as { error?: string };
          append(data.error ?? "L'assistant ne répond pas.", true);
          return;
        }
        // Une ligne JSON par événement.
        const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
        let buffer = "";
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += value;
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          for (const line of lines) {
            if (!line.trim()) continue;
            const event = JSON.parse(line) as { t: string; v?: string };
            if (event.t === "text" && event.v) append(event.v);
            if (event.t === "error" && event.v) append(event.v, true);
          }
        }
      } catch (e) {
        if ((e as Error).name !== "AbortError") append("Impossible de joindre l'assistant pour le moment.", true);
      } finally {
        if (controller.current === abort) controller.current = null;
        setPending(false);
      }
    },
    [],
  );

  const ask = useCallback(
    (content: string) => {
      setOpen(true);
      void send(content);
    },
    [send],
  );

  const stop = useCallback(() => controller.current?.abort(), []);
  const clear = useCallback(() => {
    controller.current?.abort();
    setMessages([]);
  }, []);

  const controls = useMemo(() => ({ open, setOpen, toggle, context, setContext, setLabState, ask }), [open, toggle, context, setContext, setLabState, ask]);
  const chat = useMemo(() => ({ messages, pending, send, stop, clear }), [messages, pending, send, stop, clear]);

  return (
    <ControlsCtx.Provider value={controls}>
      <ChatCtx.Provider value={chat}>{children}</ChatCtx.Provider>
    </ControlsCtx.Provider>
  );
}

export function useAssistant() {
  const ctx = useContext(ControlsCtx);
  if (!ctx) throw new Error("useAssistant doit être utilisé dans <AssistantProvider>");
  return ctx;
}

export function useAssistantChat() {
  const ctx = useContext(ChatCtx);
  if (!ctx) throw new Error("useAssistantChat doit être utilisé dans <AssistantProvider>");
  return ctx;
}
