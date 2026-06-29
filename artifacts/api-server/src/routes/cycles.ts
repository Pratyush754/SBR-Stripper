import { Router } from "express";
import { db } from "@workspace/db";
import { cleaningCyclesTable } from "@workspace/db";
import { eq, desc, and, inArray } from "drizzle-orm";
import { StartCycleBody, StopCycleBody, StopCycleParams } from "@workspace/api-zod";

const router = Router();

router.get("/cycles/current", async (req, res) => {
  const rows = await db.select().from(cleaningCyclesTable)
    .where(inArray(cleaningCyclesTable.status, ["running", "paused", "pending"]))
    .orderBy(desc(cleaningCyclesTable.id))
    .limit(1);

  if (rows.length === 0) {
    res.json({
      id: 0,
      status: "complete",
      progressPct: 100,
      startedAt: null,
      completedAt: null,
      durationSec: null,
      columnId: "COL-A1",
      triggeredBy: "manual",
      notes: null,
      latexRemovedPct: null,
    });
    return;
  }

  res.json(rows[0]);
});

router.post("/cycles", async (req, res) => {
  const body = StartCycleBody.parse(req.body);
  const inserted = await db.insert(cleaningCyclesTable).values({
    status: "running",
    progressPct: 0,
    startedAt: new Date(),
    columnId: body.columnId,
    triggeredBy: body.triggeredBy,
    notes: body.notes ?? null,
  }).returning();
  res.status(201).json(inserted[0]);
});

router.post("/cycles/:id/stop", async (req, res) => {
  const { id } = StopCycleParams.parse({ id: Number(req.params.id) });
  const body = StopCycleBody.parse(req.body);

  const newStatus = body.action === "pause" ? "paused" : "aborted";
  const updated = await db.update(cleaningCyclesTable)
    .set({
      status: newStatus,
      completedAt: body.action === "abort" ? new Date() : null,
    })
    .where(eq(cleaningCyclesTable.id, id))
    .returning();

  if (updated.length === 0) {
    res.status(404).json({ error: "Cycle not found" });
    return;
  }
  res.json(updated[0]);
});

export default router;
