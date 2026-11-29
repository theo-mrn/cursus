import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { and, desc, eq, isNotNull, sql } from "drizzle-orm";
import { activityDays, db, labTaskResults, lessonNotes, lessonProgress, LOCAL_USER_ID, quizAttempts } from "@/db";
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

/** Tâches validées de tous les labs, en une requête par rendu de page. */
const getAllLabResults = cache(async (): Promise<{ available: boolean; byLab: Map<string, Set<number>> }> => {
  await connection();
  try {
    const rows = await db
      .select({ labId: labTaskResults.labId, taskIndex: labTaskResults.taskIndex })
      .from(labTaskResults)
      .where(eq(labTaskResults.userId, LOCAL_USER_ID));
    const byLab = new Map<string, Set<number>>();
    for (const r of rows) byLab.set(r.labId, (byLab.get(r.labId) ?? new Set()).add(r.taskIndex));
    return { available: true, byLab };
  } catch {
    return { available: false, byLab: new Map() };
  }
});

/** Index des tâches validées pour un lab. */
export async function getLabResults(labId: string): Promise<{ available: boolean; passed: Set<number> }> {
  const { available, byLab } = await getAllLabResults();
  return { available, passed: new Set(byLab.get(labId)) };
}

/**
 * Série : nombre de jours consécutifs d'activité, en comptant aujourd'hui
 * (ou hier, si rien n'a encore été fait aujourd'hui : la série n'est pas perdue).
 */
export const getStreak = cache(async (): Promise<number> => {
  await connection();
  try {
    const rows = await db
      .select({ day: activityDays.day })
      .from(activityDays)
      .where(eq(activityDays.userId, LOCAL_USER_ID))
      .orderBy(desc(activityDays.day))
      .limit(400);
    const days = new Set(rows.map((r) => r.day));
    const iso = (d: Date) => d.toISOString().slice(0, 10);
    const cursor = new Date();
    if (!days.has(iso(cursor))) cursor.setUTCDate(cursor.getUTCDate() - 1);
    let streak = 0;
    while (days.has(iso(cursor))) {
      streak++;
      cursor.setUTCDate(cursor.getUTCDate() - 1);
    }
    return streak;
  } catch {
    return 0;
  }
});

/** Jours actifs depuis `days` jours (format AAAA-MM-JJ). */
export async function getActivityDays(days = 120): Promise<Set<string>> {
  await connection();
  try {
    const rows = await db
      .select({ day: activityDays.day })
      .from(activityDays)
      .where(and(eq(activityDays.userId, LOCAL_USER_ID), sql`${activityDays.day} > current_date - ${days}::int`));
    return new Set(rows.map((r) => r.day));
  } catch {
    return new Set();
  }
}

export async function getQuizHistory(limit = 20) {
  await connection();
  try {
    return await db
      .select({ quizId: quizAttempts.quizId, lessonId: quizAttempts.lessonId, score: quizAttempts.score, total: quizAttempts.total, createdAt: quizAttempts.createdAt })
      .from(quizAttempts)
      .where(eq(quizAttempts.userId, LOCAL_USER_ID))
      .orderBy(desc(quizAttempts.createdAt))
      .limit(limit);
  } catch {
    return [];
  }
}

export async function getLessonNote(lessonId: string): Promise<{ available: boolean; content: string }> {
  await connection();
  try {
    const [row] = await db
      .select({ content: lessonNotes.content })
      .from(lessonNotes)
      .where(and(eq(lessonNotes.userId, LOCAL_USER_ID), eq(lessonNotes.lessonId, lessonId)));
    return { available: true, content: row?.content ?? "" };
  } catch {
    return { available: false, content: "" };
  }
}

export async function getAllNotes() {
  await connection();
  try {
    return await db
      .select({ lessonId: lessonNotes.lessonId, content: lessonNotes.content, updatedAt: lessonNotes.updatedAt })
      .from(lessonNotes)
      .where(eq(lessonNotes.userId, LOCAL_USER_ID))
      .orderBy(desc(lessonNotes.updatedAt));
  } catch {
    return [];
  }
}
