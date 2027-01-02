"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

interface TocItem {
  id: string;
  text: string;
  level: 2 | 3;
}

/** Titres de la leçon affichée : Next garde les pages précédentes dans le document, masquées, avec parfois les mêmes ids. */
const visibleHeadings = () =>
  Array.from(document.querySelectorAll<HTMLHeadingElement>(".lesson-content :is(h2, h3)[id]")).filter((el) => el.getClientRects().length > 0);

/**
 * Sommaire flottant « Sur cette page » à droite de la leçon.
 * Scanne les titres h2/h3 avec id dans `.lesson-content` et suit la section active au défilement.
 */
export function TableOfContents() {
  const [items, setItems] = useState<TocItem[]>([]);
  const [activeId, setActiveId] = useState<string>("");

  useEffect(() => {
    const headings = visibleHeadings();
    const parsed: TocItem[] = headings
      .map((el) => ({
        id: el.id,
        text: el.textContent?.trim() ?? "",
        level: el.tagName === "H3" ? (3 as const) : (2 as const),
      }))
      .filter((item) => item.id && item.text);

    const frame = window.requestAnimationFrame(() => {
      setItems(parsed);
      if (parsed.length >= 2) setActiveId(parsed[0].id);
    });

    if (parsed.length < 2) {
      return () => window.cancelAnimationFrame(frame);
    }

    const visible = new Set<string>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target.id);
          else visible.delete(entry.target.id);
        }

        if (visible.size > 0) {
          const firstVisible = parsed.find((item) => visible.has(item.id));
          if (firstVisible) setActiveId(firstVisible.id);
          return;
        }

        // Aucun titre dans la zone cible : on garde le dernier titre passé au-dessus du seuil.
        let current = parsed[0].id;
        for (const el of headings) {
          if (el.getBoundingClientRect().top <= 120) current = el.id;
          else break;
        }
        setActiveId(current);
      },
      { rootMargin: "-72px 0px -65% 0px", threshold: 0 },
    );

    for (const el of headings) io.observe(el);
    return () => {
      window.cancelAnimationFrame(frame);
      io.disconnect();
    };
  }, []);

  if (items.length < 2) return null;

  return (
    <nav aria-label="Sur cette page">
      <p className="mb-3 text-xs font-medium text-muted-foreground">Sur cette page</p>
      <ul className="border-l border-white/[0.08]">
        {items.map((item) => {
          const active = item.id === activeId;
          return (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                onClick={(e) => {
                  setActiveId(item.id);
                  const heading = visibleHeadings().find((el) => el.id === item.id);
                  if (!heading || e.metaKey || e.ctrlKey || e.shiftKey) return;
                  e.preventDefault();
                  window.history.replaceState(null, "", `#${item.id}`);
                  heading.scrollIntoView();
                }}
                aria-current={active ? "location" : undefined}
                className={cn(
                  "-ml-px block border-l-2 py-1 text-[13px] leading-snug transition-colors",
                  item.level === 3 ? "pl-5" : "pl-3",
                  active ? "border-l-primary font-medium text-foreground" : "border-l-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {item.text}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
