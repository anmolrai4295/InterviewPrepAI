import { Router, type IRouter } from "express";
import healthRouter from "./health";
import categoriesRouter from "./categories";
import questionsRouter from "./questions";
import sessionsRouter from "./sessions";
import attemptsRouter from "./attempts";
import statsRouter from "./stats";

const router: IRouter = Router();

router.use(healthRouter);
router.use(categoriesRouter);
router.use(questionsRouter);
router.use(sessionsRouter);
router.use(attemptsRouter);
router.use(statsRouter);

export default router;
