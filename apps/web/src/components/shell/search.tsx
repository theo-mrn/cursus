"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ChapterIcon, LabIcon } from "@/components/icons/cursus-icons";
import { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Kbd } from "@/components/ui/kbd";

export interface SearchItem {
  kind: "lecon" | "lab";
  title: string;
  subtitle: string;
  href: string;
  keywords?: string;
}

const normalize = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
const OPEN_EVENT = "cursus:search";

/** Ouvre la palette de recherche (depuis un bouton). */
export function openSearch() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

/** Palette de recherche (⌘K) : leçons et labs. */
export function SearchPalette({ items }: { items: SearchItem[] }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState("");
  const router = useRouter();

  useEffect(() => {
    const show = () => setOpen(true);
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        show();
      }
    }
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_EVENT, show);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_EVENT, show);
    };
  }, []);

  // Filtre maison (sans accents, sur titre, sous-titre et mots-clés), 8 résultats au plus.
  const results = useMemo(() => {
    const q = normalize(query.trim());
    const list = q ? items.filter((i) => normalize(`${i.title} ${i.subtitle} ${i.keywords ?? ""}`).includes(q)) : items;
    return list.slice(0, 8);
  }, [items, query]);

  const groups = [
    { heading: "Leçons", items: results.filter((r) => r.kind === "lecon") },
    { heading: "Labs", items: results.filter((r) => r.kind === "lab") },
  ].filter((g) => g.items.length > 0);

  function close() {
    setOpen(false);
    setQuery("");
    setActive("");
  }

  return (
    <CommandDialog
      open={open}
      onOpenChange={(next) => (next ? setOpen(true) : close())}
      title="Rechercher"
      description="Chercher une leçon ou un lab"
      className="sm:max-w-xl"
    >
      <Command shouldFilter={false} value={active} onValueChange={setActive} loop>
        <CommandInput
          value={query}
          onValueChange={(v) => {
            setQuery(v);
            setActive("");
          }}
          placeholder="Chercher une leçon, un lab…"
          aria-label="Rechercher"
        />
        <CommandList className="max-h-[50vh]">
          <CommandEmpty>Aucun résultat pour « {query} ».</CommandEmpty>
          {groups.map((g) => (
            <CommandGroup key={g.heading} heading={g.heading}>
              {g.items.map((r) => {
                const Icon = r.kind === "lab" ? LabIcon : ChapterIcon;
                return (
                  <CommandItem
                    key={r.href}
                    value={r.href}
                    onSelect={() => {
                      router.push(r.href);
                      close();
                    }}
                    className="py-2"
                  >
                    <Icon className="text-muted-foreground" />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate font-medium">{r.title}</span>
                      <span className="truncate text-xs text-muted-foreground">{r.subtitle}</span>
                    </span>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          ))}
        </CommandList>
        <div className="flex items-center gap-4 border-t px-3 pt-2 pb-1 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Kbd>↑</Kbd>
            <Kbd>↓</Kbd>
            naviguer
          </span>
          <span className="flex items-center gap-1.5">
            <Kbd>↵</Kbd>
            ouvrir
          </span>
          <span className="ml-auto flex items-center gap-1.5">
            <Kbd>esc</Kbd>
            fermer
          </span>
        </div>
      </Command>
    </CommandDialog>
  );
}
