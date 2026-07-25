import { pgTable, text, timestamp, uuid, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const researchTable = pgTable("research", {
  id: uuid("id").primaryKey().defaultRandom(),
  inputMode: text("input_mode").notNull(),
  sourceUrl: text("source_url"),
  sourceTitle: text("source_title"),
  contentSnippet: text("content_snippet").notNull(),
  fullContent: text("full_content").notNull(),
  analysis: text("analysis").notNull(),
  sentiment: text("sentiment"),
  assetClasses: jsonb("asset_classes").$type<string[]>().notNull().default([]),
  themes: jsonb("themes").$type<string[]>().notNull().default([]),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertResearchSchema = createInsertSchema(researchTable).omit({
  id: true,
  createdAt: true,
});

export type InsertResearch = z.infer<typeof insertResearchSchema>;
export type Research = typeof researchTable.$inferSelect;
