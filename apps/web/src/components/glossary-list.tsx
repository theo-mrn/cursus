"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import type { GlossaryEntry } from "@/lib/content/types";

const normalize = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export function GlossaryList({ entries }: { entries: GlossaryEntry[] }) {
  const [query, setQuery] = useState("");

  const groups = useMemo(() => {
    const q = normalize(query.trim());
    const filtered = q
      ? entries.filter((e) => normalize([e.term, e.fr, e.definition, ...(e.aliases ?? [])].join(" ")).includes(q))
      : entries;
    const map = new Map<string, GlossaryEntry[]>();
    for (const e of filtered) {
      const letter = normalize(e.term[0]).toUpperCase();
      map.set(letter, [...(map.get(letter) ?? []), e]);
    }
    return [...map.entries()];
  }, [entries, query]);

  return (
    <div className="space-y-8">
      <label className="flex items-center gap-2.5 rounded-xl border bg-card px-3.5 py-2.5 focus-within:border-primary/60 focus-within:ring-3 focus-within:ring-ring/20">
        <Search className="size-4 text-muted-foreground" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Rechercher un terme, en français ou en anglais…"
          className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
        <span className="text-xs text-muted-foreground tabular-nums">{groups.reduce((a, [, g]) => a + g.length, 0)}</span>
      </label>

      {groups.length === 0 && <p className="text-sm text-muted-foreground">Aucun terme ne correspond à « {query} ».</p>}

      {groups.map(([letter, items]) => (
        <section key={letter}>
          <h2 className="mb-3 font-mono text-sm font-semibold text-primary">{letter}</h2>
          <dl className="divide-y overflow-hidden rounded-xl border bg-card">
            {items.map((e) => (
              <div key={e.id} id={e.id} className="scroll-mt-24 px-5 py-4 target:bg-accent/50">
                <dt className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="font-semibold">{e.term}</span>
                  <span className="text-sm text-muted-foreground">{e.fr}</span>
                </dt>
                <dd className="mt-1.5 text-[15px] leading-7 text-foreground/85">{e.definition}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}
