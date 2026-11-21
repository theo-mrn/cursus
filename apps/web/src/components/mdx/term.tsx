import { getGlossary } from "@/lib/content/loader";
import { TermPopover } from "./term-popover";

/**
 * <Terme id="pod">pods</Terme>
 * Affiche le mot souligné en pointillé ; au survol : terme officiel (anglais),
 * traduction française et définition courte, tirés de content/glossaire.json.
 */
export function Term({ id, children }: { id: string; children?: React.ReactNode }) {
  const entry = getGlossary().find((e) => e.id === id);
  if (!entry) {
    if (process.env.NODE_ENV !== "production") console.warn(`[glossaire] terme inconnu : ${id}`);
    return <>{children ?? id}</>;
  }
  return <TermPopover entry={entry}>{children ?? entry.term}</TermPopover>;
}
