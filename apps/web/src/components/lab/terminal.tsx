"use client";

import "@xterm/xterm/css/xterm.css";
import { useEffect, useRef, useState } from "react";
import { ClipboardPaste, RotateCw } from "lucide-react";
import { PanelLoader } from "@/components/loading/skeletons";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

/**
 * Couleurs du terminal : les tokens du design system (le terminal est dans une zone
 * data-theme="dark"), plus les teintes ANSI « vives » qui n'ont pas de token.
 */
function terminalTheme(el: HTMLElement) {
  const css = getComputedStyle(el);
  const token = (name: string) => css.getPropertyValue(`--${name}`).trim();
  return {
    background: token("term"),
    foreground: token("foreground"),
    cursor: token("primary"),
    cursorAccent: token("background"),
    selectionBackground: token("amber-soft"),
    black: token("border"),
    red: token("destructive"),
    green: token("success"),
    yellow: token("amber-text"),
    blue: token("cyan"),
    magenta: "#c9a8d6",
    cyan: token("cyan"),
    white: token("muted-foreground"),
    brightBlack: token("ring"),
    brightRed: "#ff8f8f",
    brightGreen: "#6be3a6",
    brightYellow: "#ffd27f",
    brightBlue: "#8ad7ff",
    brightMagenta: "#d6bde0",
    brightCyan: "#8ad7ff",
    brightWhite: token("foreground"),
  };
}

export function Terminal({ url, fontSize = 13 }: { url: string; fontSize?: number }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"connecting" | "open" | "closed">("connecting");
  const [attempt, setAttempt] = useState(0);
  /** Collage de plusieurs lignes dans un shell sans « collage protégé » : on demande d'abord. */
  const [pendingPaste, setPendingPaste] = useState<string | null>(null);
  const termRef = useRef<import("@xterm/xterm").Terminal | null>(null);
  const fitRef = useRef<{ fit: () => void } | null>(null);
  // Taille lue à la création du terminal ; les changements passent par l'effet plus bas.
  const fontRef = useRef(fontSize);
  useEffect(() => {
    fontRef.current = fontSize;
    const term = termRef.current;
    if (!term || term.options.fontSize === fontSize) return;
    term.options.fontSize = fontSize;
    fitRef.current?.fit();
  }, [fontSize]);

  useEffect(() => {
    let disposed = false;
    let ws: WebSocket | undefined;
    let observer: ResizeObserver | undefined;
    let term: import("@xterm/xterm").Terminal | undefined;
    let pasteTarget: HTMLDivElement | null = null;
    let removePaste: (() => void) | undefined;

    (async () => {
      const [{ Terminal: XTerm }, { FitAddon }, { WebLinksAddon }] = await Promise.all([
        import("@xterm/xterm"),
        import("@xterm/addon-fit"),
        import("@xterm/addon-web-links"),
      ]);
      if (disposed || !containerRef.current) return;

      const fontFamily = getComputedStyle(document.documentElement).getPropertyValue("--font-code").trim();
      term = new XTerm({
        cursorBlink: true,
        fontFamily: `${fontFamily}, ui-monospace, monospace`,
        fontSize: fontRef.current,
        lineHeight: 1.25,
        scrollback: 5000,
        theme: terminalTheme(containerRef.current),
      });
      const fit = new FitAddon();
      term.loadAddon(fit);
      term.loadAddon(new WebLinksAddon());
      term.open(containerRef.current);
      fit.fit();
      termRef.current = term;
      fitRef.current = fit;

      // Collage : on n'exécute jamais une commande collée sans Entrée.
      // - le retour à la ligne final (ligne copiée en entier) est retiré ;
      // - bash active le « collage protégé » (bracketed paste) : les lignes collées attendent Entrée ;
      // - le shell des nœuds (busybox) ne le gère pas : pour plusieurs lignes, on demande confirmation.
      const onPaste = (e: ClipboardEvent) => {
        const text = e.clipboardData?.getData("text/plain");
        if (text == null || !term) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        const clean = text.replace(/\r\n?/g, "\n").replace(/\s+$/, "");
        if (!clean) return;
        if (clean.includes("\n") && !term.modes.bracketedPasteMode) {
          setPendingPaste(clean);
          return;
        }
        term.paste(clean);
        term.focus();
      };
      pasteTarget = containerRef.current;
      pasteTarget.addEventListener("paste", onPaste, true);
      removePaste = () => pasteTarget?.removeEventListener("paste", onPaste, true);

      const socket = new WebSocket(url);
      ws = socket;
      socket.binaryType = "arraybuffer";
      const send = (msg: object) => socket.readyState === WebSocket.OPEN && socket.send(JSON.stringify(msg));

      socket.onopen = () => {
        setState("open");
        send({ type: "resize", cols: term!.cols, rows: term!.rows });
        term!.focus();
      };
      socket.onmessage = (e) => term!.write(typeof e.data === "string" ? e.data : new Uint8Array(e.data));
      socket.onclose = () => {
        if (disposed) return;
        setState("closed");
        term!.write("\r\n\x1b[2m[terminal déconnecté]\x1b[0m\r\n");
      };
      term.onData((data) => send({ type: "input", data }));
      term.onResize(({ cols, rows }) => send({ type: "resize", cols, rows }));

      observer = new ResizeObserver(() => fit.fit());
      observer.observe(containerRef.current);
    })();

    return () => {
      disposed = true;
      removePaste?.();
      termRef.current = null;
      fitRef.current = null;
      observer?.disconnect();
      ws?.close();
      term?.dispose();
    };
  }, [url, attempt]);

  return (
    <div className="relative h-full min-h-0 w-full bg-term">
      <div ref={containerRef} className="absolute inset-0 px-3 py-2" />
      {state === "connecting" && <PanelLoader label="Connexion au terminal…" />}
      {pendingPaste !== null && (
        <Alert role="dialog" aria-label="Confirmer le collage" className="absolute inset-x-3 bottom-3 w-auto bg-popover shadow-lg">
          <ClipboardPaste />
          <AlertTitle>Coller {pendingPaste.split("\n").length} lignes ?</AlertTitle>
          <AlertDescription className="flex flex-col gap-3">
            <span>Ce shell n&apos;a pas de collage protégé : toutes les lignes sauf la dernière s&apos;exécuteront tout de suite.</span>
            <span className="flex gap-2">
              <Button
                size="sm"
                autoFocus
                onClick={() => {
                  termRef.current?.paste(pendingPaste);
                  setPendingPaste(null);
                  termRef.current?.focus();
                }}
              >
                Coller quand même
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setPendingPaste(null);
                  termRef.current?.focus();
                }}
              >
                Annuler
              </Button>
            </span>
          </AlertDescription>
        </Alert>
      )}
      {state === "closed" && (
        <div className="absolute right-4 bottom-4">
          <Button
            variant="outline"
            onClick={() => {
              setState("connecting");
              setAttempt((a) => a + 1);
            }}
          >
            <RotateCw data-icon="inline-start" />
            Reconnecter le terminal
          </Button>
        </div>
      )}
    </div>
  );
}
