import { Router } from "express";
import {
  getProviders,
  getProviderById,
  createProvider,
  updateProvider,
  deleteProvider,
} from "../controllers/provider.controller";

import { TelephonyProviderRegistry } from "../providers/telephony/registry";

const router = Router();

router.get("/available", (req, res) => {
  const available = TelephonyProviderRegistry.listAvailableProviders();
  res.json(available);
});

router.get("/", getProviders);
router.get("/:id", getProviderById);
router.post("/", createProvider);
router.patch("/:id", updateProvider);
router.delete("/:id", deleteProvider);

export default router;
