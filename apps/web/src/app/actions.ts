"use server";

import { refresh } from "next/cache";
import { sql } from "drizzle-orm";
import { db, lessonProgress, LOCAL_USER_ID, quizAttempts } from "@/db";
import { getLessonMeta } from "@/lib/content/loader";
import { QUIZ_PASS_RATIO } from "@/lib/site";

type ActionResult = { ok: true } | { ok: false; error: string };

const DB_ERROR = "Base de données injoignable. Lance `pnpm db:up` puis réessaie.";

function assertLesson(lessonId: string) {
  const lesson = getLessonMeta(lessonId);
  if (!lesson) throw new Error(`Leçon inconnue : ${lessonId}`);
  return lesson;
}

/** Enregistre le passage sur une leçon (pour « Reprendre où tu t'étais arrêté »). */
export async function recordVisit(lessonId: string): Promise<ActionResult> {
  assertLesson(lessonId);
  try {
    await db
      .insert(lessonProgress)
      .values({ userId: LOCAL_USER_ID, lessonId })
      .onConflictDoUpdate({
        target: [lessonProgress.userId, lessonProgress.lessonId],
        set: { lastVisitedAt: sql`now()` },
      });
    return { ok: true };
  } catch {
    return { ok: false, error: DB_ERROR };
  }
}

export async function setLessonCompleted(lessonId: string, completed: boolean): Promise<ActionResult> {
  assertLesson(lessonId);
  try {
    await db
      .insert(lessonProgress)
      .values({ userId: LOCAL_USER_ID, lessonId, completedAt: completed ? new Date() : null })
      .onConflictDoUpdate({
        target: [lessonProgress.userId, lessonProgress.lessonId],
        set: { completedAt: completed ? sql`coalesce(${lessonProgress.completedAt}, now())` : null },
      });
  } catch {
    return { ok: false, error: DB_ERROR };
  }
  refresh();
  return { ok: true };
}

export async function saveQuizAttempt(input: {
  lessonId: string;
  quizId: string;
  answers: number[][];
  score: number;
  total: number;
}): Promise<ActionResult> {
  const lesson = assertLesson(input.lessonId);
  const { score, total, answers } = input;
  if (!Number.isInteger(score) || !Number.isInteger(total) || total <= 0 || score < 0 || score > total) {
    return { ok: false, error: "Score invalide." };
  }
  if (!Array.isArray(answers) || answers.length !== total) {
    return { ok: false, error: "Réponses invalides." };
  }

  try {
    await db.insert(quizAttempts).values({
      userId: LOCAL_USER_ID,
      lessonId: input.lessonId,
      quizId: input.quizId.slice(0, 200),
      score,
      total,
      answers,
    });

    // Un QCM réussi valide automatiquement la leçon « QCM ».
    if (lesson.type === "quiz" && score / total >= QUIZ_PASS_RATIO) {
      await db
        .insert(lessonProgress)
        .values({ userId: LOCAL_USER_ID, lessonId: input.lessonId, completedAt: new Date() })
        .onConflictDoUpdate({
          target: [lessonProgress.userId, lessonProgress.lessonId],
          set: { completedAt: sql`coalesce(${lessonProgress.completedAt}, now())` },
        });
    }
  } catch {
    return { ok: false, error: DB_ERROR };
  }
  refresh();
  return { ok: true };
}
