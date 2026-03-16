import { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";
import { logger } from "../utils/logger";

const prisma = new PrismaClient();

export const getCampaigns = async (req: Request, res: Response) => {
  try {
    const campaigns = await prisma.campaign.findMany({
      include: {
        agent: true,
        contacts: true,
      },
      orderBy: { createdAt: "desc" },
    });
    res.json(campaigns);
  } catch (error) {
    logger.error("Failed to fetch campaigns:", error);
    res.status(500).json({ error: "Failed to fetch campaigns" });
  }
};

export const getCampaignById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const campaign = await prisma.campaign.findUnique({
      where: { id },
      include: { agent: true, contacts: true },
    });
    if (!campaign) {
      return res.status(404).json({ error: "Campaign not found" });
    }
    res.json(campaign);
  } catch (error) {
    logger.error("Failed to fetch campaign details:", error);
    res.status(500).json({ error: "Failed to fetch campaign details" });
  }
};

export const createCampaign = async (req: Request, res: Response) => {
  try {
    const { name, agentId, providerId, delay, concurrency, contacts } = req.body;
    if (!name || !agentId) {
      return res.status(400).json({ error: "Campaign name and agentId are required." });
    }

    const campaign = await prisma.campaign.create({
      data: {
        name,
        agentId,
        providerId: providerId || null,
        delay: delay !== undefined ? Number(delay) : 2,
        rateLimit: concurrency !== undefined ? Number(concurrency) : 5,
        totalContacts: Array.isArray(contacts) ? contacts.length : 0,
        status: "DRAFT",
        contacts: {
          create: Array.isArray(contacts)
            ? contacts.map((c: any) => ({
                phone: c.phone,
                name: c.name || null,
                customData: c.customData || null,
                status: "PENDING",
              }))
            : [],
        },
      },
      include: { agent: true, contacts: true },
    });

    logger.info(`Created Campaign: ${campaign.name} (${campaign.totalContacts} contacts)`);
    res.status(201).json(campaign);
  } catch (error) {
    logger.error("Failed to create campaign:", error);
    res.status(500).json({ error: "Failed to create campaign" });
  }
};

export const handleCampaignAction = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { action } = req.body; // START, PAUSE, STOP

    let newStatus = "RUNNING";
    if (action === "PAUSE") newStatus = "PAUSED";
    if (action === "STOP" || action === "COMPLETE") newStatus = "COMPLETED";

    const updated = await prisma.campaign.update({
      where: { id },
      data: { status: newStatus },
      include: { agent: true, contacts: true },
    });

    logger.info(`Updated Campaign ${id} status to ${newStatus}`);
    res.json(updated);
  } catch (error) {
    logger.error("Failed to execute campaign action:", error);
    res.status(500).json({ error: "Failed to execute action" });
  }
};

export const getCampaignStats = async (req: Request, res: Response) => {
  try {
    const totalCampaigns = await prisma.campaign.count();
    const runningCampaigns = await prisma.campaign.count({ where: { status: "RUNNING" } });
    const completedCampaigns = await prisma.campaign.count({ where: { status: "COMPLETED" } });

    const totalContacts = await prisma.campaignContact.count();
    const completedCalls = await prisma.campaignContact.count({ where: { status: "COMPLETED" } });
    const failedCalls = await prisma.campaignContact.count({ where: { status: "FAILED" } });

    const connectRate = totalContacts > 0 ? ((completedCalls / totalContacts) * 100).toFixed(1) + "%" : "0.0%";

    res.json({
      totalCampaigns,
      runningCampaigns,
      completedCampaigns,
      totalCallsPlaced: completedCalls + failedCalls,
      connectedCalls: completedCalls,
      connectRate,
      failedCalls,
    });
  } catch (error) {
    logger.error("Failed to fetch campaign stats:", error);
    res.status(500).json({ error: "Failed to fetch campaign stats" });
  }
};
