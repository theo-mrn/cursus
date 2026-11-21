import type { Metadata } from "next";
import { GlossaryList } from "@/components/glossary-list";
import { getGlossary } from "@/lib/content/loader";

export const metadata: Metadata = { title: "Glossaire" };

export default function GlossaryPage() {
  const entries = getGlossary();
  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-8 lg:py-14">
      <header className="mb-8 space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Glossaire</h1>
        <p className="text-muted-foreground">
          Les termes officiels (souvent en anglais) que tu croiseras dans la doc et les commandes, expliqués en français.
        </p>
      </header>
      <GlossaryList entries={entries} />
    </main>
  );
}
