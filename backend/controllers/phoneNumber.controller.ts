import { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";
import { logger } from "../utils/logger";
import twilio from "twilio";

const prisma = new PrismaClient();

function getTwilioClient() {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  if (accountSid && authToken && accountSid.startsWith("AC")) {
    return twilio(accountSid, authToken);
  }
  return null;
}

const safeProviderSelect = {
  select: {
    id: true,
    name: true,
    type: true,
    isActive: true,
    createdAt: true,
    updatedAt: true,
  },
};

export const getPhoneNumbers = async (req: Request, res: Response) => {
  try {
    const numbers = await prisma.phoneNumber.findMany({
      include: { provider: safeProviderSelect, agent: true },
      orderBy: { createdAt: "desc" },
    });
    res.json(numbers);
  } catch (error) {
    logger.error("Failed to fetch phone numbers:", error);
    res.status(500).json({ error: "Failed to fetch phone numbers" });
  }
};

export const getPhoneNumberById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const number = await prisma.phoneNumber.findUnique({
      where: { id },
      include: { provider: safeProviderSelect, agent: true },
    });
    if (!number) {
      return res.status(404).json({ error: "Phone number not found" });
    }
    res.json(number);
  } catch (error) {
    logger.error("Failed to fetch phone number details:", error);
    res.status(500).json({ error: "Failed to fetch phone number details" });
  }
};

export const createPhoneNumber = async (req: Request, res: Response) => {
  try {
    const { number, friendlyName, providerId, agentId, videoSdkGatewayId, isActive, type } = req.body;
    if (!number || !friendlyName || !providerId) {
      return res.status(400).json({ error: "Number, friendlyName, and providerId are required." });
    }

    // Format input number to E.164
    let formattedNumber = String(number).replace(/[^\d+]/g, "");
    if (!formattedNumber.startsWith("+")) {
      formattedNumber = "+" + formattedNumber;
    }

    // Check if provider exists
    const provider = await prisma.telephonyProvider.findUnique({
      where: { id: providerId },
    });
    if (!provider) {
      return res.status(400).json({ error: "Linked Telephony Provider not found." });
    }

    const dataPayload: any = {
      number: formattedNumber,
      friendlyName,
      providerId,
      agentId: agentId || null,
      videoSdkGatewayId: videoSdkGatewayId || null,
      isActive: isActive !== undefined ? isActive : true,
    };
    if (type) {
      dataPayload.type = type;
    }

    const phone = await prisma.phoneNumber.create({
      data: dataPayload,
      include: { provider: safeProviderSelect, agent: true },
    });

    logger.info(`Created phone number entry: ${phone.number} linked to provider: ${phone.provider.name}`);
    res.status(201).json(phone);
  } catch (error: any) {
    logger.error("Failed to create phone number:", error);
    if (error.code === "P2002") {
      return res.status(400).json({ error: "This phone number is already registered." });
    }
    res.status(500).json({ error: "Failed to create phone number" });
  }
};

export const updatePhoneNumber = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { number, friendlyName, providerId, agentId, videoSdkGatewayId, isActive, type } = req.body;

    const dataPayload: any = {
      number,
      friendlyName,
      providerId,
      agentId: agentId || null,
      videoSdkGatewayId: videoSdkGatewayId || null,
      isActive,
    };
    if (type) {
      dataPayload.type = type;
    }

    const phone = await prisma.phoneNumber.update({
      where: { id },
      data: dataPayload,
      include: { provider: safeProviderSelect, agent: true },
    });

    logger.info(`Updated phone number: ${phone.number}`);
    res.json(phone);
  } catch (error) {
    logger.error("Failed to update phone number:", error);
    res.status(500).json({ error: "Failed to update phone number" });
  }
};

export const deletePhoneNumber = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    await prisma.phoneNumber.delete({
      where: { id },
    });

    logger.info(`Deleted phone number entry: ${id}`);
    res.json({ message: "Phone number deleted successfully" });
  } catch (error) {
    logger.error("Failed to delete phone number:", error);
    res.status(500).json({ error: "Failed to delete phone number" });
  }
};

// --- TWILIO / MULTI-PROVIDER UTILITIES ---

/**
 * Fetch available numbers from Twilio or Provider API
 */
