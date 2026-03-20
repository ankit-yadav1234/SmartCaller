import fs from 'fs';
import * as xlsx from 'xlsx';
import twilio from 'twilio';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// In-memory queue 
export interface QueueItem {
  id: string; // Unique ID
  name: string;
  phone_number: string;
  attempts: number;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED' | 'BUSY';
  agentId?: string; // Optional: To associate with a specific agent setup
}

function formatPhoneNumber(phone: string, defaultCountryCode: string = '+91'): string {
  if (!phone) return '';
  // Remove everything except numbers and '+' sign
  let cleaned = String(phone).replace(/[^\d+]/g, '');
  
  // If it already starts with '+', it's correctly formatted
  if (cleaned.startsWith('+')) return cleaned;
  
  // Remove leading '0' (common in local numbering)
  if (cleaned.startsWith('0')) cleaned = cleaned.substring(1);
  
  // If user entered 91 followed by 10 digits without '+'
  if (cleaned.length === 12 && cleaned.startsWith('91')) return '+' + cleaned;
  
  // If it's a standard 10-digit number, prepend default country code (+91)
  if (cleaned.length === 10) return defaultCountryCode + cleaned;
  
  // Fallback for other international formats without '+'
  if (cleaned.length > 10) return '+' + cleaned;
  
  return cleaned;
}

export class AutoDialerService {
  private static queue: QueueItem[] = [];
  private static isDialing: boolean = false;
  private static CONCURRENCY_LIMIT = 1; // Can be upgraded to 3 later
  private static DELAY_MS = 2000; // 2 seconds wait for instant queue processing

  /**
   * Parse File Buffer (Excel/CSV) and load to queue
   */
  static async loadQueueFromFile(buffer: Buffer, agentId?: string): Promise<number> {
    return new Promise((resolve, reject) => {
      try {
        const workbook = xlsx.read(buffer, { type: 'buffer' });
        const firstSheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[firstSheetName];
        const results: any[] = xlsx.utils.sheet_to_json(sheet);

        let count = 0;
        console.log(`[AutoDialer] Uploaded file contains ${results.length} rows.`);
        if (results.length > 0) {
           console.log(`[AutoDialer] First row keys: `, Object.keys(results[0]));
        }

        results.forEach((row: any) => {
          // Normalize keys: lowercase and remove all spaces/underscores
          const normalizedRow: any = {};
          for (const key in row) {
            const cleanKey = key.toLowerCase().replace(/[\s_]+/g, '');
            normalizedRow[cleanKey] = row[key];
          }

          const phone = normalizedRow.phonenumber || normalizedRow.phone || normalizedRow.contactnumber || normalizedRow.number;
          const name = normalizedRow.name || normalizedRow.fullname;
          
          if (phone && String(phone).trim() !== '') {
            const formattedPhone = formatPhoneNumber(phone);
            this.queue.push({
              id: Math.random().toString(36).substring(7),
              name: name || 'Unknown',
              phone_number: formattedPhone,
              attempts: 0,
              status: 'PENDING',
              agentId
            });
            count++;
          }
        });

        console.log(`[AutoDialer] Successfully loaded ${count} valid phone numbers into queue.`);
        resolve(count);
        // Start dialing if not already
        this.startDialer();
      } catch (err: any) {
        console.error("[AutoDialer] File parsing error:", err);
        reject(err);
      }
    });
  }

  /**
   * Recursive loop to dial numbers from the queue
   */
  static async startDialer() {
    if (this.isDialing || this.queue.length === 0) return;
    this.isDialing = true;
    console.log('[AutoDialer] Dialer Engine Started.');

    while (this.queue.filter(q => q.status === 'PENDING').length > 0) {
      // For sequential calling, pick one
      const pendingItems = this.queue.filter(q => q.status === 'PENDING');
      
      // Process batch of CONCURRENCY_LIMIT
      const batch = pendingItems.slice(0, this.CONCURRENCY_LIMIT);
      
      // Mark as IN_PROGRESS
      batch.forEach(item => { item.status = 'IN_PROGRESS'; item.attempts += 1; });

      // Initiate calls in parallel up to CONCURRENCY_LIMIT
      const callPromises = batch.map(async (item) => {
        try {
          console.log(`[AutoDialer] Initiating call to ${item.phone_number} (Attempt ${item.attempts})`);
          
          await this.initiateCall(item);
          // The status will be updated asynchronously via Webhook
          
        } catch (error: any) {
          console.error(`[AutoDialer] Call initiation failed for ${item.phone_number}:`, error.message);
          this.handleFailedCall(item.id, 'failed');
        }
      });

      await Promise.allSettled(callPromises);

      // Wait 60 seconds before next batch
      console.log(`[AutoDialer] Batch complete. Waiting ${this.DELAY_MS / 1000}s...`);
      await new Promise(resolve => setTimeout(resolve, this.DELAY_MS));
    }

    this.isDialing = false;
    console.log('[AutoDialer] Queue Empty. Dialer Engine Stopped.');
  }

