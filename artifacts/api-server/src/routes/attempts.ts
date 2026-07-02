import { Router } from "express";
import { db, attemptsTable, questionsTable, sessionsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { SubmitAttemptBody } from "@workspace/api-zod";
import OpenAI from "openai";

const router = Router();

function getOpenAIClient() {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_API_KEY not set");
  return new OpenAI({ apiKey });
}

async function generateFeedback(question: string, answer: string): Promise<{
  score: number;
  feedback: string;
  strengths: string[];
  improvements: string[];
}> {
  const client = getOpenAIClient();

  const prompt = `You are an expert interview coach. Evaluate the following interview answer.

Question: ${question}

Answer: ${answer}

Provide a structured evaluation. Return ONLY valid JSON with this exact shape:
{
  "score": <integer 0-100>,
  "feedback": "<one paragraph overall assessment>",
  "strengths": ["<strength 1>", "<strength 2>", "<strength 3>"],
  "improvements": ["<improvement 1>", "<improvement 2>", "<improvement 3>"]
}

Scoring guide:
- 0-49: Poor — missing key points, vague, or off-topic
- 50-74: Fair — covers basics but lacks depth or structure
- 75-89: Good — solid answer with good structure
- 90-100: Excellent — comprehensive, structured, with specific examples

Be specific and actionable in strengths and improvements. Keep each point concise (1-2 sentences).`;

  const response = await client.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [{ role: "user", content: prompt }],
    max_completion_tokens: 1024,
    response_format: { type: "json_object" },
  });

  const content = response.choices[0]?.message?.content ?? "{}";
  const parsed = JSON.parse(content);

  return {
    score: Math.min(100, Math.max(0, Math.round(parsed.score ?? 50))),
    feedback: parsed.feedback ?? "No feedback provided.",
    strengths: Array.isArray(parsed.strengths) ? parsed.strengths.slice(0, 5) : [],
    improvements: Array.isArray(parsed.improvements) ? parsed.improvements.slice(0, 5) : [],
  };
}

router.post("/sessions/:id/attempts", async (req, res) => {
  const sessionId = parseInt(req.params.id);
  if (isNaN(sessionId)) { res.status(404).json({ error: "Session not found" }); return; }

  const parsed = SubmitAttemptBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid body" });
    return;
  }

  const { questionId, answer } = parsed.data;

  const [session] = await db.select().from(sessionsTable).where(eq(sessionsTable.id, sessionId));
  if (!session) { res.status(404).json({ error: "Session not found" }); return; }

  const [question] = await db.select().from(questionsTable).where(eq(questionsTable.id, questionId));
  if (!question) { res.status(404).json({ error: "Question not found" }); return; }

  let feedbackData = {
    score: 50,
    feedback: "AI feedback is unavailable — OPENAI_API_KEY not configured.",
    strengths: ["Answer was submitted successfully"],
    improvements: ["Configure OPENAI_API_KEY for real AI feedback"],
  };

  try {
    feedbackData = await generateFeedback(question.title, answer);
  } catch (err) {
    req.log.warn({ err }, "AI feedback generation failed, using fallback");
  }

  const [attempt] = await db.insert(attemptsTable).values({
    sessionId,
    questionId,
    answer,
    ...feedbackData,
  }).returning();

  res.status(201).json({
    ...attempt,
    question: { ...question, createdAt: question.createdAt.toISOString() },
    createdAt: attempt.createdAt.toISOString(),
  });
});

router.get("/attempts/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(404).json(); return; }

  const [attempt] = await db.select().from(attemptsTable).where(eq(attemptsTable.id, id));
  if (!attempt) { res.status(404).json(); return; }

  const [question] = await db.select().from(questionsTable).where(eq(questionsTable.id, attempt.questionId));

  res.json({
    ...attempt,
    question: question ? { ...question, createdAt: question.createdAt.toISOString() } : undefined,
    createdAt: attempt.createdAt.toISOString(),
  });
});

export default router;
