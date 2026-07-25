import { Router } from "express";
import { z } from "zod";
import { openai } from "@workspace/integrations-openai-ai-server";
import { db } from "@workspace/db";
import { researchTable } from "@workspace/db";

const router = Router();

const AnalyzeBodySchema = z.object({
  content: z.string().min(50),
  sourceUrl: z.string().nullable().optional(),
  sourceTitle: z.string().nullable().optional(),
  inputMode: z.enum(["text", "url"]),
});

const SYSTEM_PROMPT = `You are a senior CIO (Chief Investment Officer) at a global asset management firm with 25+ years of experience across equities, fixed income, commodities, currencies, and alternative investments. You produce structured, institutional-quality investment research briefings.

When given article text or research content, produce a JSON object with the following structure:

{
  "executiveSummary": "2-3 sentence CIO-level summary of the key takeaway and its investment significance",
  "marketImpact": {
    "shortTerm": "Expected impact over next 1-4 weeks",
    "mediumTerm": "Expected impact over next 1-6 months",
    "longTerm": "Strategic implications beyond 6 months"
  },
  "keyRisks": [
    {"risk": "Risk name", "severity": "high|medium|low", "detail": "Brief explanation"}
  ],
  "keyOpportunities": [
    {"opportunity": "Opportunity name", "conviction": "high|medium|low", "detail": "Brief explanation"}
  ],
  "assetClasses": [
    {"name": "Asset class name", "stance": "overweight|underweight|neutral", "rationale": "One sentence rationale"}
  ],
  "investmentThemes": ["Theme 1", "Theme 2", "Theme 3"],
  "sentiment": "bullish|bearish|neutral",
  "sentimentStrength": 1-10,
  "watchItems": ["Key indicator or event to monitor 1", "Key indicator or event to monitor 2"],
  "sources": ["Any referenced companies, central banks, government bodies, or institutions mentioned"],
  "confidenceScore": 1-10
}

Be precise, data-driven, and avoid vague platitudes. Use specific numbers and percentages where the source material provides them. If the content is not investment-related, still analyze it through an investment lens for any economic implications.

Always respond with ONLY valid JSON. No markdown, no explanation, just the JSON object.`;

router.post("/analyze", async (req, res) => {
  const parsed = AnalyzeBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { content, sourceUrl, sourceTitle, inputMode } = parsed.data;

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  let fullResponse = "";

  try {
    const stream = await openai.chat.completions.create({
      model: "gpt-5.1",
      max_completion_tokens: 8192,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: `Analyze the following investment research content${sourceTitle ? ` from "${sourceTitle}"` : ""}${sourceUrl ? ` (${sourceUrl})` : ""}:\n\n${content}`,
        },
      ],
      stream: true,
    });

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content;
      if (delta) {
        fullResponse += delta;
        res.write(`data: ${JSON.stringify({ content: delta })}\n\n`);
      }
    }

    // Parse the complete response to extract metadata for DB storage
    let parsedAnalysis: Record<string, unknown> = {};
    try {
      parsedAnalysis = JSON.parse(fullResponse);
    } catch {
      // If parsing fails, store raw text
    }

    const assetClasses = Array.isArray(parsedAnalysis.assetClasses)
      ? (parsedAnalysis.assetClasses as Array<{ name: string }>).map((a) => a.name)
      : [];
    const themes = Array.isArray(parsedAnalysis.investmentThemes)
      ? (parsedAnalysis.investmentThemes as string[])
      : [];
    const sentiment =
      typeof parsedAnalysis.sentiment === "string" &&
      ["bullish", "bearish", "neutral"].includes(parsedAnalysis.sentiment)
        ? (parsedAnalysis.sentiment as "bullish" | "bearish" | "neutral")
        : null;

    // Save to DB
    const [saved] = await db
      .insert(researchTable)
      .values({
        inputMode,
        sourceUrl: sourceUrl ?? null,
        sourceTitle: sourceTitle ?? null,
        contentSnippet: content.substring(0, 500),
        fullContent: content,
        analysis: fullResponse,
        sentiment,
        assetClasses,
        themes,
      })
      .returning({ id: researchTable.id });

    res.write(`data: ${JSON.stringify({ done: true, id: saved?.id })}\n\n`);
    res.end();
  } catch (err) {
    req.log.error({ err }, "Error analyzing research");
    res.write(`data: ${JSON.stringify({ error: "Analysis failed" })}\n\n`);
    res.end();
  }
});

export default router;
