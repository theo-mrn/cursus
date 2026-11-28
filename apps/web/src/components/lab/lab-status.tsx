import { Check } from "lucide-react";
import { Badge } from "@/components/ui/cursus-badge";
import { getLabResults } from "@/lib/progress";

/** Avancement d'un lab : « Réussi », « 2/5 », ou « À faire » (si `todo`). À placer dans un Suspense. */
export async function LabStatusBadge({ id, total, todo = false }: { id: string; total: number; todo?: boolean }) {
  const { available, passed } = await getLabResults(id);
  if (!available) return null;
  if (passed.size >= total)
    return (
      <Badge tone="success">
        <Check data-icon="inline-start" />
        Réussi
      </Badge>
    );
  if (passed.size) return <Badge className="tabular-nums">{`${passed.size}/${total}`}</Badge>;
  return todo ? <Badge>À faire</Badge> : null;
}
