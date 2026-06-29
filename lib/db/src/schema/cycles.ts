import { pgTable, serial, real, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const cleaningCyclesTable = pgTable("cleaning_cycles", {
  id: serial("id").primaryKey(),
  status: text("status").notNull().default("pending"),
  progressPct: real("progress_pct").notNull().default(0),
  startedAt: timestamp("started_at"),
  completedAt: timestamp("completed_at"),
  durationSec: integer("duration_sec"),
  columnId: text("column_id").notNull(),
  triggeredBy: text("triggered_by").notNull().default("manual"),
  notes: text("notes"),
  latexRemovedPct: real("latex_removed_pct"),
});

export const insertCleaningCycleSchema = createInsertSchema(cleaningCyclesTable).omit({ id: true });
export type InsertCleaningCycle = z.infer<typeof insertCleaningCycleSchema>;
export type CleaningCycle = typeof cleaningCyclesTable.$inferSelect;
