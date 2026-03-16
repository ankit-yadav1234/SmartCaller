import { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";
import { VideoSDKService } from "../services/videosdk.service";
import { logger } from "../utils/logger";
import { TelephonyFactory } from "../services/telephony/telephony.factory";

const prisma = new PrismaClient();

export const getCalls = async (req: Request, res: Response) => {
  try {
    const calls = await prisma.call.findMany({
      include: { client: true, agent: true },
      orderBy: { createdAt: "desc" },
    });
    res.json(calls);
  } catch (error) {
    logger.error("Failed to fetch calls:", error);
    res.status(500).json({ error: "Failed to fetch calls" });
  }
};

export const getCallById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    let call = await prisma.call.findUnique({
      where: { id },
      include: { client: true, agent: true, logs: true },
    });

    // Auto-fetch recording if not received by webhook
    if (
      call &&
      call.roomId &&
      !call.recordingUrl &&
      (call.status === "COMPLETED" || call.status === "ENDED")
    ) {
      let fileUrl = await VideoSDKService.fetchRecordingForRoom(call.roomId);
      if (fileUrl) {
        call = await prisma.call.update({
          where: { id },
          data: { recordingUrl: fileUrl },
          include: { client: true, agent: true, logs: true },
        });
        logger.info(`Auto-fetched recording for call ${id}: ${fileUrl}`);
      } else {
        logger.info(`VideoSDK returned no recording yet for call ${id}`);
      }
    }

    res.json(call);
  } catch (error) {
    logger.error("Failed to fetch call details:", error);
    res.status(500).json({ error: "Failed to fetch call details" });
  }
};

const activeSipCalls = new Map<string, string>(); // roomId -> callId

