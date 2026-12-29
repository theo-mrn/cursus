import { Suspense } from "react";
import type { Metadata } from "next";
import { LabsDirectory, type LabChapterGroup } from "@/components/lab/labs-list";
import { Page, PageHeading } from "@/components/shell/page";
import { ListSkeleton } from "@/components/loading/skeletons";
import { getLabs } from "@/lib/content/labs";
import { getTracks } from "@/lib/content/loader";
import { machineCount } from "@/lib/environments";
import { cleanLabTitle, pad } from "@/lib/format";
import { getLabResults } from "@/lib/progress";

export const metadata: Metadata = { title: "Labs" };

async function LabsContent() {
  const tracks = getTracks();
  const labs = getLabs();

  // Associe chaque lab à son vrai numéro et titre de chapitre.
  const chapterMeta = new Map<string, { index: string; order: number; title: string }>();
  let order = 0;
  for (const t of tracks) {
    t.modules.forEach((m, mi) => {
      chapterMeta.set(`${t.slug}/${m.slug}`, { index: pad(mi + 1), order: order++, title: m.title });
    });
  }

  const withResults = await Promise.all(
    labs.map(async (lab) => {
      const res = await getLabResults(lab.id);
      const key = lab.lesson ? `${lab.lesson.trackSlug}/${lab.lesson.moduleSlug}` : "autres";
      const meta = chapterMeta.get(key) ?? { index: "—", order: 999, title: "Autres labs" };
      return {
        groupKey: key,
        groupIndex: meta.index,
        groupOrder: meta.order,
        groupTitle: meta.title,
        entry: {
          id: lab.id,
          title: cleanLabTitle(lab.title),
          href: lab.href,
          total: lab.tasks.length,
          passed: res.passed.size,
          machines: machineCount(lab.environment, lab.nodes.length),
        },
      };
    }),
  );

  const map = new Map<string, LabChapterGroup & { order: number }>();
  for (const item of withResults) {
    const existing = map.get(item.groupKey);
    if (existing) existing.labs.push(item.entry);
    else map.set(item.groupKey, { key: item.groupKey, index: item.groupIndex, order: item.groupOrder, title: item.groupTitle, labs: [item.entry] });
  }

  const groups: LabChapterGroup[] = [...map.values()]
    .sort((a, b) => a.order - b.order)
    .map(({ key, index, title, labs: groupLabs }) => ({ key, index, title, labs: groupLabs }));

  return <LabsDirectory groups={groups} />;
}

export default function LabsPage() {
  return (
    <Page>
      <PageHeading title="Labs" description="Un vrai environnement par exercice, cluster Kubernetes ou Wazuh, avec vérifications automatiques." />
      <Suspense fallback={<ListSkeleton rows={8} />}>
        <LabsContent />
      </Suspense>
    </Page>
  );
}
