import { Router, type IRouter } from "express";
import healthRouter from "./health";
import researchRouter from "./research/index";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/research", researchRouter);

export default router;
