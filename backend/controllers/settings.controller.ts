import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger';

const prisma = new PrismaClient();

export const getTelephonySettings = async (req: Request, res: Response) => {
  try {
    let settings = await prisma.telephonySettings.findFirst();
    if (!settings) {
      settings = await prisma.telephonySettings.create({
        data: {
          forwardingActive: false,
          forwardingMode: 'ALWAYS'
        }
      });
    }
    res.json(settings);
  } catch (error) {
    logger.error('Failed to fetch settings:', error);
    res.status(500).json({ error: 'Failed to fetch settings' });
  }
};

export const updateTelephonySettings = async (req: Request, res: Response) => {
  try {
    const { forwardingActive, forwardingNumber, forwardingMode } = req.body;
    const existing = await prisma.telephonySettings.findFirst();
    
    let settings;
    if (existing) {
      settings = await prisma.telephonySettings.update({
        where: { id: existing.id },
        data: { forwardingActive, forwardingNumber, forwardingMode }
      });
    } else {
      settings = await prisma.telephonySettings.create({
        data: { forwardingActive, forwardingNumber, forwardingMode }
      });
    }
    res.json(settings);
  } catch (error) {
    logger.error('Failed to update settings:', error);
    res.status(500).json({ error: 'Failed to update settings' });
  }
};
