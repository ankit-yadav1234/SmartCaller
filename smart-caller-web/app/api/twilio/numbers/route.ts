import { NextResponse } from 'next/server';

const TWILIO_ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID;
const TWILIO_AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN;

export async function GET() {
  try {
    if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN) {
      return NextResponse.json({ numbers: [] });
    }
    const url = `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_ACCOUNT_SID}/IncomingPhoneNumbers.json`;
    
    const response = await fetch(url, {
      headers: {
        Authorization: "Basic " + Buffer.from(`${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`).toString("base64"),
      },
      cache: 'no-store'
    });

    if (!response.ok) {
      throw new Error(`Twilio API error: ${response.statusText}`);
    }

    const data = await response.json();
    
    // Map twilio numbers to a clean format
    const numbers = data.incoming_phone_numbers.map((num: any) => ({
      sid: num.sid,
      phoneNumber: num.phone_number,
      friendlyName: num.friendly_name,
      capabilities: num.capabilities,
      dateCreated: num.date_created
    }));

    return NextResponse.json({ numbers });
  } catch (error: any) {
    console.error("Failed to fetch Twilio numbers:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