export const startCall = async (req: Request, res: Response) => {
  try {
    const { destinationNumber, callerId, agentId, clientId } = req.body;
    logger.info(`Initiating startCall to ${destinationNumber}`, {
      callerId,
      agentId,
      clientId,
    });
    if (!destinationNumber) {
      return res.status(400).json({ error: "Destination number is required." });
    }

    // Auto-format Indian numbers for Twilio E.164 format
    let formattedDestination = String(destinationNumber).replace(/[^\d+]/g, "");
    if (formattedDestination.startsWith("0"))
      formattedDestination = formattedDestination.substring(1);
    if (formattedDestination.length === 10)
      formattedDestination = "+91" + formattedDestination;
    else if (
      formattedDestination.length === 12 &&
      formattedDestination.startsWith("91")
    )
      formattedDestination = "+" + formattedDestination;
    else if (
      formattedDestination.length > 10 &&
      !formattedDestination.startsWith("+")
    )
      formattedDestination = "+" + formattedDestination;

    // Fetch source phone number configuration from DB if it exists
    const defaultTwilioNumber = process.env.TWILIO_PHONE_NUMBER || "+19714637821";
    const isPlaceholder = !callerId || callerId === "+17019374417" || callerId === "+1234567890";
    const searchCallerId = isPlaceholder ? defaultTwilioNumber : callerId;

    let phoneConfig = await prisma.phoneNumber.findFirst({
      where: { number: searchCallerId },
      include: { provider: true },
    });

    if (!phoneConfig && searchCallerId !== defaultTwilioNumber) {
      phoneConfig = await prisma.phoneNumber.findFirst({
        where: { number: defaultTwilioNumber },
        include: { provider: true },
      });
    }

    let callStatusId = "";
    let callStatus: any = null;

    // 1. Create a VideoSDK Meeting/Room
    const roomId = await VideoSDKService.createRoom();
    logger.info(`VideoSDK Room Created: ${roomId}`);

    if (phoneConfig) {
      // Use dynamic database-driven adapter
      const adapter = TelephonyFactory.getAdapter(
        phoneConfig.provider.type,
        phoneConfig.provider.credentials
      );
      callStatusId = await adapter.makeOutboundCall(
        formattedDestination,
        phoneConfig.number,
        roomId,
        phoneConfig.videoSdkGatewayId || process.env.VIDEOSDK_GATEWAY_ID
      );
      callStatus = { data: { id: callStatusId } };
    } else {
      // Fallback to legacy environment config
      logger.info("No phone number config found in DB. Falling back to default Twilio env configuration.");
      const defaultCredentials = {
        accountSid: process.env.TWILIO_ACCOUNT_SID,
        authToken: process.env.TWILIO_AUTH_TOKEN,
      };
      const adapter = TelephonyFactory.getAdapter("TWILIO", defaultCredentials);
      callStatusId = await adapter.makeOutboundCall(
        formattedDestination,
        defaultTwilioNumber,
        roomId,
        process.env.VIDEOSDK_GATEWAY_ID
      );
      callStatus = { data: { id: callStatusId } };
    }

    // Save mapping securely in memory so we don't rely on frontend state
    if (callStatusId) {
      activeSipCalls.set(roomId as string, callStatusId);
    }

    // Explicitly start recording after 2 seconds for instant capture
    setTimeout(() => {
      VideoSDKService.startRecording(roomId as string).catch((err) => {
        logger.warn(
          `Delayed recording start failed for ${roomId}:`,
          err.message,
        );
      });
    }, 2000); // 2 seconds delay

    // Instantly dispatch the worker job so the agent joins within 2 seconds
    VideoSDKService.dispatchAgentJob(roomId as string, "MyTelephonyAgent").catch(err => {
      logger.warn(`Immediate agent dispatch warning for ${roomId}:`, err?.message || err);
    });

    logger.info("Storing call in database...", { roomId, clientId, agentId });
    // 4. Store in DB
    let actualClientId = clientId;
    if (!actualClientId) {
      let existingClient = await prisma.client.findFirst({
        where: { phone: destinationNumber },
      });
      if (!existingClient) {
        existingClient = await prisma.client.create({
          data: {
            name: "Unknown Caller",
            phone: destinationNumber,
            email: `unknown-${Date.now()}@example.com`,
            source: "OUTBOUND_DIALER",
          },
        });
      }
      actualClientId = existingClient.id;
    }

    let actualAgentId = agentId;
    if (!actualAgentId) {
      let defaultAgent = await prisma.agent.findFirst();
      if (!defaultAgent) {
        defaultAgent = await prisma.agent.create({
          data: {
            name: "Default AI Agent",
            voiceProvider: "VideoSDK",
            script: "Hello, I am the default AI.",
          },
        });
      }
      actualAgentId = defaultAgent.id;
    }

    const call = await prisma.call.create({
      data: {
        roomId: roomId as string,
        clientId: actualClientId as string,
        agentId: actualAgentId as string,
        phoneNumberId: phoneConfig?.id || null,
        providerId: phoneConfig?.providerId || null,
        status: "INITIATED",
        callType: "OUTBOUND",
        transcript: `Initiating conversation between User and AI Agent...`,
      },
    });
    logger.info(`Call Record Created in DB: ${call.id}`);

    res.json({
      message: "Call initiated successfully via VideoSDK-Agent worker",
      roomId,
      callStatus,
    });
  } catch (error: any) {
    logger.error("Start Call Error:", error);
    res.status(500).json({
      error: "Failed to start call.",
      details: error.message,
    });
  }
};

