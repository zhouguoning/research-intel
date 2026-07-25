import { Router } from "express";
import { z } from "zod";
import { db, researchTable } from "@workspace/db";
import { desc, like, or, count, sql } from "drizzle-orm";

const router = Router();

const ListQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
  search: z.string().optional(),
});

router.get("/history", async (req, res) => {
  const parsed = ListQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query params" });
    return;
  }

  const { limit, offset, search } = parsed.data;

  try {
    const whereClause = search
      ? or(
          like(researchTable.sourceTitle, `%${search}%`),
          like(researchTable.contentSnippet, `%${search}%`)
        )
      : undefined;

    const [items, totalResult] = await Promise.all([
      db
        .select({
          id: researchTable.id,
          inputMode: researchTable.inputMode,
          sourceUrl: researchTable.sourceUrl,
          sourceTitle: researchTable.sourceTitle,
          contentSnippet: researchTable.contentSnippet,
          analysis: researchTable.analysis,
          sentiment: researchTable.sentiment,
          assetClasses: researchTable.assetClasses,
          themes: researchTable.themes,
          createdAt: researchTable.createdAt,
        })
        .from(researchTable)
        .where(whereClause)
        .orderBy(desc(researchTable.createdAt))
        .limit(limit)
        .offset(offset),
      db.select({ count: count() }).from(researchTable).where(whereClause),
    ]);

    const total = totalResult[0]?.count ?? 0;

    res.json({
      items: items.map((item) => ({
        ...item,
        createdAt: item.createdAt.toISOString(),
      })),
      total,
      limit,
      offset,
    });
  } catch (err) {
    req.log.error({ err }, "Error listing history");
    res.status(500).json({ error: "Failed to fetch history" });
  }
});

router.get("/history/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const [item] = await db
      .select()
      .from(researchTable)
      .where(sql`${researchTable.id} = ${id}`);

    if (!item) {
      res.status(404).json({ error: "Not found" });
      return;
    }

    res.json({
      ...item,
      createdAt: item.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Error fetching research item");
    res.status(500).json({ error: "Failed to fetch item" });
  }
});

router.delete("/history/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const deleted = await db
      .delete(researchTable)
      .where(sql`${researchTable.id} = ${id}`)
      .returning({ id: researchTable.id });

    if (deleted.length === 0) {
      res.status(404).json({ error: "Not found" });
      return;
    }

    res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "Error deleting research item");
    res.status(500).json({ error: "Failed to delete item" });
  }
});

export default router;
