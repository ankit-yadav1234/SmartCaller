import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AutoDialerQueueService } from '../autodialer/queue.service';

const prisma = new PrismaClient();

export const getCampaigns = async (req: Request, res: Response) => {
  try {
    const campaigns = await prisma.campaign.findMany({
      include: {
        agent: true,
        contacts: true,
        _count: { select: { contacts: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(campaigns);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const getCampaignStats = async (req: Request, res: Response) => {
  try {
    const totalCampaigns = await prisma.campaign.count();
    const runningCampaigns = await prisma.campaign.count({ where: { status: 'RUNNING' } });
    const completedCampaigns = await prisma.campaign.count({ where: { status: 'COMPLETED' } });
    
    const allContacts = await prisma.campaignContact.findMany();
    const totalCallsPlaced = allContacts.length;
    const connectedCalls = allContacts.filter(c => c.status === 'COMPLETED').length;
    const failedCalls = allContacts.filter(c => c.status === 'FAILED').length;
    const noAnswerCalls = allContacts.filter(c => c.status === 'PENDING' || c.status === 'DIALING').length;

    const connectRate = totalCallsPlaced > 0 ? ((connectedCalls / totalCallsPlaced) * 100).toFixed(1) : '0.0';
    const successRate = totalCallsPlaced > 0 ? ((connectedCalls / (connectedCalls + failedCalls || 1)) * 100).toFixed(1) : '0.0';

    res.json({
      totalCampaigns,
      runningCampaigns,
      completedCampaigns,
      totalCallsPlaced,
      connectedCalls,
      failedCalls,
      noAnswerCalls,
      connectRate: `${connectRate}%`,
      successRate: `${successRate}%`,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const getCampaignById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const campaign = await prisma.campaign.findUnique({
      where: { id },
      include: {
        agent: true,
        contacts: true,
      },
    });
    if (!campaign) return res.status(404).json({ error: 'Campaign not found' });
    res.json(campaign);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const createCampaign = async (req: Request, res: Response) => {
  try {
    const { name, agentId, providerId, concurrency, rateLimit, delay, contacts } = req.body;

    if (!name || !agentId) {
      return res.status(400).json({ error: 'Name and agentId are required.' });
    }

    const campaign = await prisma.campaign.create({
      data: {
        name,
        agentId,
        providerId: providerId || 'twilio',
        rateLimit: Number(concurrency || rateLimit) || 1,
        delay: Number(delay) || 2,
        totalContacts: Array.isArray(contacts) ? contacts.length : 0,
        status: 'DRAFT',
        contacts: {
          create: (contacts || []).map((c: any) => ({
            phone: c.phone || c.phone_number,
            name: c.name || c.phone,
            customData: c.customVariables || c.customData || {},
            status: 'PENDING',
          })),
        },
      },
      include: { contacts: true },
    });

    res.status(201).json(campaign);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const triggerCampaignAction = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { action } = req.body; // "START", "PAUSE", "RESUME", "CANCEL"

    if (action === 'START' || action === 'RESUME') {
      await AutoDialerQueueService.enqueueCampaignContacts(id);
      return res.json({ message: `Campaign ${id} started/resumed successfully.` });
    } else if (action === 'PAUSE') {
      await AutoDialerQueueService.pauseCampaign(id);
      return res.json({ message: `Campaign ${id} paused.` });
    } else if (action === 'CANCEL') {
      await AutoDialerQueueService.cancelCampaign(id);
      return res.json({ message: `Campaign ${id} cancelled.` });
    }

    res.status(400).json({ error: 'Invalid action parameter' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