export const endCall = async (req: Request, res: Response) => {
  try {
    const { roomId } = req.body;
    let { callId } = req.body;

    if (!roomId) {
      return res.status(400).json({ error: "roomId is required." });
    }

    if (!callId && activeSipCalls.has(roomId)) {
      callId = activeSipCalls.get(roomId);
    }

    logger.info(
      `Frontend requested to end call for roomId: ${roomId}, callId: ${callId}`,
    );

    // 1. Hard Kill SIP Outbound Leg directly via VideoSDK
    if (callId) {
      await VideoSDKService.endSipCall(callId);
      activeSipCalls.delete(roomId);
    }

    // 2. FORCE KILL ON TWILIO LAYER (NATIVE OVERRIDE)
    // Find the record to get the destination number
    const callRecord = await prisma.call.findUnique({
      where: { roomId },
      include: { client: true },
    });

    if (callRecord?.client?.phone) {
      const twilioPhone = callRecord.client.phone.startsWith("+")
        ? callRecord.client.phone
        : `+91${callRecord.client.phone.replace(/[^\d]/g, "").slice(-10)}`;

      try {
        if (
          process.env.TWILIO_ACCOUNT_SID &&
          !process.env.TWILIO_ACCOUNT_SID.includes("REPLACE")
        ) {
          const twilio = require("twilio");
          const twilioClient = twilio(
            process.env.TWILIO_ACCOUNT_SID,
            process.env.TWILIO_AUTH_TOKEN,
          );

          // Fetch all active or ringing calls in this account unconditionally
          const activeCalls = await twilioClient.calls.list({
            status: "in-progress",
          });
          const ringingCalls = await twilioClient.calls.list({
            status: "ringing",
          });
          const queuedCalls = await twilioClient.calls.list({
            status: "queued",
          });

          const allCallsToKill = [
            ...activeCalls,
            ...ringingCalls,
            ...queuedCalls,
          ];
          logger.info(
            `Found ${allCallsToKill.length} calls at Twilio layer to forcefully terminate.`,
          );

          for (const tCall of allCallsToKill) {
            await twilioClient.calls(tCall.sid).update({ status: "completed" });
            logger.info(
              `Forcefully disconnected Twilio Call -> SID: ${tCall.sid}`,
            );
          }
        } else {
          logger.warn(
            "Twilio native hardware kill skipped: TWILIO_ACCOUNT_SID is missing or says REPLACE_ME in .env",
          );
        }
      } catch (e: any) {
        logger.warn(
          "Could not force kill Twilio layer (might already be killed):",
          e.message,
        );
      }
    }

    // 3. Deactivate Room
    await VideoSDKService.deactivateRoom(roomId);

    // Update DB
    let durationSeconds = 0;
    if (callRecord && callRecord.createdAt) {
      durationSeconds = Math.floor(
        (new Date().getTime() - new Date(callRecord.createdAt).getTime()) /
          1000,
      );
    }
    const updatedCall = await prisma.call.update({
      where: { roomId },
      data: {
        status: "COMPLETED",
        ...(durationSeconds > 0 && { duration: durationSeconds }),
      },
    });

    res.json({ message: "Call ended successfully", call: updatedCall });
  } catch (error: any) {
    logger.error("Failed to end call:", error.message);
    res.status(500).json({ error: "Failed to end call" });
  }
};
export const updateCallByRoomId = async (req: Request, res: Response) => {
  try {
    const { roomId } = req.params;
    const { transcript, status, responseScore, summary, sentiment, keywords } =
      req.body;
    const io = req.app.get("io");

    logger.info(
      `[DB Action] Updating call log for Room: ${roomId} | Status: ${status} | Transcript length: ${transcript?.length || 0} chars`,
    );

    // Update DB
    await prisma.call.updateMany({
      where: { roomId },
      data: {
        transcript,
        status,
        responseScore,
        summary,
        sentiment,
        keywords: keywords ? JSON.stringify(keywords) : undefined,
      },
    });

    const updatedCall = await prisma.call.findFirst({
      where: { roomId },
      include: { client: true, agent: true },
    });

    if (!updatedCall) {
      logger.error(
        `❌ [Error] Failed to find the updated call in the database for Room: ${roomId}`,
      );
      return res.status(404).json({ error: "Call not found after update" });
    }

    // ── REAL-TIME EMIT ──────────────────────────────────────────────────────
    if (io) {
      io.emit("call-updated", updatedCall);
      logger.info(
        `✅ [Success] Call data saved to DB & Pushed to frontend (Room: ${roomId})`,
      );
    }
    // ─────────────────────────────────────────────────────────────────────────

    res.json(updatedCall);
  } catch (error: any) {
    logger.error(
      "❌ [Critical Error] updateCallByRoomId failed:",
      error.message || error,
    );
    res
      .status(500)
      .json({ error: "Failed to update call", details: error.message });
  }
};

