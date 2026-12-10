import { Router, type IRouter } from "express";
import authRouter from "./auth";
import healthRouter from "./health";
import pricesRouter from "./prices";
import predictionsRouter from "./predictions";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(pricesRouter);
router.use(predictionsRouter);

export default router;
