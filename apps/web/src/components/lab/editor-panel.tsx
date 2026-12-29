"use client";

import { useState } from "react";
import { Code } from "lucide-react";
import { PanelLoader } from "@/components/loading/skeletons";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { editorUrl, type SandboxEditor } from "@/lib/sandbox";

/**
 * Onglet « éditeur » : VS Code (openvscode-server) qui tourne sur le poste du lab.
 * Port publié sur 127.0.0.1, ou chemin du service sandbox à distance ; protégé par un jeton propre au lab.
 * Chargé à la première ouverture de l'onglet, puis gardé (fichiers et terminaux ouverts restent).
 */
export function EditorPanel({ editor, active }: { editor?: SandboxEditor; active: boolean }) {
  const [opened, setOpened] = useState(active);
  const [loaded, setLoaded] = useState(false);
  if (active && !opened) setOpened(true);

  if (!editor) {
    return (
      <Empty className="h-full">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Code />
          </EmptyMedia>
          <EmptyTitle>Éditeur indisponible</EmptyTitle>
          <EmptyDescription>L&apos;éditeur n&apos;est pas disponible pour ce lab. Clique sur « Réinitialiser » pour démarrer un lab avec VS Code.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }
  if (!opened) return null;

  const src = editorUrl(editor);
  return (
    <>
      <iframe
        src={src}
        title="VS Code"
        allow="clipboard-read; clipboard-write"
        onLoad={() => setLoaded(true)}
        className="absolute inset-0 size-full border-0 bg-term"
      />
      {!loaded && <PanelLoader label="Chargement de VS Code…" />}
    </>
  );
}
