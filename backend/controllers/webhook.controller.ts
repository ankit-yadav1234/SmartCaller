import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AIService } from '../services/ai.service';
import { VideoSDKService } from '../services/videosdk.service';
import { logger } from '../utils/logger';

const prisma = new PrismaClient();

export const handleVideoSDKWebhook = async (req: Request, res: Response) => {
  try {
    const { webhookType, data } = req.body;
    const io = req.app.get('io');
    
    logger.info(`VideoSDK Webhook Received: ${webhookType}`, data);

    const updateStatus = async (roomId: string, newStatus: string) => {
        const call = await prisma.call.findFirst({ where: { roomId } });
        if (call) {
            const updated = await prisma.call.update({
                where: { id: call.id },
                data: { status: newStatus },
                include: { client: true, agent: true }
            });
            if (io) io.emit('call-updated', updated);
            logger.info(`Updated Call ${call.id} status to ${newStatus}`);
            return updated;
        }
    };

    if (webhookType === 'call-started') {
        await updateStatus(data.roomId, 'INITIATED');
    } else if (webhookType === 'call-ringing') {
        await updateStatus(data.roomId, 'RINGING');
    } else if (webhookType === 'call-answered') {
        await updateStatus(data.roomId, 'CONNECTED');
        await VideoSDKService.startRecording(data.roomId);
    } else if (webhookType === 'call-rejected') {
        await updateStatus(data.roomId, 'REJECTED');
    } else if (webhookType === 'call-missed') {
        await updateStatus(data.roomId, 'MISSED');
    } else if (webhookType === 'call-hangup') {
        await updateStatus(data.roomId, 'ENDED');
    }

    if (webhookType === 'recording-stopped') {
        const roomId = data.roomId;
        const recordingUrl = data.recordingUrl || data.fileUrl || data.file?.fileUrl || data.file?.url;
        
        // Find the call with this roomId and update recordingUrl
        const call = await prisma.call.findFirst({
            where: { roomId }
        });

        if (call) {
            const updatedCall = await prisma.call.update({
                where: { id: call.id },
                data: { 
                    recordingUrl,
                    status: 'COMPLETED'
                },
                include: { client: true, agent: true }
            });

            if (io) {
                io.emit('call-updated', updatedCall);
            }

            logger.info(`Updated Call ${call.id} with Recording URL: ${recordingUrl}`);
        }
    }

    if (webhookType === 'session-ended') {
        const { roomId, sessionId, duration } = data;
        const call = await prisma.call.findFirst({
            where: { roomId }
        });

        if (call) {
            logger.info(`Session ended for room ${roomId}. Running AI Analysis...`);
            
            // ── AI ANALYSIS ──────────────────────────────────────────────────
            // If we have a transcript, analyze it automatically on session end
            let analysisUpdates = {};
            if (call.transcript && call.transcript.length > 20) {
                try {
                    const analysis = await AIService.generateCallSummary(call.transcript);
                    const performance = await AIService.analyzeAgentPerformance(call.transcript);
                    
                    analysisUpdates = {
                        summary: analysis.summary,
                        sentiment: analysis.sentiment,
                        keywords: analysis.keywords,
                        agentWeaknesses: performance.agentWeaknesses,
                        coachAdvice: performance.coachAdvice,
                        responseScore: performance.responseScore
                    };
                    logger.info(`AI Analysis complete for room ${roomId}`);
                } catch (aiError) {
                    logger.error(`AI Analysis failed for room ${roomId}:`, aiError);
                }
            }
            // ─────────────────────────────────────────────────────────────────

            const updatedCall = await prisma.call.update({
                where: { id: call.id },
                data: { 
                    duration: Math.floor(duration / 1000), // convert ms to seconds
                    status: 'ENDED',
                    ...analysisUpdates
                },
                include: { client: true, agent: true }
            });

            if (io) {
                io.emit('call-updated', updatedCall);
            }

            logger.info(`Call ${call.id} updated with end session data.`);
        }
    }

    res.status(200).send('Webhook processed');
  } catch (error) {
    logger.error('Webhook processing error:', error);
    res.status(500).json({ error: 'Failed to process webhook' });
  }
};
