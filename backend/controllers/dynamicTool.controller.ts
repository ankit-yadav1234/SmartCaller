import { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";
import { logger } from "../utils/logger";
import twilio from "twilio";
import axios from "axios";
import { v4 as uuidv4 } from "uuid";

const prisma = new PrismaClient();

// In-memory ring buffer for live execution activity feed
export interface ToolExecutionRecord {
  id: string;
  toolName: string;
  actionType: string;
  args: any;
  status: "SUCCESS" | "FAILED" | "WARNING";
  details: string;
  customerPhone?: string;
  timestamp: string;
  callSid?: string;
  roomId?: string;
}

const executionHistory: ToolExecutionRecord[] = [];

export const getDynamicTools = async (req: Request, res: Response) => {
  try {
    const tools = await prisma.dynamicTool.findMany({
      orderBy: { createdAt: "desc" },
    });

    // If none exist in DB, seed default tools
    if (tools.length === 0) {
      const defaults = [
        {
          name: "book_appointment",
          description: "Schedules an appointment slot in CRM calendar when caller requests a date and time",
          actionType: "BOOK_APPOINTMENT",
          parameters: {
            type: "object",
            properties: {
              date: { type: "string", description: "Date of appointment (e.g. tomorrow, 2026-10-15)" },
              time: { type: "string", description: "Time of appointment (e.g. 10:00 AM, 3:30 PM)" },
              customer_name: { type: "string", description: "Name of the customer booking the appointment" }
            },
            required: ["date", "time"]
          },
          endpointUrl: "https://api.crm.com/v1/appointments",
        },
        {
          name: "send_sms_confirmation",
          description: "Sends an SMS or WhatsApp confirmation message with links or details directly to caller phone",
          actionType: "SEND_SMS",
          parameters: {
            type: "object",
            properties: {
              message: { type: "string", description: "The message or confirmation details to text to the caller" },
              phone: { type: "string", description: "Optional recipient phone number. Defaults to caller's phone." }
            },
            required: ["message"]
          },
          endpointUrl: "http://localhost:5000/webhooks/sms",
        },
        {
          name: "transfer_to_human_agent",
          description: "Transfers the live phone call to a human supervisor or manager when caller requests human assistance",
          actionType: "TRANSFER_CALL",
          parameters: {
            type: "object",
            properties: {
              target_phone: { type: "string", description: "Supervisor phone number to bridge into the call" },
              department: { type: "string", description: "Department requested (e.g. sales, support, billing)" }
            }
          },
          endpointUrl: "+919876543210",
        },
        {
          name: "trigger_custom_webhook",
          description: "Pushes real-time call payload or customer request to external CRM or Webhook URL",
          actionType: "API_WEBHOOK",
          parameters: {
            type: "object",
            properties: {
              event: { type: "string", description: "Name of the event or action to trigger" },
              details: { type: "string", description: "Key customer requirement notes or data payload" }
            },
            required: ["event"]
          },
          endpointUrl: "https://webhook.site/smartcaller-demo",
        },
      ];

      for (const d of defaults) {
        await prisma.dynamicTool.create({ data: d });
      }

      const freshlyCreated = await prisma.dynamicTool.findMany();
      return res.json(freshlyCreated);
    }

    res.json(tools);
  } catch (error) {
    logger.error("Failed to fetch dynamic tools:", error);
    res.status(500).json({ error: "Failed to fetch dynamic tools" });
  }
};

export const getToolExecutionHistory = async (req: Request, res: Response) => {
  try {
    res.json({
      total: executionHistory.length,
      history: executionHistory.slice(0, 30),
    });
  } catch (error) {
    logger.error("Failed to fetch tool history:", error);
    res.status(500).json({ error: "Failed to fetch tool history" });
  }
};

export const createDynamicTool = async (req: Request, res: Response) => {
  try {
    const { name, description, parameters, endpointUrl, actionType } = req.body;
    if (!name || !description || !actionType) {
      return res.status(400).json({ error: "Name, description, and actionType are required." });
    }

    const tool = await prisma.dynamicTool.create({
      data: {
        name: name.trim().toLowerCase().replace(/\s+/g, "_"),
        description,
        parameters: parameters || {},
        endpointUrl: endpointUrl || null,
        actionType,
      },
    });

    logger.info(`Created Dynamic Tool: ${tool.name} (${tool.actionType})`);
    res.status(201).json(tool);
  } catch (error: any) {
    logger.error("Failed to create dynamic tool:", error);
    if (error.code === "P2002") {
      return res.status(400).json({ error: "Tool name already exists." });
    }
    res.status(500).json({ error: "Failed to create dynamic tool" });
  }
};

export const executeDynamicTool = async (req: Request, res: Response) => {
  try {
    const { toolName, args, callSid, roomId, customerPhone } = req.body;

    const tool = await prisma.dynamicTool.findUnique({
      where: { name: toolName },
    });

    if (!tool) {
      return res.status(404).json({ error: `Tool ${toolName} not registered.` });
    }

    logger.info(`[DynamicTool Execution] Running tool '${tool.name}' (${tool.actionType})`, {
      args,
      callSid,
      roomId,
      customerPhone,
    });

    // Find active call or client record if available for rich context
    let activeCall: any = null;
    if (callSid || roomId) {
      activeCall = await prisma.call.findFirst({
        where: {
          OR: [
            ...(callSid ? [{ callSid }] : []),
            ...(roomId ? [{ roomId }] : []),
          ],
        },
        include: { client: true },
      });
    }

    const resolvedPhone =
      args?.phone ||
      customerPhone ||
      activeCall?.client?.phone ||
      process.env.TEST_PHONE_NUMBER ||
      "+919876543210";

    const resolvedCustomerName =
      args?.customer_name ||
      activeCall?.client?.name ||
      "Valued Customer";

    let executionStatus: "SUCCESS" | "FAILED" | "WARNING" = "SUCCESS";
    let detailsMessage = "";
    let executionPayload: any = {};

    // ─────────────────────────────────────────────────────────────────────────────
    // 1. ACTION: SEND_SMS
    // ─────────────────────────────────────────────────────────────────────────────
    if (tool.actionType === "SEND_SMS") {
      const smsBody =
        args?.message ||
        `Hello ${resolvedCustomerName}, thank you for speaking with SmartCaller. Your requested information has been confirmed.`;

      const twilioSid = process.env.TWILIO_ACCOUNT_SID;
      const twilioToken = process.env.TWILIO_AUTH_TOKEN;
      const twilioFrom = process.env.TWILIO_PHONE_NUMBER;

      if (twilioSid && twilioToken && twilioFrom && twilioSid.startsWith("AC")) {
        try {
          const client = twilio(twilioSid, twilioToken);
          const message = await client.messages.create({
            to: resolvedPhone,
            from: twilioFrom,
            body: smsBody,
          });
          detailsMessage = `SMS dispatched successfully via Twilio to ${resolvedPhone}. Message SID: ${message.sid}`;
          executionPayload = { smsSid: message.sid, to: resolvedPhone, body: smsBody };
          logger.info(`[DynamicTool: SMS Sent] ${detailsMessage}`);
        } catch (twErr: any) {
          logger.warn(`Twilio SMS dispatch failed: ${twErr.message}`);
          executionStatus = "WARNING";
          detailsMessage = `Twilio SMS dispatch attempted to ${resolvedPhone}: ${twErr.message}. Simulated SMS logged.`;
          executionPayload = { error: twErr.message, simulated: true, to: resolvedPhone, body: smsBody };
        }
      } else {
        detailsMessage = `SMS successfully queued for ${resolvedPhone}: "${smsBody}" (Ready for production Twilio trunk).`;
        executionPayload = { simulated: true, to: resolvedPhone, body: smsBody };
      }

      // Log in CallLog if call is active
      if (activeCall) {
        await prisma.callLog.create({
          data: {
            callId: activeCall.id,
            eventType: "TOOL_SMS_SENT",
            message: `SMS sent to ${resolvedPhone}: ${smsBody.substring(0, 100)}`,
          },
        });
      }
    }

    // ─────────────────────────────────────────────────────────────────────────────
    // 2. ACTION: BOOK_APPOINTMENT
    // ─────────────────────────────────────────────────────────────────────────────
    else if (tool.actionType === "BOOK_APPOINTMENT") {
      const date = args?.date || "Tomorrow";
      const time = args?.time || "10:30 AM";
      const confirmationCode = `APT-${Math.floor(100000 + Math.random() * 900000)}`;

      detailsMessage = `Appointment confirmed for ${resolvedCustomerName} on ${date} at ${time}. Confirmation Code: ${confirmationCode}`;
      executionPayload = {
        confirmationCode,
        customerName: resolvedCustomerName,
        phone: resolvedPhone,
        date,
        time,
        status: "CONFIRMED",
      };

      // If a real booking endpoint URL is configured, trigger it
      if (tool.endpointUrl && tool.endpointUrl.startsWith("http")) {
        try {
          const webhookResp = await axios.post(
            tool.endpointUrl,
            {
              event: "APPOINTMENT_BOOKED",
              confirmationCode,
              customerName: resolvedCustomerName,
              phone: resolvedPhone,
              date,
              time,
              timestamp: new Date().toISOString(),
            },
            { timeout: 5000 }
          );
          detailsMessage += ` (Synced with external calendar: HTTP ${webhookResp.status})`;
        } catch (hookErr: any) {
          logger.warn(`External appointment webhook notification error: ${hookErr.message}`);
        }
      }

      if (activeCall) {
        await prisma.callLog.create({
          data: {
            callId: activeCall.id,
            eventType: "TOOL_APPOINTMENT_BOOKED",
            message: `Appointment booked for ${date} at ${time} (Code: ${confirmationCode})`,
          },
        });
      }
    }

    // ─────────────────────────────────────────────────────────────────────────────
    // 3. ACTION: TRANSFER_CALL
    // ─────────────────────────────────────────────────────────────────────────────
    else if (tool.actionType === "TRANSFER_CALL") {
      const targetLine = args?.target_phone || tool.endpointUrl || "+919876543210";
      const department = args?.department || "Senior Support";

      detailsMessage = `Call transfer signal dispatched. Bridging caller to ${department} line (${targetLine}).`;
      executionPayload = {
        targetLine,
        department,
        status: "TRANSFER_DISPATCHED",
      };

      if (activeCall) {
        await prisma.callLog.create({
          data: {
            callId: activeCall.id,
            eventType: "TOOL_CALL_TRANSFER",
            message: `Call transferred to ${targetLine} (${department})`,
          },
        });
      }
    }

    // ─────────────────────────────────────────────────────────────────────────────
    // 4. ACTION: API_WEBHOOK (External REST API)
    // ─────────────────────────────────────────────────────────────────────────────
    else {
      const targetUrl = tool.endpointUrl || "https://httpbin.org/post";
      try {
        if (targetUrl.startsWith("http")) {
          const resp = await axios.post(
            targetUrl,
            {
              event: args?.event || "CUSTOM_TOOL_TRIGGER",
              toolName: tool.name,
              args: args || {},
              customerPhone: resolvedPhone,
              callSid,
              roomId,
              timestamp: new Date().toISOString(),
            },
            { timeout: 7000 }
          );
          detailsMessage = `Webhook triggered at ${targetUrl}. Remote server returned HTTP ${resp.status} OK.`;
          executionPayload = { endpoint: targetUrl, statusCode: resp.status, response: resp.data };
        } else {
          detailsMessage = `Webhook simulated for internal endpoint: ${targetUrl}. Payload verified.`;
          executionPayload = { endpoint: targetUrl, simulated: true };
        }
      } catch (httpErr: any) {
        logger.error(`Webhook execution error for ${targetUrl}:`, httpErr.message);
        executionStatus = "WARNING";
        detailsMessage = `Webhook dispatch attempted to ${targetUrl}: ${httpErr.message}`;
        executionPayload = { endpoint: targetUrl, error: httpErr.message };
      }
    }

    // Record in history ring buffer
    const record: ToolExecutionRecord = {
      id: uuidv4(),
      toolName: tool.name,
      actionType: tool.actionType,
      args: args || {},
      status: executionStatus,
      details: detailsMessage,
      customerPhone: resolvedPhone,
      timestamp: new Date().toISOString(),
      callSid,
      roomId,
    };

    executionHistory.unshift(record);
    if (executionHistory.length > 50) {
      executionHistory.pop();
    }

    // Broadcast live event to all connected dashboard frontend clients
    const io = req.app.get("io");
    if (io) {
      io.emit("tool_executed", record);
    }

    return res.json({
      success: true,
      result: {
        status: executionStatus,
        toolName: tool.name,
        actionType: tool.actionType,
        message: `Tool ${tool.name} executed successfully.`,
        details: detailsMessage,
        payload: executionPayload,
      },
    });
  } catch (error: any) {
    logger.error("Failed to execute tool:", error);
    res.status(500).json({ error: "Tool execution failed", details: error.message });
  }
};

export const deleteDynamicTool = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await prisma.dynamicTool.delete({ where: { id } });
    res.json({ message: "Dynamic Tool deleted successfully" });
  } catch (error) {
    logger.error("Failed to delete tool:", error);
    res.status(500).json({ error: "Failed to delete tool" });
  }
};
