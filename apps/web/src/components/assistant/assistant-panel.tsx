"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, ArrowUpRight, CircleAlert, Loader2, Square, SquarePen, X } from "lucide-react";
import { ChapterIcon, LabIcon } from "@/components/icons/cursus-icons";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { AssistantMark } from "./assistant-mark";
import { AssistantMarkdown } from "./assistant-markdown";
import { useAssistant, useAssistantChat } from "./assistant-provider";

const SUGGESTIONS_LESSON = [
  "Explique-moi cette leçon plus simplement",
  "Donne-moi un exemple concret en entreprise",
  "Quelles erreurs sont fréquentes sur ce sujet ?",
  "Pose-moi trois questions pour vérifier",
];

const SUGGESTIONS_LAB = ["Je bloque sur cette question, une piste ?", "Que se passe-t-il dans mon environnement ?", "Explique-moi la commande à utiliser ici"];

const SUGGESTIONS_GLOBAL = ["Par où commencer avec Kubernetes ?", "Différence entre un Pod et un conteneur ?", "À quoi sert le control plane ?"];

/** Indicateur de préparation de réponse, respectueux de prefers-reduced-motion. */
function Typing({ label }: { label: string }) {
  return (
    <div role="status" className="flex items-center gap-3">
      <AssistantMark size="xs" />
      <Loader2 className="size-3.5 animate-spin text-muted-foreground motion-reduce:animate-none" aria-hidden />
      <span className="text-xs text-muted-foreground">{label}</span>
    </div>
  );
}

