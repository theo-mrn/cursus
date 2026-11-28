"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ChevronRight, ExternalLink, Globe, RotateCw } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "@/components/ui/item";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { browseUrl, sandboxApi, type ExposedService } from "@/lib/sandbox";
import { cn } from "@/lib/utils";

/** « node01:30080 » → URL http complète ; null si l'adresse n'est pas valide. */
function normalize(input: string): URL | null {
  const raw = input.trim();
  if (!raw) return null;
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `http://${raw}`);
    return url.protocol === "http:" || url.protocol === "https:" ? url : null;
  } catch {
    return null;
  }
}

/** Affichage de l'URL : sans la barre finale quand le chemin est vide, comme un navigateur. */
const display = (url: string) => url.replace(/^(https?:\/\/[^/]+)\/$/, "$1");

/**
 * Onglet « Navigateur » : un navigateur qui tourne sur le poste. Il voit ce que
 * voit le poste : les NodePorts des nœuds, un `kubectl port-forward` sur localhost.
 * Les pages passent par le service sandbox et s'affichent dans une iframe isolée.
 */
export function BrowserPanel({ sessionId, nodes, active }: { sessionId: string; nodes: string[]; active: boolean }) {
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<{ list: string[]; index: number }>({ list: [], index: -1 });
  const [frame, setFrame] = useState<{ src: string; key: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [services, setServices] = useState<ExposedService[] | null>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const editing = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const current = history.list[history.index] ?? null;

  // Services NodePort détectés, proposés sur la page « nouvel onglet ».
  useEffect(() => {
    if (!active || current) return;
    sandboxApi<ExposedService[]>(`/sessions/${sessionId}/services`).then(setServices, () => setServices([]));
  }, [active, current, sessionId]);

  useEffect(() => {
    if (active && !current) inputRef.current?.focus();
  }, [active, current]);

  // La page affichée signale son URL (clics sur des liens, redirections) : on suit dans la barre.
  useEffect(() => {
    function onMessage(e: MessageEvent) {
      if (e.source !== iframeRef.current?.contentWindow) return;
      const url = (e.data as { cursusBrowser?: unknown } | null)?.cursusBrowser;
      if (typeof url !== "string" || !normalize(url)) return;
      if (!editing.current) setInput(display(url));
      setHistory((h) => (h.list[h.index] === url ? h : { list: [...h.list.slice(0, h.index + 1), url], index: h.index + 1 }));
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  function load(url: string) {
    const parsed = normalize(url);
    if (!parsed) return;
    setInput(display(parsed.href));
    setLoading(true);
    setFrame((f) => ({ src: browseUrl(sessionId, parsed), key: (f?.key ?? 0) + 1 }));
  }

  function go(raw: string) {
    const url = normalize(raw);
    if (!url) {
      setError(raw.trim() ? "Adresse invalide. Exemple : http://node01:30080" : null);
      return;
    }
    setError(null);
    editing.current = false;
    inputRef.current?.blur();
    setHistory((h) => ({ list: [...h.list.slice(0, h.index + 1), url.href], index: h.index + 1 }));
    load(url.href);
  }

  function step(delta: -1 | 1) {
    const index = history.index + delta;
    const url = history.list[index];
    if (!url) return;
    setHistory((h) => ({ ...h, index }));
    load(url);
  }

  const worker = nodes[1] ?? nodes[0];

  return (
    <div className="flex h-full min-h-0 flex-col">
      <form
        className="flex h-11 shrink-0 items-center gap-1 border-b px-2"
        onSubmit={(e) => {
          e.preventDefault();
          go(input);
        }}
      >
        <Button type="button" variant="ghost" size="icon-sm" onClick={() => step(-1)} disabled={history.index <= 0} aria-label="Page précédente">
          <ArrowLeft />
        </Button>
        <Button type="button" variant="ghost" size="icon-sm" onClick={() => step(1)} disabled={history.index >= history.list.length - 1} aria-label="Page suivante">
          <ArrowRight />
        </Button>
        <Button type="button" variant="ghost" size="icon-sm" onClick={() => current && load(current)} disabled={!current} aria-label="Recharger">
          <RotateCw className={cn(loading && "animate-spin")} />
        </Button>
        <div className="relative ml-1 min-w-0 flex-1">
          <Globe className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            ref={inputRef}
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              setError(null);
            }}
            onFocus={(e) => {
              editing.current = true;
              e.target.select();
            }}
            onBlur={() => {
              editing.current = false;
              if (current) setInput(display(current));
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setInput(current ? display(current) : "");
                setError(null);
                e.currentTarget.blur();
              }
            }}
            placeholder="Saisis une adresse"
            aria-label="Adresse"
            aria-invalid={!!error || undefined}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            className="pl-8 font-mono placeholder:font-sans"
          />
        </div>
        {current && (
          <Tooltip>
            <TooltipTrigger
              render={
                <a href={frame?.src} target="_blank" rel="noreferrer" aria-label="Ouvrir dans un onglet" className={buttonVariants({ variant: "ghost", size: "icon-sm" })}>
                  <ExternalLink />
                </a>
              }
            />
            <TooltipContent side="bottom">Ouvrir dans un onglet</TooltipContent>
          </Tooltip>
        )}
      </form>
      {error && <p className="shrink-0 border-b px-4 py-1.5 text-xs text-destructive">{error}</p>}

      <div className="relative min-h-0 flex-1 bg-white">
        {frame ? (
          <iframe
            ref={iframeRef}
            key={frame.key}
            src={frame.src}
            onLoad={() => setLoading(false)}
            title="Navigateur du poste"
            sandbox="allow-scripts allow-forms"
            className="absolute inset-0 size-full border-0"
          />
        ) : (
          // Page « nouvel onglet ».
          <div className="absolute inset-0 overflow-y-auto bg-term">
            <div className="mx-auto flex max-w-lg flex-col gap-6 px-6 py-12 text-sm text-muted-foreground">
              <div className="flex flex-col gap-2">
                <h2 className="text-base font-semibold text-foreground">Navigateur du poste</h2>
                <p className="leading-relaxed">
                  Il tourne sur ton poste de travail, comme le navigateur de ton ordinateur : il atteint le cluster par les{" "}
                  <span className="text-foreground">NodePorts</span> des nœuds, ou par un <code className="font-mono text-[13px] text-foreground">kubectl port-forward</code>. Les
                  adresses internes (ClusterIP, <code className="font-mono text-[13px] text-foreground">*.svc.cluster.local</code>) ne répondent qu&apos;aux Pods.
                </p>
              </div>
              <dl className="flex flex-col gap-3">
                <div className="flex flex-col gap-1">
                  <dt>Un Service NodePort</dt>
                  <dd>
                    <code className="font-mono text-[13px] text-foreground">http://{worker}:&lt;NodePort&gt;</code>
                  </dd>
                </div>
                <div className="flex flex-col gap-1">
                  <dt>
                    Après <code className="font-mono text-[13px]">kubectl port-forward svc/web 8080:80</code>
                  </dt>
                  <dd>
                    <code className="font-mono text-[13px] text-foreground">http://localhost:8080</code>
                  </dd>
                </div>
              </dl>
              {services && services.length > 0 && (
                <div className="flex flex-col gap-2">
                  <h3 className="font-medium text-foreground">Services NodePort de ton cluster</h3>
                  <ItemGroup className="gap-2">
                    {services.map((s) => {
                      const url = `http://${worker}:${s.nodePort}`;
                      return (
                        <Item key={`${s.namespace}/${s.name}/${s.nodePort}`} variant="outline" size="sm" render={<button type="button" onClick={() => go(url)} />} className="text-left hover:bg-muted">
                          <ItemContent>
                            <ItemTitle>
                              {s.name}
                              {s.namespace !== "default" && <span className="font-normal text-muted-foreground">.{s.namespace}</span>}
                            </ItemTitle>
                            <ItemDescription className="font-mono text-xs">{url}</ItemDescription>
                          </ItemContent>
                          <ItemActions>
                            <ChevronRight className="size-4 text-muted-foreground" />
                          </ItemActions>
                        </Item>
                      );
                    })}
                  </ItemGroup>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
