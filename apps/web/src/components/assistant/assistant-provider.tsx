"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

export interface AssistantContext {
  lessonId: string;
  lessonTitle: string;
  trackTitle: string;
}

export interface AssistantMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

interface AssistantState {
  open: boolean;
  setOpen: (open: boolean) => void;
  toggle: () => void;
  context: AssistantContext | null;
  setContext: (ctx: AssistantContext | null) => void;
  messages: AssistantMessage[];
  pending: boolean;
  send: (content: string) => Promise<void>;
  clear: () => void;
}

const Ctx = createContext<AssistantState | null>(null);

export function AssistantProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [context, setContext] = useState<AssistantContext | null>(null);
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [pending, setPending] = useState(false);


  const toggle = useCallback(() => setOpen(!open), [open, setOpen]);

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
  }, [toggle, open, setOpen]);

  const send = useCallback(
    async (content: string) => {
      const text = content.trim();
      if (!text || pending) return;
      const userMessage: AssistantMessage = { id: crypto.randomUUID(), role: "user", content: text };
      const history = [...messages, userMessage];
      setMessages(history);
      setPending(true);
      try {
        const res = await fetch("/api/assistant", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ messages: history.map(({ role, content }) => ({ role, content })), context }),
        });
        const data = (await res.json()) as { reply?: string; error?: string };
        setMessages((prev) => [
          ...prev,
          { id: crypto.randomUUID(), role: "assistant", content: data.reply ?? data.error ?? "Réponse vide." },
        ]);
      } catch {
        setMessages((prev) => [
          ...prev,
          { id: crypto.randomUUID(), role: "assistant", content: "Impossible de joindre l'assistant pour le moment." },
        ]);
      } finally {
        setPending(false);
      }
    },
    [messages, context, pending],
  );

  const clear = useCallback(() => setMessages([]), []);

  const value = useMemo(
    () => ({ open, setOpen, toggle, context, setContext, messages, pending, send, clear }),
    [open, setOpen, toggle, context, messages, pending, send, clear],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAssistant() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAssistant doit être utilisé dans <AssistantProvider>");
  return ctx;
}