/** Panneau latéral à droite du contenu. Plein écran sur mobile. */
export function AssistantPanel() {
  const { open, setOpen, context } = useAssistant();
  const { messages, pending, send, stop, clear } = useAssistantChat();
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const viewport = scrollRef.current?.querySelector<HTMLElement>("[data-slot=scroll-area-viewport]");
    viewport?.scrollTo({ top: viewport.scrollHeight, behavior: "smooth" });
  }, [messages, pending]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  function submit(text = input) {
    if (!text.trim()) return;
    void send(text);
    setInput("");
  }

  const lab = context?.page.kind === "lab";
  const suggestions = lab ? SUGGESTIONS_LAB : context ? SUGGESTIONS_LESSON : SUGGESTIONS_GLOBAL;
  const last = messages[messages.length - 1];
  const waiting = pending && last?.role !== "assistant";
  const ContextIcon = lab ? LabIcon : ChapterIcon;

  return (
    <aside
      aria-label="Assistant"
      aria-hidden={!open}
      inert={!open}
      className={cn(
        "z-30 flex shrink-0 flex-col overflow-hidden bg-background transition-[width,opacity] duration-200",
        "fixed inset-0 lg:static lg:border-l",
        open ? "opacity-100 lg:w-[420px]" : "pointer-events-none opacity-0 lg:w-0",
      )}
    >
      <div className="flex h-full w-full flex-col lg:w-[420px]">
        {/* En-tête */}
        <header className="flex h-14 shrink-0 items-center gap-3 border-b px-4">
          <AssistantMark size="sm" />
          <div className="flex min-w-0 flex-col leading-tight">
            <span className="text-sm font-semibold">Assistant</span>
            <span className="truncate text-xs text-muted-foreground">{lab ? "Voit ton lab et son environnement" : context ? "A lu la leçon en cours" : "Kubernetes et Wazuh, en français"}</span>
          </div>
          <div className="ml-auto flex items-center gap-0.5">
            {messages.length > 0 && (
              <Tooltip>
                <TooltipTrigger render={<Button variant="ghost" size="icon-sm" onClick={clear} aria-label="Nouvelle conversation" />}>
                  <SquarePen />
                </TooltipTrigger>
                <TooltipContent>Nouvelle conversation</TooltipContent>
              </Tooltip>
            )}
            <Tooltip>
              <TooltipTrigger render={<Button variant="ghost" size="icon-sm" onClick={() => setOpen(false)} aria-label="Fermer l'assistant" />}>
                <X />
              </TooltipTrigger>
              <TooltipContent>
                Fermer <Kbd>⌘J</Kbd>
              </TooltipContent>
            </Tooltip>
          </div>
        </header>

        {/* Contexte : la leçon ou le lab que l'assistant connaît */}
        {context && (
          <div className="flex shrink-0 items-center gap-2 border-b bg-muted/30 px-4 py-2 text-xs text-muted-foreground">
            <ContextIcon className="size-3.5 shrink-0" />
            <span className="shrink-0">{lab ? "Lab" : "Leçon"}</span>
            <span className="truncate font-medium text-foreground">{context.title}</span>
          </div>
        )}

        {/* Conversation */}
        <ScrollArea ref={scrollRef} className="min-h-0 flex-1">
          {messages.length === 0 ? (
            <div className="flex min-h-full flex-col justify-center gap-6 px-5 py-8">
              <div className="flex flex-col items-start gap-3">
                <AssistantMark size="lg" />
                <div className="flex flex-col gap-1">
                  <p className="text-base font-semibold tracking-tight">
                    {lab ? "Bloqué sur une question ?" : context ? "Une question sur cette leçon ?" : "Une question sur tes cours ?"}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {lab
                      ? "Je vois la question en cours et l'état de ton environnement. Je te donne une piste, sans la réponse directe."
                      : context
                        ? "J'ai lu la leçon en cours. Je t'explique en français avec des exemples concrets."
                        : "Pose une question technique ou conceptuelle sur Kubernetes ou Wazuh."}
                  </p>
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <span className="text-xs font-medium text-muted-foreground">Pistes rapides</span>
                <div className="divide-y overflow-hidden rounded-lg border bg-card/50">
                  {suggestions.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => submit(s)}
                      className="group/sugg flex w-full items-center gap-3 px-3.5 py-2.5 text-left text-sm transition-colors hover:bg-muted/60"
                    >
                      <span className="flex-1">{s}</span>
                      <ArrowUpRight className="size-3.5 shrink-0 text-muted-foreground transition-colors group-hover/sugg:text-foreground" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-6 px-4 py-5">
              {messages.map((m) =>
                m.role === "user" ? (
                  <p key={m.id} className="max-w-[85%] self-end rounded-2xl rounded-br-sm bg-secondary px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap">
                    {m.content}
                  </p>
                ) : m.error ? (
                  <Alert key={m.id} variant="destructive">
                    <CircleAlert />
                    <AlertDescription>
                      <AssistantMarkdown content={m.content} className="text-destructive" />
                    </AlertDescription>
                  </Alert>
                ) : (
                  <div key={m.id} className="flex gap-3">
                    <AssistantMark size="xs" className="mt-0.5" />
                    <AssistantMarkdown content={m.content} className="min-w-0 flex-1" />
                  </div>
                ),
              )}
              {waiting && <Typing label={lab ? "Je regarde ton environnement…" : "Je réfléchis…"} />}
            </div>
          )}
        </ScrollArea>

        {/* Saisie */}
        <form
          className="shrink-0 border-t bg-background p-3"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <div className="flex flex-col rounded-2xl border bg-card shadow-xs transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/30">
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
              rows={2}
              placeholder={lab ? "Décris où tu bloques…" : "Pose ta question…"}
              aria-label="Ta question"
              // unslop-anything-ignore focus-removed — focus ring is rendered on the enclosing focus-within container
              className="field-sizing-content max-h-48 min-h-14 resize-none bg-transparent px-4 pt-3 text-sm outline-none placeholder:text-muted-foreground"
            />
            <div className="flex items-center gap-2 px-2.5 pb-2.5">
              <span className="hidden items-center gap-1 pl-1.5 text-xs text-muted-foreground sm:flex">
                <Kbd>↵</Kbd> envoyer
                <span className="mx-1">·</span>
                <Kbd>⇧↵</Kbd> à la ligne
              </span>
              {pending ? (
                <Button type="button" variant="secondary" size="icon-sm" onClick={stop} aria-label="Arrêter la réponse" className="ml-auto rounded-full">
                  <Square className="size-3 fill-current" />
                </Button>
              ) : (
                <Button type="submit" size="icon-sm" disabled={!input.trim()} aria-label="Envoyer" className="ml-auto rounded-full">
                  <ArrowUp />
                </Button>
              )}
            </div>
          </div>
          <p className="mt-2 px-1 text-center text-[11px] text-muted-foreground">L&apos;assistant peut se tromper : vérifie dans ton environnement.</p>
        </form>
      </div>
    </aside>
  );
}
