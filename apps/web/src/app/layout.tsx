import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { AssistantProvider } from "@/components/assistant/assistant-provider";
import { Suspense } from "react";
import { Shell } from "@/components/shell/shell";
import { SidebarCourses } from "@/components/shell/sidebar-courses";
import type { SearchItem } from "@/components/shell/search";
import { getLab, getLabIds } from "@/lib/content/labs";
import { getAllLessons, getTrack } from "@/lib/content/loader";
import { TooltipProvider } from "@/components/ui/tooltip";
import { siteConfig } from "@/lib/site";
import "./globals.css";

// Polices du thème Cursus v2 : Geist (interface, titres, texte) et Geist Mono
// (code, libellés, chiffres).
const geist = Geist({ variable: "--font-geist", subsets: ["latin"], display: "swap" });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: { default: siteConfig.name, template: `%s · ${siteConfig.name}` },
  description: siteConfig.description,
};

function buildSearchIndex(): SearchItem[] {
  const lessons: SearchItem[] = getAllLessons().map((l) => {
    const track = getTrack(l.trackSlug);
    const mod = track?.modules.find((m) => m.slug === l.moduleSlug);
    return { kind: l.type === "lab" ? "lab" : "lecon", title: l.title, subtitle: `${track?.title} · ${mod?.title}`, href: l.href, keywords: l.description };
  });
  // Les labs qui sont des étapes d'un cours y figurent déjà ; restent les playgrounds et labs autonomes.
  const labs: SearchItem[] = getLabIds().flatMap((id) => {
    const lab = getLab(id);
    return lab && !lab.lesson ? [{ kind: "lab" as const, title: lab.title, subtitle: lab.playground ? "Playground" : "Lab pratique", href: lab.href, keywords: lab.description }] : [];
  });
  return [...lessons, ...labs];
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" suppressHydrationWarning data-theme="dark" className={`${geist.variable} ${geistMono.variable} antialiased`}>
      <body>
        <TooltipProvider>
          <AssistantProvider>
            <Shell
              searchItems={buildSearchIndex()}
              courses={
                <Suspense fallback={null}>
                  <SidebarCourses />
                </Suspense>
              }
            >
              {children}
            </Shell>
          </AssistantProvider>
        </TooltipProvider>
      </body>
    </html>
  );
}
