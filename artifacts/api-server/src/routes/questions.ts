import { Router } from "express";
import { db, questionsTable } from "@workspace/db";
import { eq, and, SQL } from "drizzle-orm";
import { ListQuestionsQueryParams, CreateQuestionBody } from "@workspace/api-zod";

const router = Router();

router.get("/questions", async (req, res) => {
  const parsed = ListQuestionsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query params" });
    return;
  }

  const { category, difficulty } = parsed.data;
  const filters: SQL[] = [];
  if (category) filters.push(eq(questionsTable.category, category));
  if (difficulty) filters.push(eq(questionsTable.difficulty, difficulty));

  const rows = await db
    .select()
    .from(questionsTable)
    .where(filters.length > 0 ? and(...filters) : undefined)
    .orderBy(questionsTable.createdAt);

  res.json(rows.map(q => ({
    ...q,
    createdAt: q.createdAt.toISOString(),
  })));
});

router.post("/questions", async (req, res) => {
  const parsed = CreateQuestionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid body" });
    return;
  }

  const [question] = await db.insert(questionsTable).values(parsed.data).returning();
  res.status(201).json({ ...question, createdAt: question.createdAt.toISOString() });
});

router.get("/questions/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(404).json(); return; }

  const [question] = await db.select().from(questionsTable).where(eq(questionsTable.id, id));
  if (!question) { res.status(404).json(); return; }

  res.json({ ...question, createdAt: question.createdAt.toISOString() });
});

export default router;
