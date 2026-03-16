import { Router } from "express";
import {
  verifyEmailConnection,
  sendSingleEmail,
  sendBulkEmails,
  autoReplyToEmail,
  previewAiDraft,
  triggerInboxCheck,
} from "../controllers/email.controller";

const router = Router();

router.get("/verify", verifyEmailConnection);
router.post("/check-inbox", triggerInboxCheck);
router.post("/send-single", sendSingleEmail);
router.post("/send-bulk", sendBulkEmails);
router.post("/auto-reply", autoReplyToEmail);
router.post("/preview-ai", previewAiDraft);

export default router;

