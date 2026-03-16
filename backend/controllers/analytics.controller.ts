import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger';

const prisma = new PrismaClient();

export const getOverview = async (req: Request, res: Response) => {
  try {
    const totalCalls = await prisma.call.count();
    const totalClients = await prisma.client.count();
    const activeAgents = await prisma.agent.count({ where: { status: 'ACTIVE' } });
    
    // Calculate average duration
    const calls = await prisma.call.findMany({ select: { duration: true } });
    const avgDuration = calls.length > 0 
      ? calls.reduce((acc, c) => acc + c.duration, 0) / calls.length 
      : 0;

    res.json({
      totalCalls,
      totalClients,
      activeAgents,
      avgDuration: Math.round(avgDuration)
    });
  } catch (error) {
    logger.error('Failed to fetch analytics overview:', error);
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
};

export const getDailyStats = async (req: Request, res: Response) => {
  try {
    const stats = await prisma.analytics.findMany({
      orderBy: { date: 'asc' },
      take: 7
    });
    res.json(stats);
  } catch (error) {
    logger.error('Failed to fetch daily stats:', error);
    res.status(500).json({ error: 'Failed to fetch daily stats' });
  }
};
