"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, BookMarked, Eraser, Sparkles, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAssistant } from "./assistant-provider";

const SUGGESTIONS_LESSON = [
  "Explique-moi cette leçon plus simplement",
  "Donne-moi un exemple concret en entreprise",
  "Quelles sont les erreurs fréquentes sur ce sujet ?",
  "Pose-moi 3 questions pour vérifier que j'ai compris",
];

const SUGGESTIONS_GLOBAL = [
  "Par où commencer pour apprendre Kubernetes ?",
  "Quelle est la différence entre un Pod et un conteneur ?",
  "Explique-moi le rôle du control plane",
];

export function AssistantPanel() {
  const { open, setOpen, context, messages, pending, send, clear } = useAssistant();
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, pending]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  function submit(text = input) {
    if (!text.trim()) return;
    void send(text);
    setInput("");
  }

  const suggestions = context ? SUGGESTIONS_LESSON : SUGGESTIONS_GLOBAL;

  return (
    <aside
      aria-label="Assistant IA"
      aria-hidden={!open}
      inert={!open}
      className={cn(
        "z-30 flex shrink-0 flex-col overflow-hidden border-l bg-sidebar transition-[width,opacity] duration-200 ease-out",
        // Mobile/tablette : plein écran par-dessus le contenu. Desktop : colonne ancrée.
        "fixed inset-x-0 top-14 bottom-0 lg:sticky lg:inset-auto lg:top-14 lg:h-[calc(100svh-3.5rem)]",
        open ? "w-full opacity-100 lg:w-[400px]" : "pointer-events-none w-full opacity-0 lg:w-0",
      )}
    >
      <div className="flex h-full w-full flex-col lg:w-[400px]">
        <header className="flex items-center gap-2 border-b px-4 py-3">
          <div className="flex size-7 items-center justify-center rounded-lg bg-primary/15">
            <Sparkles className="size-4 text-primary" />
          </div>
          <p className="font-semibold">Assistant</p>
          <Badge variant="secondary" className="ml-1">Bientôt</Badge>
          <div className="ml-auto flex items-center">
            {messages.length > 0 && (
              <Button variant="ghost" size="icon-sm" onClick={clear} aria-label="Effacer la conversation">
                <Eraser />
              </Button>
            )}
            <Button variant="ghost" size="icon-sm" onClick={() => setOpen(false)} aria-label="Fermer l'assistant">
              <X />
            </Button>
          </div>
        </header>

        {context && (
          <div className="flex items-center gap-2 border-b bg-muted/30 px-4 py-2 text-xs text-muted-foreground">
            <BookMarked className="size-3.5 shrink-0" />
            <span className="truncate">
              Contexte : <span className="font-medium text-foreground">{context.lessonTitle}</span>
            </span>
          </div>
        )}

        <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4">
          {messages.length === 0 ? (
            <div className="flex h-full flex-col justify-end gap-4">
              <div className="space-y-1.5">
                <p className="text-lg font-semibold">Une question ?</p>
                <p className="text-sm text-muted-foreground">
                  Je t&apos;explique en français, avec des exemples, à ton rythme.
                  {context ? " Je connais la leçon que tu es en train de lire." : ""}
                </p>
              </div>
              <div className="grid gap-2">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => submit(s)}
                    className="rounded-lg border bg-background px-3 py-2 text-left text-sm transition-colors hover:border-primary/50 hover:bg-accent/50"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((m) => (
                <div key={m.id} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
                  <div
                    className={cn(
                      "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-6 whitespace-pre-wrap",
                      m.role === "user"
                        ? "rounded-br-md bg-primary text-primary-foreground"
                        : "rounded-bl-md border bg-background",
                    )}
                  >
                    {m.content}
                  </div>
                </div>
              ))}
              {pending && (
                <div className="flex gap-1 px-2" aria-label="L'assistant réfléchit">
                  {[0, 1, 2].map((i) => (
                    <span
                      key={i}
                      className="size-1.5 animate-bounce rounded-full bg-muted-foreground"
                      style={{ animationDelay: `${i * 120}ms` }}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <form
          className="border-t p-3"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <div className="flex items-end gap-2 rounded-xl border bg-background p-2 focus-within:border-primary/60 focus-within:ring-3 focus-within:ring-ring/20">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  submit();
                }
              }}
              rows={1}
              placeholder="Pose ta question…"
              className="max-h-40 min-h-8 flex-1 resize-none bg-transparent px-1.5 py-1 text-sm outline-none placeholder:text-muted-foreground"
            />
            <Button type="submit" size="icon-sm" disabled={!input.trim() || pending} aria-label="Envoyer">
              <ArrowUp />
            </Button>
          </div>
          <p className="mt-2 px-1 text-[11px] text-muted-foreground">Entrée pour envoyer · Maj+Entrée pour un saut de ligne</p>
        </form>
      </div>
    </aside>
  );
}
