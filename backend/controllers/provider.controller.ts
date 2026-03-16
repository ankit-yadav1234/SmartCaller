import { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";
import { logger } from "../utils/logger";

const prisma = new PrismaClient();

function maskProviderCredentials(provider: any) {
  if (!provider) return provider;
  const creds = { ...(provider.credentials as any || {}) };
  if (creds.authToken) {
    creds.authToken = `••••••••${String(creds.authToken).slice(-4)}`;
  }
  if (creds.token) {
    creds.token = `••••••••${String(creds.token).slice(-4)}`;
  }
  if (creds.apiKey) {
    creds.apiKey = `••••••••${String(creds.apiKey).slice(-4)}`;
  }
  return { ...provider, credentials: creds };
}

export const getProviders = async (req: Request, res: Response) => {
  try {
    const providers = await prisma.telephonyProvider.findMany({
      orderBy: { createdAt: "desc" },
    });
    res.json(providers.map(maskProviderCredentials));
  } catch (error) {
    logger.error("Failed to fetch telephony providers:", error);
    res.status(500).json({ error: "Failed to fetch providers" });
  }
};

export const getProviderById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const provider = await prisma.telephonyProvider.findUnique({
      where: { id },
    });
    if (!provider) {
      return res.status(404).json({ error: "Provider not found" });
    }
    res.json(maskProviderCredentials(provider));
  } catch (error) {
    logger.error("Failed to fetch provider details:", error);
    res.status(500).json({ error: "Failed to fetch provider details" });
  }
};

export const createProvider = async (req: Request, res: Response) => {
  try {
    const { name, type, credentials, isActive } = req.body;
    if (!name || !type || !credentials) {
      return res.status(400).json({ error: "Name, type, and credentials are required." });
    }

    const provider = await prisma.telephonyProvider.create({
      data: {
        name,
        type,
        credentials: credentials || {},
        isActive: isActive !== undefined ? isActive : true,
      },
    });

    logger.info(`Created telephony provider: ${provider.name} (${provider.type})`);
    res.status(201).json(maskProviderCredentials(provider));
  } catch (error) {
    logger.error("Failed to create provider:", error);
    res.status(500).json({ error: "Failed to create provider" });
  }
};

export const updateProvider = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { name, type, credentials, isActive } = req.body;

    const provider = await prisma.telephonyProvider.update({
      where: { id },
      data: {
        name,
        type,
        credentials,
        isActive,
      },
    });

    logger.info(`Updated telephony provider: ${provider.name}`);
    res.json(maskProviderCredentials(provider));
  } catch (error) {
    logger.error("Failed to update provider:", error);
    res.status(500).json({ error: "Failed to update provider" });
  }
};

export const deleteProvider = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // Check if any numbers are linked to this provider
    const linkedNumbers = await prisma.phoneNumber.findFirst({
      where: { providerId: id },
    });

    if (linkedNumbers) {
      return res.status(400).json({
        error: "Cannot delete provider with active phone numbers attached.",
      });
    }

    await prisma.telephonyProvider.delete({
      where: { id },
    });

    logger.info(`Deleted telephony provider: ${id}`);
    res.json({ message: "Provider deleted successfully" });
  } catch (error) {
    logger.error("Failed to delete provider:", error);
    res.status(500).json({ error: "Failed to delete provider" });
  }
};
