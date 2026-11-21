"use client";

import { useEffect } from "react";
import { recordVisit } from "@/app/actions";

/** Mémorise la dernière leçon ouverte (pour « Reprendre » sur le tableau de bord). */
export function VisitTracker({ lessonId }: { lessonId: string }) {
  useEffect(() => {
    void recordVisit(lessonId);
  }, [lessonId]);
  return null;
}
