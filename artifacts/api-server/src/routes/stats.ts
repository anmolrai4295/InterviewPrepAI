import { Router } from "express";
import { db, sessionsTable, attemptsTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";

const router = Router();

router.get("/stats", async (req, res) => {
  const [sessionStats] = await db.select({
    totalSessions: sql<number>`count(*)::int`,
    completedSessions: sql<number>`count(*) filter (where ${sessionsTable.status} = 'completed')::int`,
    averageScore: sql<number | null>`avg(${sessionsTable.averageScore})`,
  }).from(sessionsTable);

  const [attemptStats] = await db.select({
    totalAttempts: sql<number>`count(*)::int`,
  }).from(attemptsTable);

  const categoryBreakdown = await db.select({
    category: attemptsTable.sessionId,
    count: sql<number>`count(*)::int`,
    averageScore: sql<number | null>`avg(${attemptsTable.score})`,
  }).from(attemptsTable).groupBy(attemptsTable.sessionId);

  // Get category breakdown via sessions join
  const catRows = await db.execute(sql`
    SELECT s.category, count(a.id)::int as count, avg(a.score) as average_score
    FROM sessions s
    LEFT JOIN attempts a ON a.session_id = s.id
    WHERE s.category IS NOT NULL
    GROUP BY s.category
  `);

  const recentSessions = await db
    .select()
    .from(sessionsTable)
    .orderBy(sessionsTable.createdAt)
    .limit(10);

  const recentIds = recentSessions.map(s => s.id);
  const recentAttemptCounts = recentIds.length > 0
    ? await db.execute(sql`
        SELECT session_id, count(*)::int as count
        FROM attempts
        WHERE session_id = ANY(ARRAY[${sql.join(recentIds.map(id => sql`${id}`), sql`, `)}]::int[])
        GROUP BY session_id
      `)
    : { rows: [] };

  const countMap = Object.fromEntries(
    (recentAttemptCounts.rows as { session_id: number; count: number }[])
      .map(r => [r.session_id, r.count])
  );

  const recentActivity = recentSessions.reverse().map(s => ({
    id: s.id,
    title: s.title,
    status: s.status,
    averageScore: s.averageScore ?? null,
    answeredQuestions: countMap[s.id] ?? 0,
    createdAt: s.createdAt.toISOString(),
  }));

  res.json({
    totalSessions: sessionStats?.totalSessions ?? 0,
    completedSessions: sessionStats?.completedSessions ?? 0,
    totalAttempts: attemptStats?.totalAttempts ?? 0,
    averageScore: sessionStats?.averageScore ?? null,
    categoryBreakdown: (catRows.rows as { category: string; count: number; average_score: number | null }[]).map(r => ({
      category: r.category,
      count: r.count,
      averageScore: r.average_score ?? null,
    })),
    recentActivity,
  });
});

export default router;
