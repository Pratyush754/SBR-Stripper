import { Router, type IRouter } from "express";
import healthRouter from "./health";
import armRouter from "./arm";
import sensorsRouter from "./sensors";
import cyclesRouter from "./cycles";
import alertsRouter from "./alerts";
import schedulesRouter from "./schedules";
import logsRouter from "./logs";

const router: IRouter = Router();

router.use(healthRouter);
router.use(armRouter);
router.use(sensorsRouter);
router.use(cyclesRouter);
router.use(alertsRouter);
router.use(schedulesRouter);
router.use(logsRouter);

export default router;
