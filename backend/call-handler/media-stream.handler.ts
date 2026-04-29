import { Server } from 'socket.io';
import { WebSocket } from 'ws';
import { VoiceAIAgent } from '../ai-agent/orchestrator';
import { VoiceService } from '../services/voice.service';
import { AIService } from '../services/ai.service';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const handleMediaStream = (ws: WebSocket, io: Server) => {
  let streamSid: string;
  let callSid: string;
  let agent: VoiceAIAgent;
  let transcriber: any;
  let fullTranscript: string = "";

  ws.on('message', async (message: string) => {
    const data = JSON.parse(message);

    if (data.event === 'start') {
      streamSid = data.start.streamSid;
      callSid = data.start.callSid;
      console.log(`Media Stream Started: ${streamSid} for Call: ${callSid}`);
      
      // Initialize AI Agent with a script
      agent = new VoiceAIAgent("Hello! Thank you for calling SmartCaller. How can I help you?");

      // Setup Deepgram Transcriber
      transcriber = VoiceService.getTranscriber(async (text) => {
        if (!text) return;
        
        console.log(`User: ${text}`);
        fullTranscript += `User: ${text}\n`;
        
        // 1. Get AI Response
        const response = await agent.processSpeech(text);
        console.log(`AI: ${response.text}`);
        fullTranscript += `AI: ${response.text}\n`;

        // 2. Generate Voice (TTS)
        const audioBase64 = await VoiceService.textToSpeech(response.text);

        // 3. Send back to Twilio
        if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({
                event: 'media',
                streamSid: streamSid,
                media: { payload: audioBase64 }
            }));
        }

        // Update Dashboard in real-time
        io.emit('transcript_update', { callSid, text, aiResponse: response.text });
      });

      transcriber.on('open', () => console.log('Deepgram connection opened'));
    } 
    else if (data.event === 'media') {
      if (transcriber && transcriber.getReadyState() === 1) {
        const audioBuffer = Buffer.from(data.media.payload, 'base64');
        transcriber.send(audioBuffer);
      }
    } 
    else if (data.event === 'stop') {
      console.log(`Media Stream Stopped: ${streamSid}`);
      if (transcriber) transcriber.finish();

      // 1. Generate AI Summary & Sentiment
      if (fullTranscript.length > 20) {
        console.log("Generating AI Analysis for call...");
        const analysis = await AIService.generateCallSummary(fullTranscript);
        const performance = await AIService.analyzeAgentPerformance(fullTranscript);
        
        try {
          const call = await prisma.call.findFirst({
             where: { OR: [{ callSid }, { roomId: callSid }] }, 
             orderBy: { createdAt: 'desc' }
          });

          if (call) {
             await prisma.call.update({
               where: { id: call.id },
               data: {
                 transcript: fullTranscript,
                 summary: analysis.summary,
                 sentiment: analysis.sentiment,
                 keywords: analysis.keywords,
                 agentWeaknesses: performance.agentWeaknesses,
                 coachAdvice: performance.coachAdvice,
                 responseScore: performance.responseScore,
                 status: 'COMPLETED'
               }
             });
             console.log(`Call record ${call.id} fully analyzed.`);
             io.emit('call_analysis_complete', { callId: call.id, analysis, performance });
          }
        } catch (dbError) {
          console.error("Failed to update call with AI analysis:", dbError);
        }
      }

      io.emit('call_ended', { callSid, status: 'COMPLETED' });
    }
  });

  ws.on('close', () => {
     console.log('Twilio Media Stream WebSocket closed');
  });
};
