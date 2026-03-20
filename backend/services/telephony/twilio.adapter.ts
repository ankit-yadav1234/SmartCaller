import { ITelephonyAdapter } from "./telephony.interface";
import twilio from "twilio";
import axios from "axios";
import jwt from "jsonwebtoken";
import { logger } from "../../utils/logger";

export class TwilioTelephonyAdapter implements ITelephonyAdapter {
  private credentials: any;
  private client: any;

  constructor(credentials: any) {
    this.credentials = credentials;
    const accountSid = credentials?.accountSid || process.env.TWILIO_ACCOUNT_SID;
    const authToken = credentials?.authToken || process.env.TWILIO_AUTH_TOKEN;
    if (accountSid && authToken) {
      this.client = twilio(accountSid, authToken);
    }
  }

  private getHeaders(): { [key: string]: string } {
    const apiKey = process.env.VIDEOSDK_API_KEY;
    const secret = process.env.VIDEOSDK_SECRET_KEY;
    if (!apiKey || !secret) {
      throw new Error("VideoSDK API keys are missing in environment variables.");
    }
    const payload = { apikey: apiKey, permissions: ["allow_join", "allow_mod"] };
    const token = jwt.sign(payload, secret, { expiresIn: "24h", algorithm: "HS256" });
    return {
      Authorization: token,
      "Content-Type": "application/json",
    };
  }

  async makeOutboundCall(
    to: string,
    from: string,
    roomId: string,
    gatewayId?: string
  ): Promise<string> {
    try {
      const activeTwilioNumber = process.env.TWILIO_PHONE_NUMBER || "+19714637821";
      // Ensure callerId uses active verified Twilio phone number, ignoring legacy placeholders
      const callerId = (from && from !== "+17019374417" && from !== "+1234567890" && from.trim().length > 5) 
        ? from 
        : activeTwilioNumber;
      logger.info(`[TwilioAdapter] Initiating direct Twilio outbound call to ${to} from ${callerId} for room ${roomId}`);

      if (this.client) {
        // Direct Twilio REST Call -> Bridges into VideoSDK Room via SIP URI
        const twiml = `<Response><Dial><Sip>sip:${roomId}@inbound.videosdk.live</Sip></Dial></Response>`;
        const call = await this.client.calls.create({
          twiml,
          to,
          from: callerId,
        });
        logger.info(`[TwilioAdapter] Direct Twilio Call Created successfully: SID=${call.sid}, Status=${call.status}`);
        return call.sid;
      }

      // Fallback: VideoSDK SIP call endpoint
      const payload = {
        sipCallTo: to,
        sipCallFrom: callerId,
        destinationRoomId: roomId,
        gatewayId: gatewayId || process.env.VIDEOSDK_GATEWAY_ID,
        recording: {
          enabled: true,
          theme: "DARK",
        },
      };

      const response = await axios({
        method: "POST",
        url: "https://api.videosdk.live/v2/sip/call",
        headers: this.getHeaders(),
        data: payload,
      });

      return response.data?.data?.id || response.data?.id || "sip-call-initiated";
    } catch (error: any) {
      const errMsg = error.response?.data?.message || error.message;
      logger.error(`[TwilioAdapter] Failed to make outbound call: ${errMsg}`);
      throw new Error(`Twilio/VideoSDK Error: ${errMsg}`);
    }
  }

  async handleWebhook(payload: any): Promise<any> {
    logger.info("[TwilioAdapter] Received Twilio webhook event:", payload);
    return { status: "processed" };
  }
}

