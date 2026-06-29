import { pgTable, serial, real, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const sensorReadingsTable = pgTable("sensor_readings", {
  id: serial("id").primaryKey(),
  pressureBar: real("pressure_bar").notNull(),
  temperatureC: real("temperature_c").notNull(),
  latexBuildupPct: real("latex_buildup_pct").notNull(),
  flowRateLpm: real("flow_rate_lpm").notNull(),
  vibrationMs2: real("vibration_ms2").notNull(),
  recordedAt: timestamp("recorded_at").notNull().defaultNow(),
});

export const insertSensorReadingsSchema = createInsertSchema(sensorReadingsTable).omit({ id: true });
export type InsertSensorReadings = z.infer<typeof insertSensorReadingsSchema>;
export type SensorReadings = typeof sensorReadingsTable.$inferSelect;
