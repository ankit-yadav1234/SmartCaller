export interface ITelephonyAdapter {
  /**
   * Initiates an outbound call via the telephony provider
   * @param to Destination phone number
   * @param from Origin/caller ID phone number
   * @param roomId VideoSDK room ID to bridge call into
   * @param gatewayId VideoSDK Telephony Gateway ID
   * @returns Call SID or unique identifier from the provider
   */
  makeOutboundCall(
    to: string,
    from: string,
    roomId: string,
    gatewayId?: string
  ): Promise<string>;

  /**
   * Processes status webhooks from the telephony provider
   * @param payload Webhook request body
   */
  handleWebhook(payload: any): Promise<any>;
}
