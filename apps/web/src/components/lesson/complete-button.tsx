"use client";

import { useOptimistic, useState, useTransition } from "react";
import { Check, CheckCircle2 } from "lucide-react";
import { setLessonCompleted } from "@/app/actions";
import { Button } from "@/components/ui/button";

export function CompleteButton({ lessonId, completed }: { lessonId: string; completed: boolean }) {
  const [optimistic, setOptimistic] = useOptimistic(completed);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function toggle() {
    setError(null);
    startTransition(async () => {
      setOptimistic(!optimistic);
      const res = await setLessonCompleted(lessonId, !optimistic);
      if (!res.ok) setError(res.error);
    });
  }

  return (
    <div className="flex flex-col items-start gap-1.5">
      {optimistic ? (
        <Button variant="outline" size="lg" onClick={toggle} disabled={pending} className="border-success/40 text-success hover:text-success">
          <CheckCircle2 data-icon="inline-start" />
          Leçon terminée
        </Button>
      ) : (
        <Button size="lg" onClick={toggle} disabled={pending}>
          <Check data-icon="inline-start" />
          Marquer comme terminée
        </Button>
      )}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
