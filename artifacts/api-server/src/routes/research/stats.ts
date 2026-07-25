import { Router } from "express";
import { db, researchTable } from "@workspace/db";
import { count, eq, sql } from "drizzle-orm";

const router = Router();

router.get("/stats", async (req, res) => {
  try {
    const [
      totalResult,
      urlResult,
      textResult,
      sentimentResult,
    ] = await Promise.all([
      db.select({ count: count() }).from(researchTable),
      db
        .select({ count: count() })
        .from(researchTable)
        .where(eq(researchTable.inputMode, "url")),
      db
        .select({ count: count() })
        .from(researchTable)
        .where(eq(researchTable.inputMode, "text")),
      db
        .select({
          sentiment: researchTable.sentiment,
          count: count(),
        })
        .from(researchTable)
        .groupBy(researchTable.sentiment),
    ]);

    // Get top asset classes from JSONB column
    const assetClassRows = await db.execute(
      sql`SELECT elem as name, COUNT(*) as count
          FROM research, jsonb_array_elements_text(asset_classes) AS elem
          GROUP BY elem
          ORDER BY count DESC
          LIMIT 8`
    );

    const themeRows = await db.execute(
      sql`SELECT elem as name, COUNT(*) as count
          FROM research, jsonb_array_elements_text(themes) AS elem
          GROUP BY elem
          ORDER BY count DESC
          LIMIT 8`
    );

    const sentimentCounts = { bullish: 0, bearish: 0, neutral: 0 };
    for (const row of sentimentResult) {
      if (row.sentiment === "bullish") sentimentCounts.bullish = row.count;
      else if (row.sentiment === "bearish") sentimentCounts.bearish = row.count;
      else sentimentCounts.neutral += row.count;
    }

    res.json({
      totalAnalyses: totalResult[0]?.count ?? 0,
      urlAnalyses: urlResult[0]?.count ?? 0,
      textAnalyses: textResult[0]?.count ?? 0,
      topAssetClasses: (assetClassRows.rows as Array<{ name: string; count: string }>).map((r) => ({
        name: r.name,
        count: parseInt(r.count, 10),
      })),
      topThemes: (themeRows.rows as Array<{ name: string; count: string }>).map((r) => ({
        name: r.name,
        count: parseInt(r.count, 10),
      })),
      recentSentiment: sentimentCounts,
    });
  } catch (err) {
    req.log.error({ err }, "Error fetching stats");
    res.status(500).json({ error: "Failed to fetch stats" });
  }
});

export default router;
