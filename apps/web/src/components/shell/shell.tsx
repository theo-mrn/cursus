"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Home, Menu, Search, Settings } from "lucide-react";
import { AssistantGlyph } from "@/components/assistant/assistant-mark";
import { AssistantPanel } from "@/components/assistant/assistant-panel";
import { useAssistant } from "@/components/assistant/assistant-provider";
import { ChapterIcon, ContainerIcon, LabIcon } from "@/components/icons/cursus-icons";
import { Kbd } from "@/components/ui/kbd";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { BrandLogo } from "./brand";
import { NavProgress } from "./nav-progress";
import { openSearch, SearchPalette, type SearchItem } from "./search";

const NAV = [
  { href: "/", label: "Mon espace", icon: Home, exact: true },
  { href: "/parcours", label: "Parcours", icon: ChapterIcon },
  { href: "/labs", label: "Labs", icon: LabIcon },
  { href: "/playgrounds", label: "Playgrounds", icon: ContainerIcon },
  { href: "/progression", label: "Progression", icon: BarChart3 },
];

/** Leçon et lab : plein écran, avec leur propre barre d'app. */
const FOCUS = /^\/(parcours\/[^/]+\/[^/]+\/[^/]+|playgrounds\/[^/]+)$/;

function TopNav() {
  const pathname = usePathname();
  const assistant = useAssistant();
  const [menuOpen, setMenuOpen] = React.useState(false);
  const isActive = (href: string, exact?: boolean) => (exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`));

  return (
    <header className="w-full pt-4 pb-2">
      <div className="mx-auto flex h-12 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" aria-label="Cursus, accueil" className="flex shrink-0 items-center rounded-md py-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
          <BrandLogo className="h-5" />
        </Link>

        {/* Navigation principale en pilule texte sobre */}
        <nav aria-label="Navigation principale" className="hidden items-center gap-1 rounded-full border border-white/10 bg-card p-1 md:flex">
          {NAV.map(({ href, label, exact }) => {
            const active = isActive(href, exact);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex items-center rounded-full px-4 py-1.5 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  active ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {label}
              </Link>
            );
          })}
        </nav>

        {/* Actions à droite */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={openSearch}
            aria-label="Rechercher"
            className="hidden h-9 items-center gap-2 rounded-full border border-white/10 bg-card px-3 text-xs text-muted-foreground transition-colors hover:border-white/20 hover:text-foreground sm:inline-flex"
          >
            <Search className="size-3.5" strokeWidth={1.75} />
            <span className="hidden lg:inline">Rechercher</span>
            <Kbd className="hidden lg:inline-flex">⌘K</Kbd>
          </button>

          <Tooltip>
            <TooltipTrigger
              render={
                <button
                  type="button"
                  onClick={assistant.toggle}
                  aria-pressed={assistant.open}
                  aria-label="Assistant"
                  className={cn(
                    "grid size-9 place-items-center rounded-full border transition-colors",
                    assistant.open
                      ? "border-primary/40 bg-amber-soft text-amber-text"
                      : "border-white/10 bg-card text-muted-foreground hover:border-white/20 hover:text-foreground",
                  )}
                >
                  <AssistantGlyph className="size-4" />
                </button>
              }
            />
            <TooltipContent>
              Assistant <Kbd>⌘J</Kbd>
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger
              render={
                <Link
                  href="/reglages"
                  aria-label="Réglages"
                  aria-current={isActive("/reglages") ? "page" : undefined}
                  className={cn(
                    "hidden size-9 place-items-center rounded-full border transition-colors sm:grid",
                    isActive("/reglages")
                      ? "border-white/25 bg-foreground text-background"
                      : "border-white/10 bg-card text-muted-foreground hover:border-white/20 hover:text-foreground",
                  )}
                >
                  <Settings className="size-4" strokeWidth={1.75} />
                </Link>
              }
            />
            <TooltipContent>Réglages</TooltipContent>
          </Tooltip>

          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Ouvrir le menu"
            className="grid size-9 place-items-center rounded-full border border-white/10 bg-card text-muted-foreground transition-colors hover:border-white/20 hover:text-foreground md:hidden"
          >
            <Menu className="size-4" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      {/* Menu mobile */}
      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="right" className="w-72 border-l border-white/10 bg-sidebar p-0">
          <SheetHeader className="border-b border-white/8 px-5 py-4">
            <SheetTitle className="flex items-center">
              <BrandLogo className="h-5" />
            </SheetTitle>
          </SheetHeader>
          <div className="flex flex-col gap-1 p-3">
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                openSearch();
              }}
              className="flex h-10 items-center gap-3 rounded-lg px-3 text-sm text-muted-foreground transition-colors hover:bg-white/[0.05] hover:text-foreground"
            >
              <Search className="size-4" strokeWidth={1.75} />
              <span>Rechercher</span>
              <Kbd className="ml-auto">⌘K</Kbd>
            </button>
            <div className="my-1.5 border-t border-white/8" />
            {NAV.map(({ href, label, icon: Icon, exact }) => {
              const active = isActive(href, exact);
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setMenuOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors",
                    active ? "bg-foreground text-background" : "text-muted-foreground hover:bg-white/[0.05] hover:text-foreground",
                  )}
                >
                  <Icon className="size-4" strokeWidth={1.75} />
                  <span>{label}</span>
                </Link>
              );
            })}
            <div className="my-1.5 border-t border-white/8" />
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                assistant.toggle();
              }}
              className="flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-white/[0.05] hover:text-foreground"
            >
              <AssistantGlyph className="size-4" />
              <span>Assistant</span>
              <Kbd className="ml-auto">⌘J</Kbd>
            </button>
            <Link
              href="/reglages"
              onClick={() => setMenuOpen(false)}
              className={cn(
                "flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors",
                isActive("/reglages") ? "bg-foreground text-background" : "text-muted-foreground hover:bg-white/[0.05] hover:text-foreground",
              )}
            >
              <Settings className="size-4" strokeWidth={1.75} />
              <span>Réglages</span>
            </Link>
          </div>
        </SheetContent>
      </Sheet>
    </header>
  );
}

export function Shell({ children, searchItems }: { children: React.ReactNode; searchItems: SearchItem[] }) {
  const pathname = usePathname();
  const focus = FOCUS.test(pathname);

  const content = (
    <div className="flex min-h-0 flex-1">
      <main id="content" tabIndex={-1} className="relative min-w-0 flex-1 overflow-y-auto focus-visible:outline-none">
        {!focus && (
          <>
            <div aria-hidden className="workbench-grid pointer-events-none absolute inset-x-0 top-0 h-80" />
            <div className="relative z-10">
              <TopNav />
            </div>
          </>
        )}
        <div className="relative z-10">{children}</div>
      </main>
      <AssistantPanel />
    </div>
  );

  return (
    <>
      <NavProgress />
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-1.5 focus:text-primary-foreground"
      >
        Aller au contenu
      </a>
      <div className="flex h-dvh flex-col overflow-hidden bg-background">{content}</div>
      <SearchPalette items={searchItems} />
    </>
  );
}
