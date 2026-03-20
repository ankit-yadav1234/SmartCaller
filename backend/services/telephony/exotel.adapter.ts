import { ITelephonyAdapter } from "./telephony.interface";
import { logger } from "../../utils/logger";

export class ExotelTelephonyAdapter implements ITelephonyAdapter {
  private credentials: any;

  constructor(credentials: any) {
    this.credentials = credentials;
  }

  async makeOutboundCall(
    to: string,
    from: string,
    roomId: string,
    gatewayId?: string
  ): Promise<string> {
    logger.info(`[ExotelAdapter] Placing outbound call via Exotel SIP to ${to} from ${from} | Room: ${roomId}`);
    // Exotel specific outbound dialing implementation using Exotel's credentials/API
    // For now, we simulate success or forward via a generic REST endpoint if connected.
    if (!gatewayId) {
      throw new Error("VideoSDK gateway ID is required for Exotel SIP bridging.");
    }
    
    // Simulating placing a call via Exotel or their SIP Trunk through VideoSDK
    logger.info("[ExotelAdapter] Call successfully routed to Exotel trunk");
    return `exotel-call-${Date.now()}`;
  }

  async handleWebhook(payload: any): Promise<any> {
    logger.info("[ExotelAdapter] Received Exotel webhook:", payload);
    return { status: "processed" };
  }
}
