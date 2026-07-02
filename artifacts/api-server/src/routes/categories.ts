import { Router } from "express";
import { db, categoriesTable, questionsTable } from "@workspace/db";
import { sql, eq } from "drizzle-orm";

const router = Router();

router.get("/categories", async (req, res) => {
  const rows = await db
    .select({
      id: categoriesTable.id,
      name: categoriesTable.name,
      slug: categoriesTable.slug,
      description: categoriesTable.description,
      icon: categoriesTable.icon,
      questionCount: sql<number>`count(${questionsTable.id})::int`,
    })
    .from(categoriesTable)
    .leftJoin(questionsTable, eq(questionsTable.category, categoriesTable.slug))
    .groupBy(categoriesTable.id);

  res.json(rows);
});

export default router;
