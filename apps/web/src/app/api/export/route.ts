import { eq } from "drizzle-orm";
import { activityDays, db, labTaskResults, lessonNotes, lessonProgress, LOCAL_USER_ID, quizAttempts } from "@/db";

/** Export de toutes les données de progression, en JSON (sauvegarde ou migration). */
export async function GET() {
  try {
    const [lessons, quizzes, labs, days, notes] = await Promise.all([
      db.select().from(lessonProgress).where(eq(lessonProgress.userId, LOCAL_USER_ID)),
      db.select().from(quizAttempts).where(eq(quizAttempts.userId, LOCAL_USER_ID)),
      db.select().from(labTaskResults).where(eq(labTaskResults.userId, LOCAL_USER_ID)),
      db.select().from(activityDays).where(eq(activityDays.userId, LOCAL_USER_ID)),
      db.select().from(lessonNotes).where(eq(lessonNotes.userId, LOCAL_USER_ID)),
    ]);
    const exportedAt = new Date();
    const body = JSON.stringify({ app: "cursus", version: 1, exportedAt, lessons, quizzes, labs, activityDays: days, notes }, null, 2);
    return new Response(body, {
      headers: {
        "content-type": "application/json; charset=utf-8",
        "content-disposition": `attachment; filename="cursus-progression-${exportedAt.toISOString().slice(0, 10)}.json"`,
      },
    });
  } catch {
    return Response.json({ error: "Base de données injoignable. Lance `pnpm db:up` puis réessaie." }, { status: 503 });
  }
}