  /**
   * Trigger Twilio Call
   */
  private static async initiateCall(item: QueueItem) {
    const serverUrl = process.env.SERVER_URL || process.env.NGROK_URL;
    const fromPhone = process.env.VIDEOSDK_CALLER_ID;
    const gatewayId = process.env.VIDEOSDK_GATEWAY_ID;

    if (!fromPhone || !gatewayId) {
        throw new Error('VideoSDK Caller ID or Gateway ID is missing.');
    }

    const { VideoSDKService } = require('./videosdk.service');

    // 1. Create a VideoSDK Meeting/Room
    const roomId = await VideoSDKService.createRoom();

    // 2. Initiate Outbound Call (Telephony)
    const callStatus = await VideoSDKService.makeOutboundCall(
      item.phone_number,
      fromPhone, 
      roomId,
      gatewayId
    );

    console.log(`[AutoDialer] VideoSDK Call initiated: RoomID ${roomId} for Queue ID: ${item.id}`);
    
    // Create initial DB record
    // Client must exist in DB to link to Call based on schema
    let clientRecord = await prisma.client.findFirst({ where: { phone: item.phone_number } });
    if (!clientRecord) {
        clientRecord = await prisma.client.create({
            data: {
                name: item.name,
                phone: item.phone_number,
                email: 'system@auto-dialer.com',
                source: 'OUTBOUND_DIALER'
            }
        });
    }

    // Default agent if no agentId specific
    let agentIdToUse = item.agentId;
    if (!agentIdToUse) {
       const fallbackAgent = await prisma.agent.findFirst();
       if (fallbackAgent) agentIdToUse = fallbackAgent.id;
       else {
           // Create a default agent
           const newAgent = await prisma.agent.create({
               data: { name: 'Default Outbound Agent', voiceProvider: 'elevenlabs', script: 'Hello, how can I help you today?' }
           });
           agentIdToUse = newAgent.id;
       }
    }

    await prisma.call.create({
        data: {
            roomId: roomId as string, // Changed from callSid: call.sid
            clientId: clientRecord.id,
            agentId: agentIdToUse,
            status: 'INITIATED',
            duration: 0
        }
    });

    // Instantly dispatch the worker job so the agent joins within 2 seconds
    VideoSDKService.dispatchAgentJob(roomId, "MyTelephonyAgent").catch((err: any) => {
        console.warn(`[AutoDialer] Immediate agent dispatch warning for ${roomId}:`, err?.message || err);
    });
  }

  /**
   * Handle webhook status updates
   */
  static async handleWebhookStatus(callSid: string, callStatus: string, toPhone: string) {
    console.log(`[AutoDialer] Webhook received: ${callStatus} for SID: ${callSid}`);
    
    // Update DB Call record
    const existingCall = await prisma.call.findUnique({ where: { callSid } });
    if (existingCall) {
        await prisma.call.update({
            where: { callSid },
            data: { status: callStatus.toUpperCase() }
        });
    }

    // Find in queue by matching phone
    const item = this.queue.find(q => q.phone_number === toPhone);
    if (!item) return;

    if (callStatus === 'completed' || callStatus === 'answered') {
        item.status = 'COMPLETED';
    } 
    else if (callStatus === 'busy' || callStatus === 'failed' || callStatus === 'no-answer') {
        this.handleFailedCall(item.id, callStatus);
    }
  }

  private static handleFailedCall(queueId: string, twilioStatus: string) {
      const item = this.queue.find(q => q.id === queueId);
      if (!item) return;

      console.log(`[AutoDialer] Call to ${item.phone_number} resulted in ${twilioStatus}.`);

      if (item.attempts < 3) {
          // Put back to pending for retry
          item.status = 'PENDING';
          console.log(`[AutoDialer] Queueing ${item.phone_number} for retry (will be attempt ${item.attempts + 1}).`);
      } else {
          item.status = 'FAILED';
          console.log(`[AutoDialer] Max retries reached for ${item.phone_number}. Marking as FAILED.`);
      }
      
      this.startDialer(); // Ensure dialer is spinning
  }
  
  static getQueueStatus() {
      return this.queue;
  }
}
