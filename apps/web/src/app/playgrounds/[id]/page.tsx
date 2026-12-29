import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AssistantContextSetter } from "@/components/assistant/assistant-context-setter";
import { LabWorkspace } from "@/components/lab/lab-workspace";
import { AppBar } from "@/components/lesson/app-bar";
import { LabSkeleton } from "@/components/loading/skeletons";
import { getPlayground, getPlaygrounds } from "@/lib/content/labs";

type Props = PageProps<"/playgrounds/[id]">;

const name = (ref: string) => ref.split("/").pop()!;

export function generateStaticParams() {
  return getPlaygrounds().map((p) => ({ id: name(p.id) }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const playground = getPlayground((await params).id);
  return playground ? { title: `Playground · ${playground.title}` } : {};
}

export default function PlaygroundPage({ params }: Props) {
  return (
    <Suspense fallback={<LabSkeleton playground />}>
      <PlaygroundView params={params} />
    </Suspense>
  );
}

/** Playground : un cluster libre, sans questions (les labs des cours s'ouvrent dans le lecteur du cours). */
async function PlaygroundView({ params }: Pick<Props, "params">) {
  const playground = getPlayground((await params).id);
  if (!playground) notFound();
  const info = { ...playground };
  delete info.lesson;

  return (
    <div className="flex h-dvh flex-col">
      <AssistantContextSetter title={`Playground · ${playground.title}`} page={{ kind: "lab", labId: playground.id }} />
      <AppBar crumbs={[{ label: "Playgrounds", href: "/playgrounds" }]} title={playground.title} />
      <LabWorkspace lab={info} initialPassed={[]} />
    </div>
  );
}
