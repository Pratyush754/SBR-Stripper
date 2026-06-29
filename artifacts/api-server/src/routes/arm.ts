import { Router } from "express";
import { db } from "@workspace/db";
import { armStatusTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { SendArmCommandBody } from "@workspace/api-zod";

const router = Router();

router.get("/arm/status", async (req, res) => {
  let rows = await db.select().from(armStatusTable).limit(1);
  if (rows.length === 0) {
    rows = await db.insert(armStatusTable).values({
      extensionPct: 0,
      rotationDeg: 0,
      verticalPosMm: 0,
      state: "idle",
    }).returning();
  }
  res.json(rows[0]);
});

router.post("/arm/command", async (req, res) => {
  const body = SendArmCommandBody.parse(req.body);
  const existing = await db.select().from(armStatusTable).limit(1);
  let current = existing[0];

  if (!current) {
    const inserted = await db.insert(armStatusTable).values({
      extensionPct: 0, rotationDeg: 0, verticalPosMm: 0, state: "idle",
    }).returning();
    current = inserted[0];
  }

  let update: Partial<typeof current> = {
    state: "moving",
    lastCommandAt: new Date(),
    updatedAt: new Date(),
  };

  switch (body.command) {
    case "extend":
      update.extensionPct = Math.min(100, current.extensionPct + (body.value ?? 10));
      break;
    case "retract":
      update.extensionPct = Math.max(0, current.extensionPct - (body.value ?? 10));
      break;
    case "rotate_cw":
      update.rotationDeg = (current.rotationDeg + (body.value ?? 15)) % 360;
      break;
    case "rotate_ccw":
      update.rotationDeg = (current.rotationDeg - (body.value ?? 15) + 360) % 360;
      break;
    case "move_up":
      update.verticalPosMm = Math.min(2000, current.verticalPosMm + (body.value ?? 50));
      break;
    case "move_down":
      update.verticalPosMm = Math.max(0, current.verticalPosMm - (body.value ?? 50));
      break;
    case "home":
      update.extensionPct = 0;
      update.rotationDeg = 0;
      update.verticalPosMm = 0;
      update.state = "homing";
      break;
    case "start_clean":
      update.state = "cleaning";
      break;
    case "stop":
      update.state = "idle";
      break;
    default:
      update.state = current.state;
  }

  if (body.command !== "home" && body.command !== "start_clean" && body.command !== "stop") {
    update.state = "idle";
  }

  const updated = await db.update(armStatusTable)
    .set(update)
    .where(eq(armStatusTable.id, current.id))
    .returning();

  res.json(updated[0]);
});

export default router;
