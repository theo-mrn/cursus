"use server";

import { refresh } from "next/cache";
import { and, eq, inArray, sql } from "drizzle-orm";
import { activityDays, db, labTaskResults, lessonNotes, lessonProgress, LOCAL_USER_ID, quizAttempts } from "@/db";
import { getLab, getLabs } from "@/lib/content/labs";
import { getLessonMeta, getQuiz, getTrack } from "@/lib/content/loader";
import { SANDBOX_URL, SESSION_ID } from "@/lib/sandbox";
import { QUIZ_PASS_RATIO } from "@/lib/site";

type ActionResult = { ok: true } | { ok: false; error: string };

const DB_ERROR = "Base de données injoignable. Lance `pnpm db:up` puis réessaie.";

/** Note le jour comme actif (série de jours). Silencieux si la base ne répond pas. */
async function markActiveDay() {
  try {
    await db.insert(activityDays).values({ userId: LOCAL_USER_ID, day: sql`current_date` }).onConflictDoNothing();
  } catch {}
}

/** Marque une leçon terminée (ou non) ; la date de première validation est conservée. */
function writeCompletion(lessonId: string, completed = true) {
  return db
    .insert(lessonProgress)
    .values({ userId: LOCAL_USER_ID, lessonId, completedAt: completed ? new Date() : null })
    .onConflictDoUpdate({
      target: [lessonProgress.userId, lessonProgress.lessonId],
      set: { completedAt: completed ? sql`coalesce(${lessonProgress.completedAt}, now())` : null },
    });
}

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
    await markActiveDay();
    return { ok: true };
  } catch {
    return { ok: false, error: DB_ERROR };
  }
}

export async function setLessonCompleted(lessonId: string, completed: boolean): Promise<ActionResult> {
  assertLesson(lessonId);
  try {
    await writeCompletion(lessonId, completed);
  } catch {
    return { ok: false, error: DB_ERROR };
  }
  if (completed) await markActiveDay();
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
    if (lesson.type === "quiz" && score / total >= (getQuiz(lesson)?.passRatio ?? QUIZ_PASS_RATIO)) {
      await writeCompletion(input.lessonId);
    }
  } catch {
    return { ok: false, error: DB_ERROR };
  }
  await markActiveDay();
  refresh();
  return { ok: true };
}

type CheckResult =
  | { ok: true; passed: boolean; passedTasks: number[]; labCompleted: boolean }
  | { ok: false; error: string };

/**
 * Demande au service sandbox de vérifier une tâche, puis enregistre le résultat.
 * Quand toutes les tâches sont validées, la leçon qui contient le lab est terminée.
 */
export async function checkLabTask(input: { labId: string; sessionId: string; taskIndex: number; answer?: string }): Promise<CheckResult> {
  const lab = getLab(input.labId);
  if (!lab || !lab.tasks[input.taskIndex]) return { ok: false, error: "Lab ou tâche inconnu." };
  if (!SESSION_ID.test(input.sessionId)) return { ok: false, error: "Session invalide." };

  let passed: boolean;
  try {
    const res = await fetch(`${SANDBOX_URL}/sessions/${input.sessionId}/tasks/${input.taskIndex}/check`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ answer: input.answer }),
      signal: AbortSignal.timeout(40_000),
    });
    const data = (await res.json()) as { passed?: boolean; error?: string };
    if (!res.ok) return { ok: false, error: data.error ?? "La vérification a échoué." };
    passed = Boolean(data.passed);
  } catch {
    return { ok: false, error: "Le service de sandbox ne répond pas." };
  }

  await markActiveDay();
  try {
    if (passed) {
      await db
        .insert(labTaskResults)
        .values({ userId: LOCAL_USER_ID, labId: lab.id, taskIndex: input.taskIndex })
        .onConflictDoNothing();
    }
    const rows = await db
      .select({ taskIndex: labTaskResults.taskIndex })
      .from(labTaskResults)
      .where(and(eq(labTaskResults.userId, LOCAL_USER_ID), eq(labTaskResults.labId, lab.id)));
    const passedTasks = rows.map((r) => r.taskIndex).sort((a, b) => a - b);
    const labCompleted = passedTasks.length >= lab.tasks.length;

    if (labCompleted && lab.lesson) {
      await writeCompletion(lab.lesson.id);
    }
    return { ok: true, passed, passedTasks, labCompleted };
  } catch {
    // La vérification a bien eu lieu : on renvoie le résultat même sans base.
    return { ok: true, passed, passedTasks: [], labCompleted: false };
  }
}

