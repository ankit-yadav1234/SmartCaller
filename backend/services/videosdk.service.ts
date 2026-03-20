import axios from "axios";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import { logger } from "../utils/logger";
dotenv.config();

const API_BASE_URL = "https://api.videosdk.live/v2";

export class VideoSDKService {
  /**
   * Generates a short-lived VideoSDK JWT token using API key and Secret
   */
  static generateToken(): string {
    const apiKey = process.env.VIDEOSDK_API_KEY;
    const secret = process.env.VIDEOSDK_SECRET_KEY;

    if (!apiKey || !secret) {
      console.warn(
        "VIDEOSDK_API_KEY or secret missing. Using token if available.",
      );
      return process.env.VIDEOSDK_AUTH_TOKEN || "";
    }

    const payload = {
      apikey: apiKey,
      permissions: ["allow_join", "allow_mod"],
    };

    return jwt.sign(payload, secret, {
      expiresIn: "24h",
      algorithm: "HS256",
    });
  }

  /**
   * Helper to set auth header with dynamic token
   */
  static getHeaders() {
    return {
      Authorization: this.generateToken(),
      "Content-Type": "application/json",
    };
  }

  /**
   * Create a VideoSDK Meeting/Room
   */
  static async createRoom(): Promise<string> {
    try {
      const response = await axios({
        method: "POST",
        url: `${API_BASE_URL}/rooms`,
        headers: this.getHeaders(),
        data: {
          autoStartConfig: {
            recording: {
              enabled: true,
              config: {
                layout: { type: "GRID" },
                theme: "DARK"
              }
            }
          }
        }
      });

      if (!response.data.roomId) {
        logger.error("VideoSDK response missing roomId:", response.data);
        throw new Error("Invalid response from VideoSDK API");
      }

      logger.info(`VideoSDK Room Status: ${response.status}`, {
        roomId: response.data.roomId,
      });
      return response.data.roomId;
    } catch (error: any) {
      logger.error(
        "VideoSDK Create Room Error:",
        error?.response?.data || error.message,
      );
      throw new Error("Failed to create VideoSDK room");
    }
  }

  /**
   * Initiate an Outbound Telephony Call
   */
  static async makeOutboundCall(
    destinationNumber: string,
    callerId: string,
    meetingId: string,
    gatewayId?: string,
  ) {
    try {
      const payload = {
        sipCallTo: destinationNumber,
        sipCallFrom: callerId || process.env.VIDEOSDK_CALLER_ID,
        destinationRoomId: meetingId,
        gatewayId: gatewayId || process.env.VIDEOSDK_GATEWAY_ID,
        recording: {
          enabled: true,
          theme: "DARK", // Default theme for recording
        },
      };

      logger.info("Initiating VideoSDK Outbound Call with payload:", payload);

      const response = await axios({
        method: "POST",
        url: `${API_BASE_URL}/sip/call`,
        headers: this.getHeaders(),
        data: payload,
      });

      logger.info(
        `VideoSDK SIP Call Status: ${response.status}`,
        response.data,
      );
      return response.data;
    } catch (error: any) {
      const errorData = error?.response?.data;
      logger.error("VideoSDK Outbound Call Error:", errorData || error.message);
      const errorMsg = errorData?.message || error.message;
      throw new Error(`VideoSDK Error: ${errorMsg}`);
    }
  }

  /**
   * Deactivate a VideoSDK Room (Force end the call and kick agent/SIP)
   */
  static async deactivateRoom(roomId: string) {
    try {
      logger.info(`Deactivating VideoSDK Room: ${roomId}`);
      const response = await axios({
        method: "POST",
        url: `${API_BASE_URL}/rooms/deactivate`,
        headers: this.getHeaders(),
        data: { roomId },
      });
      return response.data;
    } catch (error: any) {
      // It might return 400 if room is already ended, we can safely ignore
      logger.warn(
        `Room Deactivation warning for ${roomId}:`,
        error?.response?.data || error.message,
      );
    }
  }
  /**
   * Start recording for a VideoSDK Room explicitly
   */
  static async startRecording(roomId: string) {
    try {
      logger.info(`Starting recording for VideoSDK Room: ${roomId}`);
      const response = await axios({
        method: "POST",
        url: `${API_BASE_URL}/recordings/start`,
        headers: this.getHeaders(),
        data: { roomId },
      });
      return response.data;
    } catch (error: any) {
      logger.warn(
        `Failed to start recording for ${roomId}:`,
        error?.response?.data || error.message,
      );
    }
  }

