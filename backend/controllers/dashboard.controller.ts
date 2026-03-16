import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger';

const prisma = new PrismaClient();

export const getDashboardStats = async (req: Request, res: Response) => {
  try {
    const totalCalls = await prisma.call.count();
    const totalClients = await prisma.client.count();

    // Recent calls with client info
    const recentCalls = await prisma.call.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: { client: true }
    });

    // Recent clients
    const recentClients = await prisma.client.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' }
    });
    
    // Agent Performance Rankings
    const agentStats = await prisma.call.groupBy({
      by: ['agentId'],
      _avg: {
        responseScore: true
      },
      _count: {
        id: true
      }
    });
console.log(agentStats);
    const agentsWithInfo = await Promise.all(agentStats.map(async (stat) => {
       const agent = await prisma.agent.findUnique({ where: { id: stat.agentId } });
       return {
         id: stat.agentId,
         name: agent?.name || 'Unknown Agent',
         avgScore: Math.round(stat._avg.responseScore || 0),
         totalCalls: stat._count.id
       };
    }));

    res.json({
      summary: {
        totalCalls,
        totalClients,
        activeAgents: agentStats.length || 0,
        totalTalkTime: `${Math.floor(totalCalls * 2.5)} mins`
      },
      recentCalls,
      recentClients,
      leaderboard: agentsWithInfo.sort((a, b) => b.avgScore - a.avgScore)
    });
  } catch (error) {
    logger.error('Dashboard Stats Error:', error);
    res.status(500).json({ error: 'Failed to fetch dashboard stats' });
  }
};