export const handleInboundCall = async (req: Request, res: Response) => {
  try {
    const { sipFrom, sipTo, callId } = req.body;
    logger.info(`Incoming Call received from ${sipFrom} to ${sipTo}`, {
      callId,
    });

    // 0. Check Telephony Settings for Forwarding
    const settings = await prisma.telephonySettings.findFirst();
    if (
      settings?.forwardingActive &&
      settings.forwardingMode === "ALWAYS" &&
      settings.forwardingNumber
    ) {
      logger.info(`Forwarding Inbound Call to: ${settings.forwardingNumber}`);
      return res.status(200).json({
        action: "transfer",
        destination: settings.forwardingNumber,
      });
    }

    // 1. Create a VideoSDK Room for this inbound call
    const roomId = await VideoSDKService.createRoom();
    logger.info(`VideoSDK Room Created for Inbound Call: ${roomId}`);

    // 2. Identify or Create Client
    let client = await prisma.client.findFirst({
      where: { phone: sipFrom },
    });

    if (!client) {
      client = await prisma.client.create({
        data: {
          name: "Inbound Caller",
          phone: sipFrom,
          email: `${sipFrom}@inbound.caller`,
          source: "INBOUND",
        },
      });
      logger.info(`New Client created for Inbound Call: ${client.id}`);
    }

    // 3. Find an Agent (default to first active agent)
    let agent = await prisma.agent.findFirst({
      where: { status: "ACTIVE" },
    });

    if (!agent) {
      // Create a default agent if none exists
      agent = await prisma.agent.create({
        data: {
          name: "Smart Caller Assistant",
          voiceProvider: "VideoSDK",
          script:
            "Namaste! Smart Caller mein aapka swagat hai. Main aapki kya sahayata kar sakta hoon?",
          status: "ACTIVE",
        },
      });
    }

    // 4. Create Call Record
    const call = await prisma.call.create({
      data: {
        roomId: roomId,
        clientId: client.id,
        agentId: agent.id,
        status: "INBOUND_RECEIVED",
        callType: "INBOUND",
        transcript: "Connecting caller to AI agent...",
      },
    });

    logger.info(`Inbound Call Record created: ${call.id}`);

    // 5. Respond to VideoSDK with the roomId
    // VideoSDK expects destinationRoomId to route the SIP call
    res.json({
      destinationRoomId: roomId,
    });
  } catch (error: any) {
    logger.error("Inbound Call Error:", error);
    res.status(500).json({
      error: "Failed to process inbound call",
      details: error.message,
    });
  }
};

export const getCallsByClientId = async (req: Request, res: Response) => {
  try {
    const { clientId } = req.params;
    const calls = await prisma.call.findMany({
      where: { clientId },
      include: { client: true, agent: true },
      orderBy: { createdAt: "desc" },
    });
    res.json(calls);
  } catch (error) {
    logger.error("Failed to fetch calls for client:", error);
    res.status(500).json({ error: "Failed to fetch calls" });
  }
};

export const transferCall = async (req: Request, res: Response) => {
  try {
    const { callId, targetNumber, type } = req.body;
    logger.info(
      `Initiating ${type} transfer for call ${callId} to ${targetNumber}`,
    );

    // In a real scenario, we would call VideoSDK API here
    const call = await prisma.call.update({
      where: { id: callId },
      data: { status: `TRANSFERRED (${type})` },
      include: { client: true, agent: true },
    });

    const io = req.app.get("io");
    if (io) io.emit("call-updated", call);

    res.json({ success: true, message: `${type} transfer initiated` });
  } catch (error) {
    logger.error("Transfer failed:", error);
    res.status(500).json({ error: "Transfer failed" });
  }
};