/** Efface les tâches validées d'un lab (pour le refaire depuis le début). */
export async function resetLabProgress(labId: string): Promise<ActionResult> {
  if (!getLab(labId)) return { ok: false, error: "Lab inconnu." };
  try {
    await db
      .delete(labTaskResults)
      .where(and(eq(labTaskResults.userId, LOCAL_USER_ID), eq(labTaskResults.labId, labId)));
    return { ok: true };
  } catch {
    return { ok: false, error: DB_ERROR };
  }
}

/** Enregistre (ou efface, si vide) la note personnelle d'une leçon. */
export async function saveLessonNote(lessonId: string, content: string): Promise<ActionResult> {
  assertLesson(lessonId);
  const text = content.slice(0, 20_000);
  try {
    if (!text.trim()) {
      await db.delete(lessonNotes).where(and(eq(lessonNotes.userId, LOCAL_USER_ID), eq(lessonNotes.lessonId, lessonId)));
    } else {
      await db
        .insert(lessonNotes)
        .values({ userId: LOCAL_USER_ID, lessonId, content: text })
        .onConflictDoUpdate({ target: [lessonNotes.userId, lessonNotes.lessonId], set: { content: text, updatedAt: sql`now()` } });
    }
    return { ok: true };
  } catch {
    return { ok: false, error: DB_ERROR };
  }
}

/**
 * Remet la progression à zéro : d'un cours (`trackSlug`) ou de tout (null).
 * Les notes sont gardées sauf demande explicite.
 */
export async function resetProgress(trackSlug: string | null, { notes = false }: { notes?: boolean } = {}): Promise<ActionResult> {
  try {
    if (trackSlug === null) {
      await db.transaction(async (tx) => {
        await tx.delete(lessonProgress).where(eq(lessonProgress.userId, LOCAL_USER_ID));
        await tx.delete(quizAttempts).where(eq(quizAttempts.userId, LOCAL_USER_ID));
        await tx.delete(labTaskResults).where(eq(labTaskResults.userId, LOCAL_USER_ID));
        await tx.delete(activityDays).where(eq(activityDays.userId, LOCAL_USER_ID));
        if (notes) await tx.delete(lessonNotes).where(eq(lessonNotes.userId, LOCAL_USER_ID));
      });
    } else {
      const track = getTrack(trackSlug);
      if (!track) return { ok: false, error: "Cours inconnu." };
      const lessonIds = track.lessons.map((l) => l.id);
      const labIds = getLabs()
        .filter((l) => l.lesson?.trackSlug === trackSlug)
        .map((l) => l.id);
      if (!lessonIds.length) return { ok: true };
      await db.transaction(async (tx) => {
        await tx.delete(lessonProgress).where(and(eq(lessonProgress.userId, LOCAL_USER_ID), inArray(lessonProgress.lessonId, lessonIds)));
        await tx.delete(quizAttempts).where(and(eq(quizAttempts.userId, LOCAL_USER_ID), inArray(quizAttempts.lessonId, lessonIds)));
        if (labIds.length) await tx.delete(labTaskResults).where(and(eq(labTaskResults.userId, LOCAL_USER_ID), inArray(labTaskResults.labId, labIds)));
        if (notes) await tx.delete(lessonNotes).where(and(eq(lessonNotes.userId, LOCAL_USER_ID), inArray(lessonNotes.lessonId, lessonIds)));
      });
    }
  } catch {
    return { ok: false, error: DB_ERROR };
  }
  refresh();
  return { ok: true };
}

/** Arrête tous les labs en cours (libère la mémoire des clusters). */
export async function stopAllLabs(): Promise<ActionResult & { stopped?: number }> {
  try {
    const res = await fetch(`${SANDBOX_URL}/sessions`, { cache: "no-store" });
    const list = (await res.json()) as { id: string }[];
    await Promise.all(list.map((s) => fetch(`${SANDBOX_URL}/sessions/${encodeURIComponent(s.id)}`, { method: "DELETE" })));
    refresh();
    return { ok: true, stopped: list.length };
  } catch {
    return { ok: false, error: "Service des labs injoignable. Lance `pnpm dev:sandbox`." };
  }
}
