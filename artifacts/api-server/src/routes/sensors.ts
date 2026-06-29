import { Router } from "express";
import { db } from "@workspace/db";
import { sensorReadingsTable } from "@workspace/db";
import { desc } from "drizzle-orm";

const router = Router();

router.get("/sensors/latest", async (req, res) => {
  const rows = await db.select().from(sensorReadingsTable)
    .orderBy(desc(sensorReadingsTable.recordedAt))
    .limit(1);

  if (rows.length === 0) {
    const inserted = await db.insert(sensorReadingsTable).values({
      pressureBar: 3.2,
      temperatureC: 68.4,
      latexBuildupPct: 42.0,
      flowRateLpm: 12.5,
      vibrationMs2: 0.8,
    }).returning();
    res.json(inserted[0]);
    return;
  }

  res.json(rows[0]);
});

router.get("/sensors/history", async (req, res) => {
  const rows = await db.select().from(sensorReadingsTable)
    .orderBy(desc(sensorReadingsTable.recordedAt))
    .limit(48);
  res.json(rows.reverse());
});

export default router;
