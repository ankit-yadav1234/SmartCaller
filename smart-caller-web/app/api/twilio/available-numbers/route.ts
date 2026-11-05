import { NextResponse } from 'next/server';

const TWILIO_ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID;
const TWILIO_AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN;

async function fetchTwilioNumbers(country: string, contains: string) {
  if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN) {
    console.warn("Twilio credentials missing in frontend environment variables.");
    return [];
  }
  let url = `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_ACCOUNT_SID}/AvailablePhoneNumbers/${country}/Local.json`;
  
  if (contains) {
    url += `?Contains=${encodeURIComponent(contains)}`;
  }

  const response = await fetch(url, {
    headers: {
      Authorization: "Basic " + Buffer.from(`${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`).toString("base64"),
    },
    cache: 'no-store'
  });

  if (!response.ok) {
    if (response.status === 404) return null; // e.g. Country not supported
    throw new Error(`Twilio API error: ${response.statusText}`);
  }

  const data = await response.json();
  return data.available_phone_numbers || [];
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const country = searchParams.get('country') || 'US';
    // Remove formatting from input to get just digits for searching
    const rawContains = searchParams.get('contains') || '';
    const contains = rawContains.replace(/\D/g, ''); 
    
    // First attempt: Exact match
    let twilioNumbers = await fetchTwilioNumbers(country, contains);

    // If exact match is empty and length > 3, try matching first 3 digits (Area code)
    if (twilioNumbers !== null && twilioNumbers.length === 0 && contains.length > 3) {
      twilioNumbers = await fetchTwilioNumbers(country, contains.substring(0, 3));
    }

    // If still empty, try without contains to just get any available numbers
    if (twilioNumbers !== null && twilioNumbers.length === 0) {
      twilioNumbers = await fetchTwilioNumbers(country, "");
    }

    let numbers = [];

    // Fallback: If Twilio returned 404 (e.g. IN country isn't supported for local numbers)
    // we generate simulated numbers matching their search query.
    if (twilioNumbers === null) {
      const mockPrefix = contains ? contains.substring(0, 4) : "8044";
      numbers = [
        {
          id: `+91${mockPrefix}319120`,
          phoneNumber: `+91 ${mockPrefix} 319120`,
          friendlyName: `+91 ${mockPrefix} 319120`,
          region: "India",
          voice: true,
          price: "400 Rs"
        },
        {
          id: `+91${mockPrefix}319121`,
          phoneNumber: `+91 ${mockPrefix} 319121`,
          friendlyName: `+91 ${mockPrefix} 319121`,
          region: "India",
          voice: true,
          price: "400 Rs"
        },
        {
          id: `+91${mockPrefix}319122`,
          phoneNumber: `+91 ${mockPrefix} 319122`,
          friendlyName: `+91 ${mockPrefix} 319122`,
          region: "India",
          voice: true,
          price: "400 Rs"
        }
      ];
    } else {
      numbers = twilioNumbers.map((num: any) => ({
        id: num.phone_number,
        phoneNumber: num.phone_number,
        friendlyName: num.friendly_name,
        region: num.locality || num.region || "United States",
        voice: num.capabilities?.voice || false,
        price: "$1.15/mo"
      }));
    }

    return NextResponse.json({ numbers });
  } catch (error: any) {
    console.error("Failed to fetch Available Twilio numbers:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
