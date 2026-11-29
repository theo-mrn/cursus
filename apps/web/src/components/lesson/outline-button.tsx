"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { ListTree } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";

/** Bouton « Programme » : le plan du cours dans un panneau latéral, refermé à chaque changement de page. */
export function OutlineButton({ children, className }: { children: React.ReactNode; className?: string }) {
  const pathname = usePathname();
  const [openAt, setOpenAt] = useState<string | null>(null);
  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpenAt(pathname)} aria-label="Programme du cours" className={className}>
        <ListTree data-icon="inline-start" />
        <span className="hidden sm:inline">Programme</span>
      </Button>
      <Sheet open={openAt === pathname} onOpenChange={(o) => setOpenAt(o ? pathname : null)}>
        <SheetContent side="left" className="w-80 gap-0 overflow-y-auto p-0">
          <SheetHeader className="border-b">
            <SheetTitle>Programme du cours</SheetTitle>
          </SheetHeader>
          <div className="p-2">{children}</div>
        </SheetContent>
      </Sheet>
    </>
  );
}