  /**
   * End an active VideoSDK SIP Call dynamically
   */
  static async endSipCall(callId: string) {
    try {
      logger.info(`Force ending VideoSDK SIP Call: ${callId}`);
      const response = await axios({
        method: "POST",
        url: `${API_BASE_URL}/sip/call/end`,
        headers: this.getHeaders(),
        data: { callId },
      });
      return response.data;
    } catch (error: any) {
      logger.warn(
        `Could not end VideoSDK SIP call ${callId}:`,
        error?.response?.data || error.message,
      );
    }
  }

  /**
   * Dispatch the room to the Telephony Agent (Worker)
   */
  static async dispatchAgentJob(
    roomId: string,
    agentId: string = "MyTelephonyAgent",
  ) {
    try {
      logger.info(
        `Dispatching Agent Job for Room: ${roomId} to Agent: ${agentId}`,
      );
      const response = await axios({
        method: "POST",
        url: `${API_BASE_URL}/agents/jobs`,
        headers: this.getHeaders(),
        data: {
          roomId: roomId,
          agentId: agentId,
        },
      });
      logger.info(`Agent Job Start Status: ${response.status}`, response.data);
      return response.data;
    } catch (error: any) {
      const errorMsg = error?.response?.data?.message || error.message;
      // In early preview stages, VideoSDK/LiveKit might return 404/Not Found for custom frameworks,
      // but if the endpoint is right, it will return job details. Let's log but not crash the dialer.
      logger.error(
        `VideoSDK Agent Job Dispatch Error for Room ${roomId}:`,
        errorMsg,
      );
    }
  }

  static async fetchRecordingForRoom(roomId: string) {
    try {
      const response = await axios({
        method: "GET",
        url: `${API_BASE_URL}/recordings?roomId=${roomId}`,
        headers: this.getHeaders(),
      });

      const recordings = response.data?.data || response.data?.recordings || [];
      if (!Array.isArray(recordings) || recordings.length === 0) {
        logger.info(`No recordings found for room ${roomId}`);
        return null;
      }

      const recording = recordings[0];
      return (
        recording.fileUrl ||
        recording.url ||
        recording.downloadUrl ||
        recording.recordingUrl ||
        recording.file?.fileUrl ||
        null
      );
    } catch (error: any) {
      logger.warn(
        `Failed to fetch recording for ${roomId}:`,
        error?.response?.data || error.message,
      );
      return null;
    }
  }

  /**
   * Fetch recording with retries and fallback strategies
   */
  static async fetchRecordingWithFallback(
    roomId: string,
    maxRetries: number = 3,
    delayMs: number = 2000,
  ): Promise<string | null> {
    logger.info(
      `Attempting to fetch recording for room ${roomId} with ${maxRetries} retries`,
    );

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const recordingUrl = await this.fetchRecordingForRoom(roomId);
        if (recordingUrl) {
          logger.info(
            `✓ Recording found on attempt ${attempt}: ${recordingUrl}`,
          );
          return recordingUrl;
        }

        if (attempt < maxRetries) {
          const waitTime = delayMs * attempt;
          logger.info(
            `Recording not ready yet. Waiting ${waitTime}ms before retry ${attempt + 1}...`,
          );
          await new Promise((resolve) => setTimeout(resolve, waitTime));
        }
      } catch (err) {
        logger.error(
          `Attempt ${attempt} failed for room ${roomId}:`,
          err instanceof Error ? err.message : err,
        );
      }
    }

    logger.warn(
      `Could not fetch recording for room ${roomId} after ${maxRetries} attempts`,
    );
    return null;
  }

  /**
   * Get recording stats for debugging
   */
  static async getRecordingStats(roomId: string) {
    try {
      const response = await axios({
        method: "GET",
        url: `${API_BASE_URL}/recordings?roomId=${roomId}`,
        headers: this.getHeaders(),
      });

      return {
        pageInfo: response.data?.pageInfo,
        totalRecordings:
          (response.data?.data?.length || 0) +
          (response.data?.recordings?.length || 0),
        firstRecording:
          response.data?.data?.[0] || response.data?.recordings?.[0],
        rawResponse: response.data,
      };
    } catch (error: any) {
      logger.error(
        `Failed to get recording stats for ${roomId}:`,
        error?.message,
      );
      return null;
    }
  }
}
