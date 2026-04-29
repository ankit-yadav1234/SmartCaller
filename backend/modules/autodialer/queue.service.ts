import { PrismaClient } from '@prisma/client';
import { TelephonyProviderRegistry } from '../../providers/telephony/registry';

const prisma = new PrismaClient();

export interface CampaignJob {
  campaignId: string;
  contactId: string;
  phone: string;
  name?: string;
  agentId: string;
  providerType: string;
  customData?: any;
}

/**
 * Enterprise Auto-Dialer Queue & Rate Limit Manager
 * Supports parallel call execution, rate limiting per second, pause/resume/cancel semantics.
 */
export class AutoDialerQueueService {
  private static isProcessing: boolean = false;
  private static activeJobsCount: number = 0;
  private static pausedCampaigns: Set<string> = new Set();

  /**
   * Enqueues contacts for a newly triggered campaign.
   */
  static async enqueueCampaignContacts(campaignId: string): Promise<number> {
    const campaign = await prisma.campaign.findUnique({
      where: { id: campaignId },
      include: { contacts: true, agent: true },
    });

    if (!campaign) throw new Error('Campaign not found.');

    await prisma.campaign.update({
      where: { id: campaignId },
      data: { status: 'RUNNING' },
    });

    this.pausedCampaigns.delete(campaignId);
    this.startWorker();
    return campaign.contacts.length;
  }

  /**
   * Pauses a running campaign.
   */
  static async pauseCampaign(campaignId: string): Promise<boolean> {
    this.pausedCampaigns.add(campaignId);
    await prisma.campaign.update({
      where: { id: campaignId },
      data: { status: 'PAUSED' },
    });
    console.log(`[AutoDialer] Campaign ${campaignId} paused.`);
    return true;
  }

  /**
   * Resumes a paused campaign.
   */
  static async resumeCampaign(campaignId: string): Promise<boolean> {
    this.pausedCampaigns.delete(campaignId);
    await prisma.campaign.update({
      where: { id: campaignId },
      data: { status: 'RUNNING' },
    });
    this.startWorker();
    console.log(`[AutoDialer] Campaign ${campaignId} resumed.`);
    return true;
  }

  /**
   * Cancels a campaign.
   */
  static async cancelCampaign(campaignId: string): Promise<boolean> {
    this.pausedCampaigns.add(campaignId);
    await prisma.campaign.update({
      where: { id: campaignId },
      data: { status: 'CANCELLED' },
    });
    console.log(`[AutoDialer] Campaign ${campaignId} cancelled.`);
    return true;
  }

  /**
   * Main async worker loop that processes pending contacts according to rate limit settings.
   */
  private static async startWorker(): Promise<void> {
    if (this.isProcessing) return;
    this.isProcessing = true;

    console.log('[AutoDialer Worker] Worker loop started...');

    try {
      while (true) {
        // Fetch next PENDING contact across active campaigns
        const activeCampaigns = await prisma.campaign.findMany({
          where: { status: 'RUNNING' },
        });

        if (activeCampaigns.length === 0) {
          console.log('[AutoDialer Worker] No running campaigns. Idle.');
          break;
        }

        for (const campaign of activeCampaigns) {
          if (this.pausedCampaigns.has(campaign.id)) continue;

          // Fetch next batch of PENDING contacts up to rate limit
          const pendingContacts = await prisma.campaignContact.findMany({
            where: { campaignId: campaign.id, status: 'PENDING' },
            take: campaign.rateLimit || 5,
          });

          if (pendingContacts.length === 0) {
            // Check if all contacts are completed
            const remainingCount = await prisma.campaignContact.count({
              where: { campaignId: campaign.id, status: 'PENDING' },
            });
            if (remainingCount === 0) {
              await prisma.campaign.update({
                where: { id: campaign.id },
                data: { status: 'COMPLETED' },
              });
              console.log(`[AutoDialer] Campaign ${campaign.name} marked COMPLETED.`);
            }
            continue;
          }

          // Dispatch parallel calls
          const callPromises = pendingContacts.map(async (contact) => {
            return this.dispatchCall(campaign, contact);
          });

          await Promise.all(callPromises);
        }

        // Throttle worker loop per second
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
    } catch (error) {
      console.error('[AutoDialer Worker] Error in worker loop:', error);
    } finally {
      this.isProcessing = false;
    }
  }

  /**
   * Dispatches an individual phone call via the Dynamic Telephony Provider Registry.
   */
  private static async dispatchCall(campaign: any, contact: any): Promise<void> {
    try {
      // Mark contact as DIALING
      await prisma.campaignContact.update({
        where: { id: contact.id },
        data: { status: 'DIALING' },
      });

      const providerType = campaign.providerId || 'twilio';
      const provider = TelephonyProviderRegistry.getProvider(providerType);

      const serverUrl = process.env.PUBLIC_WEBHOOK_URL || 'http://localhost:5000';
      const response = await provider.initiateCall({
        to: contact.phone,
        from: process.env.TWILIO_PHONE_NUMBER || '+12025550143',
        agentId: campaign.agentId,
        customVariables: (contact.customData as any) || {},
        webhookUrl: `${serverUrl}/calls/outbound-twiml?agentId=${campaign.agentId}`,
      });

      if (response.success) {
        await prisma.campaignContact.update({
          where: { id: contact.id },
          data: {
            status: 'COMPLETED',
            callSid: response.callSid,
          },
        });
        await prisma.campaign.update({
          where: { id: campaign.id },
          data: { completedCalls: { increment: 1 } },
        });
        console.log(`[AutoDialer] Call dispatched to ${contact.phone} (Sid: ${response.callSid})`);
      } else {
        await prisma.campaignContact.update({
          where: { id: contact.id },
          data: { status: 'FAILED' },
        });
        await prisma.campaign.update({
          where: { id: campaign.id },
          data: { failedCalls: { increment: 1 } },
        });
      }
    } catch (err: any) {
      console.error(`[AutoDialer] Failed call to ${contact.phone}:`, err.message);
      await prisma.campaignContact.update({
        where: { id: contact.id },
        data: { status: 'FAILED' },
      });
      await prisma.campaign.update({
        where: { id: campaign.id },
        data: { failedCalls: { increment: 1 } },
      });
    }
  }
}
