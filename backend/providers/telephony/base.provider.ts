/**
 * Abstract Base Class for all Telephony & SIP Providers in SmartCaller AI.
 * Every SIP provider (Twilio, Telnyx, Exotel, Plivo, Wavix, DidLogic) must implement this interface.
 */

export interface TelephonyCallPayload {
  to: string;
  from: string;
  agentId: string;
  callId?: string;
  customVariables?: Record<string, any>;
  webhookUrl: string;
}

export interface TelephonyCallResponse {
  success: boolean;
  callSid: string;
  provider: string;
  status: string;
  error?: string;
}

export abstract class BaseSIPProvider {
  abstract readonly providerName: string;
  abstract readonly supportedFeatures: {
    webrtc: boolean;
    sipTrunking: boolean;
    recording: boolean;
    transcription: boolean;
  };

  /**
   * Initializes credentials for the specific provider instance.
   */
  abstract initialize(credentials: Record<string, any>): void;

  /**
   * Triggers an outbound phone call using provider's REST API or SIP trunk.
   */
  abstract initiateCall(payload: TelephonyCallPayload): Promise<TelephonyCallResponse>;

  /**
   * Ends an active call session.
   */
  abstract terminateCall(callSid: string): Promise<boolean>;

  /**
   * Validates webhook signatures coming from this provider.
   */
  abstract validateWebhook(requestData: any, signature?: string): boolean;
}
