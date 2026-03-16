import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger';

const prisma = new PrismaClient();

export const getClients = async (req: Request, res: Response) => {
  try {
    const clients = await prisma.client.findMany({
      include: { calls: true },
      orderBy: { createdAt: 'desc' }
    });
    res.json(clients);
  } catch (error) {
    logger.error('Failed to fetch clients:', error);
    res.status(500).json({ error: 'Failed to fetch clients' });
  }
};

export const createClient = async (req: Request, res: Response) => {
  logger.info('Incoming client creation request:', req.body);
  try {
    const { name, phone, email, query } = req.body;
    const client = await prisma.client.create({
      data: { name, phone, email, query }
    });
    logger.info(`Client saved successfully: ${client.id}`);
    res.status(201).json(client);
  } catch (error: any) {
    logger.error('CRITICAL: Create Client Failed:', error);
    res.status(500).json({ error: 'Failed to create client', details: error.message });
  }
};

export const updateClient = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { name, phone, email, query } = req.body;
    const client = await prisma.client.update({
      where: { id },
      data: { name, phone, email, query }
    });
    res.json(client);
  } catch (error) {
    logger.error('Failed to update client:', error);
    res.status(500).json({ error: 'Failed to update client' });
  }
};

export const deleteClient = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await prisma.client.delete({
      where: { id }
    });
    res.status(204).send();
  } catch (error) {
    logger.error('Failed to delete client:', error);
    res.status(500).json({ error: 'Failed to delete client' });
  }
};
