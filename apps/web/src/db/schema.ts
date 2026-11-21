import {
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

/**
 * Mono-utilisateur pour l'instant : toutes les lignes portent user_id = 'local'.
 * Le jour où on passe en multi-utilisateurs, il suffira d'ajouter une table users
 * et de remplacer LOCAL_USER_ID par l'id de session.
 */
export const LOCAL_USER_ID = "local";

export const lessonProgress = pgTable(
  "lesson_progress",
  {
    userId: text("user_id").notNull().default(LOCAL_USER_ID),
    lessonId: text("lesson_id").notNull(),
    firstVisitedAt: timestamp("first_visited_at", { withTimezone: true }).notNull().defaultNow(),
    lastVisitedAt: timestamp("last_visited_at", { withTimezone: true }).notNull().defaultNow(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.lessonId] }),
    index("lesson_progress_last_visited_idx").on(t.userId, t.lastVisitedAt),
  ],
);

export const quizAttempts = pgTable(
  "quiz_attempts",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").notNull().default(LOCAL_USER_ID),
    lessonId: text("lesson_id").notNull(),
    quizId: text("quiz_id").notNull(),
    score: integer("score").notNull(),
    total: integer("total").notNull(),
    answers: jsonb("answers").$type<number[][]>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("quiz_attempts_user_quiz_idx").on(t.userId, t.quizId)],
);