export const getAvailableNumbers = async (req: Request, res: Response) => {
  try {
    const country = (req.query.country as string) || "US";
    const client = getTwilioClient();

    if (client) {
      try {
        const available = await client.availablePhoneNumbers(country).local.list({
          limit: 10,
          voiceEnabled: true,
          smsEnabled: true,
        });

        if (available && available.length > 0) {
          const formatted = available.map((n) => ({
            number: n.phoneNumber,
            friendlyName: n.friendlyName,
            locality: n.locality || n.region || "Local",
            capabilities: {
              voice: n.capabilities.voice,
              sms: (n.capabilities as any).SMS ?? (n.capabilities as any).sms,
              mms: (n.capabilities as any).MMS ?? (n.capabilities as any).mms,
            },
            monthlyPrice: "$1.15",
            provider: "Twilio",
          }));
          return res.json({ source: "live", numbers: formatted });
        }
      } catch (err: any) {
        logger.warn("Twilio available numbers fetch error, utilizing curated numbers list:", err.message);
      }
    }

    // Fallback curated numbers list for multi-provider demonstration & fallback
    const fallbackNumbers = [
      { number: "+14155552671", friendlyName: "(415) 555-2671", locality: "San Francisco, CA", capabilities: { voice: true, sms: true, mms: true }, monthlyPrice: "$1.15", provider: "Twilio" },
      { number: "+12125558902", friendlyName: "(212) 555-8902", locality: "New York, NY", capabilities: { voice: true, sms: true, mms: false }, monthlyPrice: "$1.00", provider: "Plivo" },
      { number: "+13125553411", friendlyName: "(312) 555-3411", locality: "Chicago, IL", capabilities: { voice: true, sms: true, mms: true }, monthlyPrice: "$1.10", provider: "Telnyx" },
      { number: "+918049018292", friendlyName: "+91 80 4901 8292", locality: "Bengaluru, IN", capabilities: { voice: true, sms: false, mms: false }, monthlyPrice: "₹120", provider: "Exotel" },
      { number: "+17025559812", friendlyName: "(702) 555-9812", locality: "Las Vegas, NV", capabilities: { voice: true, sms: true, mms: true }, monthlyPrice: "$1.15", provider: "Twilio" },
    ];

    res.json({ source: "curated", numbers: fallbackNumbers });
  } catch (error) {
    logger.error("Failed to fetch available numbers:", error);
    res.status(500).json({ error: "Failed to fetch available numbers" });
  }
};

/**
 * Sync active numbers directly from Twilio account into DB
 */
export const syncTwilioNumbers = async (req: Request, res: Response) => {
  try {
    const client = getTwilioClient();
    if (!client) {
      return res.status(400).json({ error: "Twilio credentials not configured in backend .env" });
    }

    // Get or create Twilio provider entry
    let twilioProvider = await prisma.telephonyProvider.findFirst({
      where: { type: "TWILIO" },
    });

    if (!twilioProvider) {
      twilioProvider = await prisma.telephonyProvider.create({
        data: {
          name: "Twilio",
          type: "TWILIO",
          credentials: {
            accountSid: process.env.TWILIO_ACCOUNT_SID,
            authToken: process.env.TWILIO_AUTH_TOKEN,
          },
          isActive: true,
        },
      });
    }

    const incoming = await client.incomingPhoneNumbers.list();
    const synced: any[] = [];

    for (const num of incoming) {
      let formattedNumber = num.phoneNumber;
      if (!formattedNumber.startsWith("+")) {
        formattedNumber = "+" + formattedNumber;
      }

      const existing = await prisma.phoneNumber.findUnique({
        where: { number: formattedNumber },
      });

      if (!existing) {
        const created = await prisma.phoneNumber.create({
          data: {
            number: formattedNumber,
            friendlyName: num.friendlyName || formattedNumber,
            providerId: twilioProvider.id,
            videoSdkGatewayId: process.env.VIDEOSDK_GATEWAY_ID || null,
            isActive: true,
          },
          include: { provider: safeProviderSelect, agent: true },
        });
        synced.push(created);
      } else {
        synced.push(existing);
      }
    }

    res.json({ message: `Successfully synced ${synced.length} numbers from Twilio`, numbers: synced });
  } catch (error: any) {
    logger.error("Twilio sync failed:", error);
    res.status(500).json({ error: error.message || "Failed to sync numbers with Twilio" });
  }
};
