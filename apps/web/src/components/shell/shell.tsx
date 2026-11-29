"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, ChartNoAxesColumn, Container, FlaskConical, LayoutDashboard, Search, Settings } from "lucide-react";
import { AssistantMark } from "@/components/assistant/assistant-mark";
import { AssistantPanel } from "@/components/assistant/assistant-panel";
import { useAssistant } from "@/components/assistant/assistant-provider";
import { Kbd } from "@/components/ui/kbd";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { BrandLogo } from "./brand";
import { openSearch, SearchPalette, type SearchItem } from "./search";

const NAV = [
  { href: "/", label: "Mon espace", icon: LayoutDashboard, exact: true },
  { href: "/parcours", label: "Catalogue", icon: BookOpen },
  { href: "/labs", label: "Labs", icon: FlaskConical },
  { href: "/playgrounds", label: "Playgrounds", icon: Container },
  { href: "/progression", label: "Progression", icon: ChartNoAxesColumn },
];

/** Leçon et lab : plein écran, avec leur propre barre d'app. */
const FOCUS = /^\/(parcours\/[^/]+\/[^/]+\/[^/]+|playgrounds\/[^/]+)$/;

function AppSidebar({ courses }: { courses: React.ReactNode }) {
  const pathname = usePathname();
  const assistant = useAssistant();
  const isActive = (href: string, exact?: boolean) => (exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`));

  return (
    <Sidebar>
      <SidebarHeader className="px-4 pt-5 pb-3">
        <Link href="/" aria-label="Cursus, accueil" className="flex">
          <BrandLogo />
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton onClick={openSearch} className="text-muted-foreground">
                  <Search />
                  <span>Rechercher</span>
                  <Kbd className="ml-auto">⌘K</Kbd>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        <SidebarGroup>
          <SidebarGroupLabel>Apprendre</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {NAV.map(({ href, label, icon: Icon, exact }) => (
                <SidebarMenuItem key={href}>
                  <SidebarMenuButton isActive={isActive(href, exact)} render={<Link href={href} />}>
                    <Icon />
                    <span>{label}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        <SidebarGroup>
          <SidebarGroupLabel>En cours</SidebarGroupLabel>
          <SidebarGroupContent>{courses}</SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton isActive={assistant.open} onClick={assistant.toggle}>
              <AssistantMark size="xs" className="-ml-0.5" />
              <span>Assistant</span>
              <Kbd className="ml-auto">⌘J</Kbd>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton isActive={isActive("/reglages")} render={<Link href="/reglages" />}>
              <Settings />
              <span>Réglages</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}

export function Shell({ children, searchItems, courses }: { children: React.ReactNode; searchItems: SearchItem[]; courses: React.ReactNode }) {
  const pathname = usePathname();
  const focus = FOCUS.test(pathname);

  const content = (
    <div className="flex min-h-0 flex-1">
      <main id="content" tabIndex={-1} className="min-w-0 flex-1 overflow-y-auto outline-none">
        {children}
      </main>
      <AssistantPanel />
    </div>
  );

  return (
    <>
      <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-1.5 focus:text-primary-foreground">
        Aller au contenu
      </a>
      {focus ? (
        <div className="flex h-dvh flex-col overflow-hidden bg-background">{content}</div>
      ) : (
        <SidebarProvider className="h-dvh overflow-hidden">
          <AppSidebar courses={courses} />
          <SidebarInset className="min-w-0 overflow-hidden">
            <header className="flex h-12 shrink-0 items-center gap-2 border-b px-3 md:hidden">
              <SidebarTrigger />
              <BrandLogo className="h-5" />
            </header>
            {content}
          </SidebarInset>
        </SidebarProvider>
      )}
      <SearchPalette items={searchItems} />
    </>
  );
}
