"use client";

import Link from "next/link";
import { BookOpen } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { GlossaryEntry } from "@/lib/content/types";

export function TermPopover({ entry, children }: { entry: GlossaryEntry; children: React.ReactNode }) {
  return (
    <Popover>
      <PopoverTrigger
        openOnHover
        delay={150}
        nativeButton={false}
        render={<span tabIndex={0} />}
        className="cursor-help font-medium text-foreground underline decoration-primary/60 decoration-dotted underline-offset-4 outline-none hover:decoration-primary focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring/50"
      >
        {children}
      </PopoverTrigger>
      <PopoverContent className="w-80 gap-2 p-3.5" side="top">
        <div className="flex items-baseline justify-between gap-2">
          <p className="font-semibold">{entry.term}</p>
          {entry.fr.toLowerCase() !== entry.term.toLowerCase() && <p className="text-xs text-muted-foreground">{entry.fr}</p>}
        </div>
        <p className="text-sm leading-6 text-foreground/85">{entry.definition}</p>
        <Link
          href={`/glossaire#${entry.id}`}
          className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
        >
          <BookOpen className="size-3.5" />
          Voir dans le glossaire
        </Link>
      </PopoverContent>
    </Popover>
  );
}
