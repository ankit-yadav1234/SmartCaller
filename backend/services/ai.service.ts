import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from "dotenv";

dotenv.config();

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY || "");
const PRIMARY_MODEL = "gemini-3-flash-preview";
const FALLBACK_MODELS = ["gemini-3.1-pro-preview", "gemini-flash-latest"];

async function executeWithModelFallback(fn: (model: any) => Promise<any>) {
  const models = [PRIMARY_MODEL, ...FALLBACK_MODELS];
  let lastError: any = null;
  for (const modelName of models) {
    try {
      const model = genAI.getGenerativeModel({ model: modelName });
      return await fn(model);
    } catch (err: any) {
      lastError = err;
      console.warn(`[AIService] Model ${modelName} failed, attempting next fallback:`, err.message || err);
    }
  }
  throw lastError || new Error("All generative AI models failed");
}

export class AIService {
  /**
   * Generates a summary, sentiment, and keywords for a call transcript
   */
  static async generateCallSummary(transcript: string) {
    if (!transcript || transcript.length < 10) {
      return {
        summary: "Conversation too short for analysis.",
        sentiment: "NEUTRAL",
        keywords: "none"
      };
    }

    try {
      const prompt = `
        Analyze the following phone call transcript between an AI Voice Agent and a Human:
        
        Transcript: "${transcript}"
        
        Please provide the following in a strict JSON format:
        {
          "summary": "A concise 2-3 sentence summary of the conversation",
          "sentiment": "One of: POSITIVE, NEGATIVE, NEUTRAL",
          "keywords": "A comma-separated string of 4-5 key topics discussed"
        }
      `;

      const result = await executeWithModelFallback((m) => m.generateContent(prompt));
      const response = await result.response;
      const text = response.text();
      
      // Clean the text to ensure it's valid JSON
      const jsonStart = text.indexOf('{');
      const jsonEnd = text.lastIndexOf('}') + 1;
      const jsonStr = text.substring(jsonStart, jsonEnd);
      
      const analysis = JSON.parse(jsonStr);
      return {
        summary: analysis.summary || "No summary available.",
        sentiment: analysis.sentiment || "NEUTRAL",
        keywords: analysis.keywords || ""
      };
    } catch (error) {
      console.error("AI Summary Generation Error:", error);
      return {
        summary: "Failed to generate AI summary.",
        sentiment: "NEUTRAL",
        keywords: ""
      };
    }
  }

  /**
   * Specifically analyzes agent gaps and weaknesses based on transcript
   */
  static async analyzeAgentPerformance(transcript: string) {
    try {
      const prompt = `
        Analyze the following phone conversation between an AI Voice Agent and a Human.
        Identify where the AI agent is struggling, taking too long to respond, or being repetitive.
        
        Transcript: "${transcript}"
        
        Please provide the following in JSON format:
        {
          "agentWeaknesses": "Describe specifically where the agent failed or paused too long",
          "coachAdvice": "Practical steps to improve the agent's script or voice pattern",
          "responseScore": 85
        }
      `;

      const result = await executeWithModelFallback((m) => m.generateContent(prompt));
      const response = await result.response;
      const text = response.text();
      const jsonStart = text.indexOf('{');
      const jsonEnd = text.lastIndexOf('}') + 1;
      return JSON.parse(text.substring(jsonStart, jsonEnd));
    } catch (error) {
      return {
        agentWeaknesses: "Failed to analyze performance metrics.",
        coachAdvice: "Try increasing AI context limit.",
        responseScore: 0
      };
    }
  }

  /**
   * Generates an intelligent, human-like contextual email response
   */
  static async generateEmailResponse(params: {
    senderName?: string;
    senderEmail?: string;
    subject: string;
    body: string;
    companyName?: string;
    customInstructions?: string;
  }) {
    const {
      senderName = "Valued Customer",
      senderEmail = "",
      subject,
      body,
      companyName = "SmartCaller AI",
      customInstructions = "Be polite, helpful, and professional. Answer queries clearly and invite them for a demo or next step if appropriate."
    } = params;

    try {
      const prompt = `
        You are an advanced AI Customer Support & Email Operations Specialist for "${companyName}".
        
        INCOMING EMAIL DETAILS:
        - From: ${senderName} <${senderEmail}>
        - Subject: ${subject}
        - Message Body:
        """
        ${body}
        """

        ADDITIONAL INSTRUCTIONS & GUIDELINES:
        ${customInstructions}

        Task:
        1. Understand the sender's core intent, questions, and tone.
        2. Draft a polite, clear, professional, and helpful email reply.
        3. Do NOT make up false promises. If asking for a meeting, offer to coordinate a time or reply.
        
        Please provide the response in a strict JSON format matching this schema:
        {
          "subject": "Re: ${subject.replace(/^Re:\s*/i, '')}",
          "replyText": "The plain text email reply including greeting and professional sign-off",
          "replyHtml": "<p>The HTML formatted email reply with clean paragraph tags, bullet points if needed, and signature</p>",
          "keyIntent": "Brief 3-5 word summary of what the customer is asking",
          "sentiment": "One of: INQUIRY, COMPLAINT, INTERESTED, SUPPORT, SPAM",
          "shouldAutoReply": true
        }
      `;

      const result = await executeWithModelFallback((m) => m.generateContent(prompt));
      const response = await result.response;
      const text = response.text();
      const jsonStart = text.indexOf('{');
      const jsonEnd = text.lastIndexOf('}') + 1;
      const parsed = JSON.parse(text.substring(jsonStart, jsonEnd));
      return {
        subject: parsed.subject || `Re: ${subject}`,
        replyText: parsed.replyText || "Thank you for reaching out. We have received your inquiry and will follow up shortly.",
        replyHtml: parsed.replyHtml || `<p>${parsed.replyText || "Thank you for reaching out."}</p>`,
        keyIntent: parsed.keyIntent || "General Inquiry",
        sentiment: parsed.sentiment || "INQUIRY",
        shouldAutoReply: parsed.shouldAutoReply !== false
      };
    } catch (error: any) {
      console.error("AI Email Response Generation Error:", error.message || error);
      return {
        subject: `Re: ${subject}`,
        replyText: "Thank you for contacting us. We have received your email and our team will get back to you shortly.",
        replyHtml: "<p>Thank you for contacting us. We have received your email and our team will get back to you shortly.</p>",
        keyIntent: "General Inquiry",
        sentiment: "INQUIRY",
        shouldAutoReply: true
      };
    }
  }

