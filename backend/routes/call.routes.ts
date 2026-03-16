import { Router } from "express";
import {
  getCalls,
  getCallById,
  startCall,
  endCall,
  deleteCall,
  updateCallByRoomId,
  handleInboundCall,
  getCallsByClientId,
  transferCall,
  joinConference,
  fetchRecordingForCall,
  getRecordingStats,
  updateRecordingUrl,
} from "../controllers/call.controller";
import { requireAuth } from "../utils/auth.middleware";

const router = Router();

// Public routes (used by WebSDK/Agent workers / Telephony Webhooks)
router.post("/inbound", handleInboundCall);

// Outbound TwiML generator for campaigns and auto-dialer
router.all("/outbound-twiml", (req, res) => {
  const host = req.headers.host || "localhost:5000";
  const proto = req.secure || req.headers["x-forwarded-proto"] === "https" ? "wss" : "ws";
  const agentId = (req.query.agentId as string) || (req.body?.agentId as string) || "";
  res.type("text/xml");
  res.send(`<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Connect>
    <Stream url="${proto}://${host}/media-stream">
      <Parameter name="agentId" value="${agentId}" />
    </Stream>
  </Connect>
</Response>`);
});
router.get("/room/:roomId", async (req, res) => {
  try {
    const { roomId } = req.params;
    const { PrismaClient } = require("@prisma/client");
    const prisma = new PrismaClient();
    const call = await prisma.call.findUnique({
      where: { roomId },
      include: {
        agent: true,
        client: true,
        phoneNumber: true,
      },
    });
    if (!call) {
      return res.status(404).json({ message: "Call not found" });
    }
    return res.json(call);
  } catch (err) {
    return res.status(500).json({ error: "Internal server error" });
  }
});

// The Python worker needs to PATCH transcript updates without Clerk auth
router.patch("/room/:roomId", updateCallByRoomId);
router.post("/start", startCall);
router.post("/end", endCall);

// Protected routes (Dashboard/Frontend)
router.use(requireAuth);

router.get("/client/:clientId", getCallsByClientId);
router.get("/:id/stats", getRecordingStats);
router.post("/:id/recording/fetch", fetchRecordingForCall);
router.patch("/:id/recording", updateRecordingUrl);
router.get("/", getCalls);
router.get("/:id", getCallById);
router.post("/transfer", transferCall);
router.post("/conference", joinConference);
router.delete("/:id", deleteCall);

export default router;

