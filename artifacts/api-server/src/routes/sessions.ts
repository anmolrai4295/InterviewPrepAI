import { Router } from "express";
import { db, sessionsTable, sessionQuestionsTable, questionsTable, attemptsTable } from "@workspace/db";
import { eq, sql, inArray } from "drizzle-orm";
import { CreateSessionBody } from "@workspace/api-zod";

const router = Router();

function formatSession(s: typeof sessionsTable.$inferSelect, totalQuestions: number, answeredQuestions: number) {
  return {
    id: s.id,
    title: s.title,
    status: s.status,
    category: s.category,
    totalQuestions,
    answeredQuestions,
    averageScore: s.averageScore ?? null,
    createdAt: s.createdAt.toISOString(),
    completedAt: s.completedAt ? s.completedAt.toISOString() : null,
  };
}

router.get("/sessions", async (req, res) => {
  const sessions = await db.select().from(sessionsTable).orderBy(sessionsTable.createdAt);
  const sessionIds = sessions.map(s => s.id);
  if (sessionIds.length === 0) { res.json([]); return; }

  const questionCounts = await db
    .select({ sessionId: sessionQuestionsTable.sessionId, count: sql<number>`count(*)::int` })
    .from(sessionQuestionsTable)
    .where(inArray(sessionQuestionsTable.sessionId, sessionIds))
    .groupBy(sessionQuestionsTable.sessionId);

  const attemptCounts = await db
    .select({ sessionId: attemptsTable.sessionId, count: sql<number>`count(*)::int` })
    .from(attemptsTable)
    .where(inArray(attemptsTable.sessionId, sessionIds))
    .groupBy(attemptsTable.sessionId);

  const qCountMap = Object.fromEntries(questionCounts.map(r => [r.sessionId, r.count]));
  const aCountMap = Object.fromEntries(attemptCounts.map(r => [r.sessionId, r.count]));

  res.json(sessions.map(s => formatSession(s, qCountMap[s.id] ?? 0, aCountMap[s.id] ?? 0)));
});

router.post("/sessions", async (req, res) => {
  const parsed = CreateSessionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid body" });
    return;
  }

  const { title, category, questionIds } = parsed.data;
  let resolvedIds: number[] = questionIds ?? [];

  if (resolvedIds.length === 0) {
    const filter = category ? eq(questionsTable.category, category) : undefined;
    const qs = await db.select({ id: questionsTable.id }).from(questionsTable).where(filter).limit(5);
    resolvedIds = qs.map(q => q.id);
  }

  const [session] = await db.insert(sessionsTable).values({ title, category: category ?? null }).returning();

  if (resolvedIds.length > 0) {
    await db.insert(sessionQuestionsTable).values(
      resolvedIds.map((qId, i) => ({ sessionId: session.id, questionId: qId, position: i }))
    );
  }

  res.status(201).json(formatSession(session, resolvedIds.length, 0));
});

router.get("/sessions/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(404).json(); return; }

  const [session] = await db.select().from(sessionsTable).where(eq(sessionsTable.id, id));
  if (!session) { res.status(404).json(); return; }

  // Get all questions assigned to this session (in order)
  const sqRows = await db
    .select()
    .from(sessionQuestionsTable)
    .where(eq(sessionQuestionsTable.sessionId, id))
    .orderBy(sessionQuestionsTable.position);

  const questionIds = sqRows.map(r => r.questionId);

  const questions = questionIds.length > 0
    ? await db.select().from(questionsTable).where(inArray(questionsTable.id, questionIds))
    : [];

  const questionMap = Object.fromEntries(questions.map(q => [q.id, q]));

  // Completed attempts
  const completedAttempts = await db.select().from(attemptsTable).where(eq(attemptsTable.sessionId, id));
  const answeredQuestionIds = new Set(completedAttempts.map(a => a.questionId));

  // Build attempts list: real completed ones + placeholder pending ones
  const formattedCompleted = completedAttempts.map(a => ({
    id: a.id,
    sessionId: a.sessionId,
    questionId: a.questionId,
    answer: a.answer,
    score: a.score,
    feedback: a.feedback,
    strengths: a.strengths,
    improvements: a.improvements,
    createdAt: a.createdAt.toISOString(),
    question: questionMap[a.questionId]
      ? { ...questionMap[a.questionId], createdAt: questionMap[a.questionId].createdAt.toISOString() }
      : null,
  }));

  // Pending questions as placeholder attempts (answer = "" signals unanswered)
  const pendingAttempts = sqRows
    .filter(sq => !answeredQuestionIds.has(sq.questionId))
    .map((sq, i) => ({
      id: -(sq.id), // negative id signals pending
      sessionId: id,
      questionId: sq.questionId,
      answer: "",
      score: 0,
      feedback: "",
      strengths: [] as string[],
      improvements: [] as string[],
      createdAt: "",
      question: questionMap[sq.questionId]
        ? { ...questionMap[sq.questionId], createdAt: questionMap[sq.questionId].createdAt.toISOString() }
        : null,
    }));

  const allAttempts = [...formattedCompleted, ...pendingAttempts];

  res.json({
    ...formatSession(session, questionIds.length, completedAttempts.length),
    attempts: allAttempts,
  });
});

router.patch("/sessions/:id/complete", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(404).json(); return; }

  const attempts = await db.select().from(attemptsTable).where(eq(attemptsTable.sessionId, id));
  const avgScore = attempts.length > 0
    ? attempts.reduce((sum, a) => sum + a.score, 0) / attempts.length
    : null;

  const [updated] = await db
    .update(sessionsTable)
    .set({ status: "completed", completedAt: new Date(), averageScore: avgScore ?? undefined })
    .where(eq(sessionsTable.id, id))
    .returning();

  if (!updated) { res.status(404).json(); return; }

  const [qCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(sessionQuestionsTable)
    .where(eq(sessionQuestionsTable.sessionId, id));

  res.json(formatSession(updated, qCount?.count ?? 0, attempts.length));
});

export default router;