  /**
   * Interactive multi-turn AI Chatbot conversation with persona and lead detection
   */
  static async chatWithBot(params: {
    message: string;
    conversationHistory?: Array<{ role: 'user' | 'model'; content: string }>;
    agentName?: string;
    agentPrompt?: string;
    companyName?: string;
    visitorInfo?: { name?: string; phone?: string; email?: string };
  }): Promise<{
    reply: string;
    detectedLead?: {
      name?: string;
      phone?: string;
      email?: string;
      intent?: string;
    };
    suggestedActions: string[];
  }> {
    const {
      message,
      conversationHistory = [],
      agentName = "SmartCaller AI Assistant",
      agentPrompt = "You are a professional, friendly, and knowledgeable AI Assistant for SmartCaller. Help users understand our AI Voice Calling, Bulk Email Automation, and CRM features. Reply naturally in Hinglish or English based on the user's language.",
      companyName = "SmartCaller AI",
    } = params;

    try {
      const systemInstruction = `
You are "${agentName}", an intelligent representative of "${companyName}".
PERSONA & INSTRUCTIONS:
${agentPrompt}

CORE KNOWLEDGE BASE:
- SmartCaller is an omni-channel AI platform offering:
  1. Automated AI Phone Calls (outbound cold calling, lead qualification, and customer follow-ups).
  2. Automated Gmail AI Responder & Bulk Email Outreach (up to thousands of personalized emails in minutes).
  3. Real-time Lead Capture & Telephony Integration.
  4. Plans start at ₹1,999/month (Starter), ₹4,999/month (Growth), and Enterprise custom plans.
- Communicate courteously, concisely, and helpfully.
- Support both English and natural Hinglish seamlessly.
- If the visitor shares their name, phone number, or email, acknowledge it politely and explain that a team member or AI agent can reach out with a demo or assistance.
`;

      // Format previous history into Gemini history format
      const formattedHistory = conversationHistory.slice(-10).map((turn) => ({
        role: turn.role === "user" ? "user" : "model",
        parts: [{ text: turn.content }],
      }));

      const result = await executeWithModelFallback(async (model) => {
        // Start chat with history
        const chat = model.startChat({
          history: formattedHistory,
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 800,
          },
        });

        // Prepend system instruction to the latest prompt if needed
        const promptToSend = conversationHistory.length === 0
          ? `[SYSTEM CONTEXT: ${systemInstruction}]\n\nUser Message: ${message}`
          : message;

        const response = await chat.sendMessage(promptToSend);
        return (await response.response).text();
      });

      // Quick heuristic regex check for contact info in user message
      const phoneMatch = message.match(/(\+?\d{1,3}[-.\s]?)?(\(?\d{3}\)?[-.\s]?)?[\d]{3}[-.\s]?[\d]{4}/);
      const emailMatch = message.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
      const nameMatch = message.match(/(?:my name is|i am|i'm|mera naam|naam hai)\s+([a-zA-Z\s]{2,25})/i);

      let detectedLead: any = undefined;
      if (phoneMatch || emailMatch || nameMatch) {
        detectedLead = {
          phone: phoneMatch ? phoneMatch[0].trim() : undefined,
          email: emailMatch ? emailMatch[0].trim() : undefined,
          name: nameMatch ? nameMatch[1].trim() : undefined,
          intent: "Sales / Product Inquiry",
        };
      }

      // Generate context-aware suggested action chips
      const suggestedActions: string[] = [];
      const lower = (message + " " + result).toLowerCase();
      if (lower.includes("price") || lower.includes("cost") || lower.includes("plan")) {
        suggestedActions.push("View Pricing Plans", "Get Starter Plan (₹1,999)");
      }
      if (lower.includes("demo") || lower.includes("call") || lower.includes("test")) {
        suggestedActions.push("Schedule Live Demo", "Request Callback");
      }
      if (lower.includes("email") || lower.includes("bulk") || lower.includes("gmail")) {
        suggestedActions.push("Explore Email Automation", "Send Bulk Test");
      }
      if (suggestedActions.length === 0) {
        suggestedActions.push("Book a Free Demo", "See Voice Calling Features", "Talk to Sales");
      }

      return {
        reply: result,
        detectedLead,
        suggestedActions: Array.from(new Set(suggestedActions)).slice(0, 3),
      };
    } catch (error: any) {
      console.error("[AIService] ChatBot Generation Error:", error.message || error);
      return {
        reply: "Namaste! Main SmartCaller AI Assistant hoon. Abhi network thoda slow hai, lekin main aapki saari queries aur calling/email automation setup me poori madad kar sakta hoon. Aap apna sawal ya contact number yahan share kar sakte hain!",
        suggestedActions: ["Schedule Live Demo", "View Pricing Plans"],
      };
    }
  }
}
