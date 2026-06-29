import { Router } from "express";
import { db } from "@workspace/db";
import { schedulesTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { CreateScheduleBody, UpdateScheduleBody, UpdateScheduleParams, DeleteScheduleParams } from "@workspace/api-zod";

const router = Router();

router.get("/schedules", async (req, res) => {
  const rows = await db.select().from(schedulesTable)
    .orderBy(desc(schedulesTable.createdAt));
  res.json(rows);
});

router.post("/schedules", async (req, res) => {
  const body = CreateScheduleBody.parse(req.body);
  const inserted = await db.insert(schedulesTable).values({
    name: body.name,
    columnId: body.columnId,
    cronExpression: body.cronExpression,
    enabled: body.enabled,
    nextRunAt: new Date(Date.now() + 3600 * 1000),
  }).returning();
  res.status(201).json(inserted[0]);
});

router.patch("/schedules/:id", async (req, res) => {
  const { id } = UpdateScheduleParams.parse({ id: Number(req.params.id) });
  const body = UpdateScheduleBody.parse(req.body);
  const updated = await db.update(schedulesTable)
    .set({ ...body })
    .where(eq(schedulesTable.id, id))
    .returning();

  if (updated.length === 0) {
    res.status(404).json({ error: "Schedule not found" });
    return;
  }
  res.json(updated[0]);
});

router.delete("/schedules/:id", async (req, res) => {
  const { id } = DeleteScheduleParams.parse({ id: Number(req.params.id) });
  await db.delete(schedulesTable).where(eq(schedulesTable.id, id));
  res.status(204).send();
});

export default router;