export const joinConference = async (req: Request, res: Response) => {
  try {
    const { callId, participantNumber } = req.body;
    logger.info(`Adding ${participantNumber} to conference for call ${callId}`);

    const call = await prisma.call.update({
      where: { id: callId },
      data: { status: "CONFERENCE" },
      include: { client: true, agent: true },
    });

    const io = req.app.get("io");
    if (io) io.emit("call-updated", call);

    res.json({ success: true, message: "Participant added to conference" });
  } catch (error) {
    logger.error("Conference failed:", error);
    res.status(500).json({ error: "Conference failed" });
  }
};

export const deleteCall = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await prisma.call.delete({ where: { id } });
    res.json({ message: "Call record deleted successfully" });
  } catch (error) {
    res.status(500).json({ error: "Failed to delete call record" });
  }
};

/**
 * Endpoint to fetch recording for a specific call with retries
 */
export const fetchRecordingForCall = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const call = await prisma.call.findUnique({ where: { id } });

    if (!call) {
      return res.status(404).json({ error: "Call not found" });
    }

    if (!call.roomId) {
      return res.status(400).json({ error: "Call has no roomId" });
    }

    if (call.recordingUrl) {
      return res.json({ message: "Recording already exists", recording: call });
    }

    logger.info(
      `Attempting to fetch recording for call ${id} (room ${call.roomId})`,
    );

    // Use the fallback mechanism with retries
    const recordingUrl = await VideoSDKService.fetchRecordingWithFallback(
      call.roomId,
      5,
      1500,
    );

    if (recordingUrl) {
      // Update the call with the recording
      const updatedCall = await prisma.call.update({
        where: { id },
        data: { recordingUrl },
        include: { client: true, agent: true },
      });

      logger.info(
        `Successfully fetched recording for call ${id}: ${recordingUrl}`,
      );
      return res.json({ success: true, recording: updatedCall });
    } else {
      logger.warn(`Could not fetch recording for call ${id} after retries`);
      return res.status(404).json({
        error: "Recording not available yet. Please try again in 1 minute.",
        roomId: call.roomId,
      });
    }
  } catch (error) {
    logger.error("Failed to fetch recording:", error);
    res.status(500).json({ error: "Failed to fetch recording" });
  }
};

/**
 * Get recording stats for debugging
 */
export const getRecordingStats = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const call = await prisma.call.findUnique({ where: { id } });

    if (!call || !call.roomId) {
      return res.status(404).json({ error: "Call or roomId not found" });
    }

    const stats = await VideoSDKService.getRecordingStats(call.roomId);

    return res.json({
      callId: id,
      roomId: call.roomId,
      recordingStatus: call.recordingUrl ? "stored" : "pending",
      storedRecordingUrl: call.recordingUrl,
      stats,
    });
  } catch (error) {
    logger.error("Failed to get recording stats:", error);
    res.status(500).json({ error: "Failed to get recording stats" });
  }
};

/**
 * Manually update recording URL for a call
 */
export const updateRecordingUrl = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { recordingUrl } = req.body;

    if (!recordingUrl) {
      return res.status(400).json({ error: "recordingUrl is required" });
    }

    const call = await prisma.call.update({
      where: { id },
      data: { recordingUrl },
      include: { client: true, agent: true },
    });

    logger.info(`Updated call ${id} with recording URL: ${recordingUrl}`);
    return res.json({ success: true, call });
  } catch (error) {
    logger.error("Failed to update recording URL:", error);
    res.status(500).json({ error: "Failed to update recording URL" });
  }
};
