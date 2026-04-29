import { GoogleGenerativeAI } from "@google/generative-ai";
import { createClient } from '@deepgram/sdk';
import axios from 'axios';
import dotenv from 'dotenv';
dotenv.config();

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY || "");
const deepgram = process.env.DEEPGRAM_API_KEY ? createClient(process.env.DEEPGRAM_API_KEY) : null;

interface AgentResponse {
  text: string;
  audioUrl?: string;
  isEnd: boolean;
}

export class VoiceAIAgent {
  private script: string;
  private conversationHistory: any[] = [];
  private voiceId: string;
  private model: any;

  constructor(script: string, voiceId: string = '21m00Tcm4llvDq8ikWAM') {
    this.script = script;
    this.voiceId = voiceId;
    this.model = genAI.getGenerativeModel({
      model: "gemini-3-flash-preview",
      systemInstruction: `You are a professional AI phone agent. Here is your script: ${script}. 
      Follow it strictly. Collect the following information: Name, Requirement, Contact Email. 
      Keep responses brief and conversational as it is a phone call. 
      If you have all details, politely end the call.`
    });
  }

  async processSpeech(text: string): Promise<AgentResponse> {
    this.conversationHistory.push({ role: 'user', parts: [{ text }] });

    const chat = this.model.startChat({
      history: this.conversationHistory.slice(0, -1), // Everything except the new message
    });

    const result = await chat.sendMessage(text);
    const response = await result.response;
    const aiText = response.text() || "I'm sorry, could you repeat that?";

    this.conversationHistory.push({ role: 'model', parts: [{ text: aiText }] });

    // Detect if agent is closing the call
    const isEnd = aiText.toLowerCase().includes("goodbye") || aiText.toLowerCase().includes("have a great day");

    return {
      text: aiText,
      isEnd
    };
  }

  async generateSpeech(text: string): Promise<Buffer> {
    const response = await axios({
      method: 'post',
      url: `https://api.elevenlabs.io/v1/text-to-speech/${this.voiceId}`,
      data: {
        text: text,
        model_id: 'eleven_monolingual_v1',
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.5,
        },
      },
      headers: {
        'xi-api-key': process.env.ELEVENLABS_API_KEY,
        'Content-Type': 'application/json',
      },
      responseType: 'arraybuffer',
    });

    return Buffer.from(response.data);
  }
}
