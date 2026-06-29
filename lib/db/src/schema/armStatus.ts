import { pgTable, serial, real, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const armStatusTable = pgTable("arm_status", {
  id: serial("id").primaryKey(),
  extensionPct: real("extension_pct").notNull().default(0),
  rotationDeg: real("rotation_deg").notNull().default(0),
  verticalPosMm: real("vertical_pos_mm").notNull().default(0),
  state: text("state").notNull().default("idle"),
  lastCommandAt: timestamp("last_command_at"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertArmStatusSchema = createInsertSchema(armStatusTable).omit({ id: true });
export type InsertArmStatus = z.infer<typeof insertArmStatusSchema>;
export type ArmStatus = typeof armStatusTable.$inferSelect;
