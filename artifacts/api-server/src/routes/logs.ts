import { Router } from "express";
import { db, cleaningCyclesTable, alertsTable, sensorReadingsTable, armStatusTable, schedulesTable } from "@workspace/db";
import { desc, eq, gte, notInArray } from "drizzle-orm";

const router = Router();

router.get("/logs", async (req, res) => {
  const rows = await db.select().from(cleaningCyclesTable)
    .where(notInArray(cleaningCyclesTable.status, ["running", "pending"]))
    .orderBy(desc(cleaningCyclesTable.id))
    .limit(100);
  res.json(rows);
});

router.get("/dashboard/summary", async (req, res) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [cyclesRows, alertRows, sensorRows, armRows] = await Promise.all([
    db.select().from(cleaningCyclesTable).where(gte(cleaningCyclesTable.id, 0)),
    db.select().from(alertsTable).where(eq(alertsTable.acknowledged, false)),
    db.select().from(sensorReadingsTable).orderBy(desc(sensorReadingsTable.recordedAt)).limit(1),
    db.select().from(armStatusTable).limit(1),
  ]);

  const todayCycles = cyclesRows.filter(c => c.startedAt && c.startedAt >= today);
  const successfulToday = todayCycles.filter(c => c.status === "complete").length;
  const criticalAlerts = alertRows.filter(a => a.severity === "critical").length;
  const latestSensor = sensorRows[0];
  const armStatus = armRows[0];

  const lastCompleted = cyclesRows
    .filter(c => c.status === "complete" && c.completedAt)
    .sort((a, b) => (b.completedAt?.getTime() ?? 0) - (a.completedAt?.getTime() ?? 0))[0];

  const scheduleRows = await db.select().from(schedulesTable);
  const upcomingSchedules = scheduleRows.filter(s => s.enabled).length;

  res.json({
    totalCyclesToday: todayCycles.length,
    successfulCyclesToday: successfulToday,
    activeAlerts: alertRows.length,
    criticalAlerts,
    avgLatexBuildup: latestSensor?.latexBuildupPct ?? 0,
    avgTemperature: latestSensor?.temperatureC ?? 0,
    avgPressure: latestSensor?.pressureBar ?? 0,
    armState: armStatus?.state ?? "idle",
    lastCleanedAt: lastCompleted?.completedAt?.toISOString() ?? null,
    upcomingSchedules,
  });
});

export default router;
