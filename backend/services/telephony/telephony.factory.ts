import { ITelephonyAdapter } from "./telephony.interface";
import { TwilioTelephonyAdapter } from "./twilio.adapter";
import { ExotelTelephonyAdapter } from "./exotel.adapter";

export class TelephonyFactory {
  /**
   * Instantiates the correct ITelephonyAdapter based on the provider type.
   * @param type Provider type (e.g., "TWILIO", "EXOTEL")
   * @param credentials Credentials JSON object stored in the database
   */
  static getAdapter(type: string, credentials: any): ITelephonyAdapter {
    switch (type.toUpperCase()) {
      case "TWILIO":
        return new TwilioTelephonyAdapter(credentials);
      case "EXOTEL":
        return new ExotelTelephonyAdapter(credentials);
      default:
        throw new Error(`Unsupported telephony provider type: ${type}`);
    }
  }
}
