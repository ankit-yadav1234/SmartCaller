import twilio from 'twilio';

const getTwilioClient = () => {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  if (!accountSid || !authToken) {
    throw new Error('Twilio credentials are not configured');
  }
  return twilio(accountSid, authToken);
};

export class TwilioService {
  /**
   * Initiates an outbound call and connects it to the WebSocket media stream
   */
  static async makeOutboundCall(to: string, from: string, serverUrl: string) {
    try {
      const client = getTwilioClient();
      const call = await client.calls.create({
        twiml: `<Response>
                  <Connect>
                    <Stream url="wss://${serverUrl}/media-stream" />
                  </Connect>
                </Response>`,
        to: to,
        from: from
      });

      console.log(`Call initiated with SID: ${call.sid}`);
      return call.sid;
    } catch (error) {
      console.error('Twilio Error:', error);
      throw new Error('Failed to initiate outbound call');
    }
  }

  /**
   * Generates TwiML for an inbound call to connect to the AI agent
   */
  static getInboundTwiML(serverUrl: string) {
    const response = new twilio.twiml.VoiceResponse();
    const connect = response.connect();
    connect.stream({ url: `wss://${serverUrl}/media-stream` });
    return response.toString();
  }
}
