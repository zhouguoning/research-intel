import { Router } from "express";
import fetchUrlRouter from "./fetch-url";
import analyzeRouter from "./analyze";
import historyRouter from "./history";
import statsRouter from "./stats";

const router = Router();

router.use(fetchUrlRouter);
router.use(analyzeRouter);
router.use(historyRouter);
router.use(statsRouter);

export default router;
