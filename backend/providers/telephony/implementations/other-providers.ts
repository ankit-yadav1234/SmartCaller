import { BaseSIPProvider, TelephonyCallPayload, TelephonyCallResponse } from '../base.provider';

export class ExotelProvider extends BaseSIPProvider {
  readonly providerName = 'EXOTEL';
  readonly supportedFeatures = { webrtc: false, sipTrunking: true, recording: true, transcription: false };

  initialize(credentials: Record<string, any>): void {}

  async initiateCall(payload: TelephonyCallPayload): Promise<TelephonyCallResponse> {
    const mockCallSid = `exotel_${Date.now()}_${Math.random().toString(36).substring(7)}`;
    return { success: true, callSid: mockCallSid, provider: this.providerName, status: 'initiated' };
  }

  async terminateCall(callSid: string): Promise<boolean> { return true; }
  validateWebhook(requestData: any, signature?: string): boolean { return true; }
}

export class PlivoProvider extends BaseSIPProvider {
  readonly providerName = 'PLIVO';
  readonly supportedFeatures = { webrtc: true, sipTrunking: true, recording: true, transcription: true };

  initialize(credentials: Record<string, any>): void {}

  async initiateCall(payload: TelephonyCallPayload): Promise<TelephonyCallResponse> {
    const mockCallSid = `plivo_${Date.now()}_${Math.random().toString(36).substring(7)}`;
    return { success: true, callSid: mockCallSid, provider: this.providerName, status: 'initiated' };
  }

  async terminateCall(callSid: string): Promise<boolean> { return true; }
  validateWebhook(requestData: any, signature?: string): boolean { return true; }
}

export class WavixProvider extends BaseSIPProvider {
  readonly providerName = 'WAVIX';
  readonly supportedFeatures = { webrtc: true, sipTrunking: true, recording: true, transcription: true };

  initialize(credentials: Record<string, any>): void {}

  async initiateCall(payload: TelephonyCallPayload): Promise<TelephonyCallResponse> {
    const mockCallSid = `wavix_${Date.now()}_${Math.random().toString(36).substring(7)}`;
    return { success: true, callSid: mockCallSid, provider: this.providerName, status: 'initiated' };
  }

  async terminateCall(callSid: string): Promise<boolean> { return true; }
  validateWebhook(requestData: any, signature?: string): boolean { return true; }
}

export class DidLogicProvider extends BaseSIPProvider {
  readonly providerName = 'DIDLOGIC';
  readonly supportedFeatures = { webrtc: true, sipTrunking: true, recording: true, transcription: true };

  initialize(credentials: Record<string, any>): void {}

  async initiateCall(payload: TelephonyCallPayload): Promise<TelephonyCallResponse> {
    const mockCallSid = `didlogic_${Date.now()}_${Math.random().toString(36).substring(7)}`;
    return { success: true, callSid: mockCallSid, provider: this.providerName, status: 'initiated' };
  }

  async terminateCall(callSid: string): Promise<boolean> { return true; }
  validateWebhook(requestData: any, signature?: string): boolean { return true; }
}
