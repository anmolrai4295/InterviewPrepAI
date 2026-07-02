import { pgTable, serial, integer } from "drizzle-orm/pg-core";
import { sessionsTable } from "./sessions";
import { questionsTable } from "./questions";

export const sessionQuestionsTable = pgTable("session_questions", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id").notNull().references(() => sessionsTable.id, { onDelete: "cascade" }),
  questionId: integer("question_id").notNull().references(() => questionsTable.id, { onDelete: "cascade" }),
  position: integer("position").notNull().default(0),
});

export type SessionQuestion = typeof sessionQuestionsTable.$inferSelect;
