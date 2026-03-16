import { Router } from "express";
import {
  getDynamicTools,
  getToolExecutionHistory,
  createDynamicTool,
  executeDynamicTool,
  deleteDynamicTool,
} from "../controllers/dynamicTool.controller";

const router = Router();

router.get("/history", getToolExecutionHistory);
router.get("/", getDynamicTools);
router.post("/", createDynamicTool);
router.post("/execute", executeDynamicTool);
router.delete("/:id", deleteDynamicTool);

export default router;
