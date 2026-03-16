import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger';

const prisma = new PrismaClient();

export const getAgents = async (req: Request, res: Response) => {
  try {
    const agents = await prisma.agent.findMany({
      orderBy: { createdAt: 'desc' }
    });
    res.json(agents);
  } catch (error) {
    logger.error('Failed to fetch agents:', error);
    res.status(500).json({ error: 'Failed to fetch agents' });
  }
};

export const getAgentById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const agent = await prisma.agent.findUnique({
      where: { id },
      include: { phoneNumbers: true, calls: { take: 10, orderBy: { createdAt: 'desc' } } }
    });
    if (!agent) {
      return res.status(404).json({ error: 'Agent not found' });
    }
    res.json(agent);
  } catch (error) {
    logger.error('Failed to fetch agent:', error);
    res.status(500).json({ error: 'Failed to fetch agent' });
  }
};

export const createAgent = async (req: Request, res: Response) => {
  try {
    const { name, voiceProvider, language, script, prompt, greeting, channels, tools, metadata } = req.body;
    
    // Ensure both script and prompt are synced so any caller gets the instructions
    const resolvedPrompt = prompt || script || 'You are a helpful AI voice assistant.';
    const resolvedScript = script || prompt || resolvedPrompt;

    const agent = await prisma.agent.create({
      data: {
        name: name || 'New AI Agent',
        voiceProvider: voiceProvider || 'ElevenLabs - Marcus',
        language: language || 'en-US',
        script: resolvedScript,
        prompt: resolvedPrompt,
        greeting: greeting || null,
        channels: channels || null,
        tools: tools || null,
        metadata: metadata || null,
        status: 'ACTIVE'
      }
    });
    logger.info(`Agent created successfully: ${agent.id} (${agent.name})`);
    res.status(201).json(agent);
  } catch (error) {
    logger.error('Failed to create agent:', error);
    res.status(500).json({ error: 'Failed to create agent' });
  }
};

export const updateAgent = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { name, voiceProvider, language, script, prompt, greeting, channels, tools, metadata, status } = req.body;
    
    const resolvedPrompt = prompt !== undefined ? prompt : script;
    const resolvedScript = script !== undefined ? script : prompt;

    const updateData: any = {};
    if (name !== undefined) updateData.name = name;
    if (voiceProvider !== undefined) updateData.voiceProvider = voiceProvider;
    if (language !== undefined) updateData.language = language;
    if (resolvedScript !== undefined) updateData.script = resolvedScript;
    if (resolvedPrompt !== undefined) updateData.prompt = resolvedPrompt;
    if (greeting !== undefined) updateData.greeting = greeting;
    if (channels !== undefined) updateData.channels = channels;
    if (tools !== undefined) updateData.tools = tools;
    if (metadata !== undefined) updateData.metadata = metadata;
    if (status !== undefined) updateData.status = status;

    const agent = await prisma.agent.update({
      where: { id },
      data: updateData
    });
    res.json(agent);
  } catch (error) {
    logger.error('Failed to update agent:', error);
    res.status(500).json({ error: 'Failed to update agent' });
  }
};

export const deleteAgent = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await prisma.agent.delete({
      where: { id }
    });
    res.status(204).send();
  } catch (error) {
    logger.error('Failed to delete agent:', error);
    res.status(500).json({ error: 'Failed to delete agent' });
  }
};
