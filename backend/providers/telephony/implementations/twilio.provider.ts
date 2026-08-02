import { BaseSIPProvider, TelephonyCallPayload, TelephonyCallResponse } from '../base.provider';
import twilio from 'twilio';

export class TwilioProvider extends BaseSIPProvider {
  readonly providerName = 'TWILIO';
  readonly supportedFeatures = {
    webrtc: true,
    sipTrunking: true,
    recording: true,
    transcription: true,
  };

  private client: any = null;
  private accountSid: string = '';
  private authToken: string = '';

  initialize(credentials: Record<string, any>): void {
    this.accountSid = credentials.accountSid || process.env.TWILIO_ACCOUNT_SID || '';
    this.authToken = credentials.authToken || process.env.TWILIO_AUTH_TOKEN || '';
    if (this.accountSid && this.authToken) {
      this.client = twilio(this.accountSid, this.authToken);
    }
  }

  async initiateCall(payload: TelephonyCallPayload): Promise<TelephonyCallResponse> {
    try {
      if (!this.client) {
        this.initialize({});
      }

      if (!this.client) {
        throw new Error('Twilio credentials not configured.');
      }

      const call = await this.client.calls.create({
        url: payload.webhookUrl,
        to: payload.to,
        from: payload.from,
      });

      return {
        success: true,
        callSid: call.sid,
        provider: this.providerName,
        status: call.status,
      };
    } catch (error: any) {
      console.error('[TwilioProvider] Failed to initiate call:', error.message);
      return {
        success: false,
        callSid: '',
        provider: this.providerName,
        status: 'FAILED',
        error: error.message,
      };
    }
  }

  async terminateCall(callSid: string): Promise<boolean> {
    try {
      if (!this.client) this.initialize({});
      await this.client.calls(callSid).update({ status: 'completed' });
      return true;
    } catch (error) {
      console.error('[TwilioProvider] Failed to terminate call:', error);
      return false;
    }
  }

  validateWebhook(requestData: any, signature?: string): boolean {
    return true; // Webhook validation logic
  }
}
