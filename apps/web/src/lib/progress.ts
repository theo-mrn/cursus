import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { and, desc, eq, isNotNull } from "drizzle-orm";
import { db, lessonProgress, LOCAL_USER_ID, quizAttempts } from "@/db";
import { QUIZ_PASS_RATIO } from "@/lib/site";

export interface ProgressSnapshot {
  /** false si la base n'est pas joignable : l'UI s'affiche quand même, sans progression */
  available: boolean;
  completed: Set<string>;
  visited: Map<string, Date>;
  lastVisited?: { lessonId: string; at: Date };
}

/**
 * Progression de l'utilisateur. À appeler uniquement depuis un composant
 * enveloppé dans <Suspense> : c'est une donnée dynamique (lue à chaque requête).
 */
export const getProgress = cache(async (): Promise<ProgressSnapshot> => {
  await connection();
  try {
    const rows = await db
      .select()
      .from(lessonProgress)
      .where(eq(lessonProgress.userId, LOCAL_USER_ID))
      .orderBy(desc(lessonProgress.lastVisitedAt));

    return {
      available: true,
      completed: new Set(rows.filter((r) => r.completedAt).map((r) => r.lessonId)),
      visited: new Map(rows.map((r) => [r.lessonId, r.lastVisitedAt])),
      lastVisited: rows[0] ? { lessonId: rows[0].lessonId, at: rows[0].lastVisitedAt } : undefined,
    };
  } catch (error) {
    console.error("[progress] base de données injoignable :", (error as Error).message);
    return { available: false, completed: new Set(), visited: new Map() };
  }
});

export interface QuizStats {
  attempts: number;
  passedQuizzes: number;
  averageScore: number | null;
  best: Map<string, { score: number; total: number }>;
}

export const getQuizStats = cache(async (): Promise<QuizStats> => {
  await connection();
  try {
    const rows = await db.select().from(quizAttempts).where(eq(quizAttempts.userId, LOCAL_USER_ID));
    const best = new Map<string, { score: number; total: number }>();
    for (const r of rows) {
      const current = best.get(r.quizId);
      if (!current || r.score / r.total > current.score / current.total) {
        best.set(r.quizId, { score: r.score, total: r.total });
      }
    }
    const passedQuizzes = [...best.values()].filter((b) => b.score / b.total >= QUIZ_PASS_RATIO).length;
    const averageScore = rows.length
      ? Math.round((rows.reduce((acc, r) => acc + r.score / r.total, 0) / rows.length) * 100)
      : null;
    return { attempts: rows.length, passedQuizzes, averageScore, best };
  } catch {
    return { attempts: 0, passedQuizzes: 0, averageScore: null, best: new Map() };
  }
});

export async function getRecentCompletions(limit = 5) {
  await connection();
  try {
    return await db
      .select({ lessonId: lessonProgress.lessonId, completedAt: lessonProgress.completedAt })
      .from(lessonProgress)
      .where(and(eq(lessonProgress.userId, LOCAL_USER_ID), isNotNull(lessonProgress.completedAt)))
      .orderBy(desc(lessonProgress.completedAt))
      .limit(limit);
  } catch {
    return [];
  }
}
