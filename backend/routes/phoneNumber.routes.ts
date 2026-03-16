import { Router } from "express";
import {
  getPhoneNumbers,
  getPhoneNumberById,
  createPhoneNumber,
  updatePhoneNumber,
  deletePhoneNumber,
  getAvailableNumbers,
  syncTwilioNumbers,
} from "../controllers/phoneNumber.controller";

const router = Router();

router.get("/", getPhoneNumbers);
router.get("/available", getAvailableNumbers);
router.get("/sync-twilio", syncTwilioNumbers);
router.get("/:id", getPhoneNumberById);
router.post("/", createPhoneNumber);
router.patch("/:id", updatePhoneNumber);
router.delete("/:id", deletePhoneNumber);

export default router;
