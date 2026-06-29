import { Router } from "express";
import { db } from "@workspace/db";
import { alertsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { AcknowledgeAlertParams } from "@workspace/api-zod";

const router = Router();

router.get("/alerts", async (req, res) => {
  const rows = await db.select().from(alertsTable)
    .orderBy(desc(alertsTable.createdAt))
    .limit(50);
  res.json(rows);
});

router.post("/alerts/:id/acknowledge", async (req, res) => {
  const { id } = AcknowledgeAlertParams.parse({ id: Number(req.params.id) });
  const updated = await db.update(alertsTable)
    .set({ acknowledged: true, acknowledgedAt: new Date() })
    .where(eq(alertsTable.id, id))
    .returning();

  if (updated.length === 0) {
    res.status(404).json({ error: "Alert not found" });
    return;
  }
  res.json(updated[0]);
});

export default router;
