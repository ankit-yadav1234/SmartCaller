import { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";
import { AIService } from "../services/ai.service";

const prisma = new PrismaClient();

export class ChatbotController {
  /**
   * Handle incoming user message to Chatbot
   */
  static async handleMessage(req: Request, res: Response) {
    try {
      const { message, conversationHistory = [], agentId, visitorInfo } = req.body;

      if (!message || typeof message !== "string" || !message.trim()) {
        return res.status(400).json({ success: false, error: "Message string is required" });
      }

      let agentName = "SmartCaller AI Assistant";
      let agentPrompt =
        "You are the official SmartCaller omni-channel AI assistant. Answer inquiries regarding AI phone calling, Gmail auto-reply & bulk outreach, integrations, and pricing in clear English or Hinglish.";

      // If an agentId was specified, fetch that agent's persona from the DB
      if (agentId) {
        try {
          const agent = await prisma.agent.findUnique({
            where: { id: agentId },
            select: { id: true, name: true, prompt: true, script: true, greeting: true },
          });
          if (agent) {
            agentName = agent.name;
            agentPrompt = agent.prompt || agent.script || agentPrompt;
          }
        } catch (dbErr) {
          console.warn("[ChatbotController] Could not fetch agent persona, using default:", dbErr);
        }
      }

      // Generate AI response
      const result = await AIService.chatWithBot({
        message: message.trim(),
        conversationHistory,
        agentName,
        agentPrompt,
        visitorInfo,
      });

      return res.json({
        success: true,
        reply: result.reply,
        detectedLead: result.detectedLead,
        suggestedActions: result.suggestedActions,
        agentName,
      });
    } catch (error: any) {
      console.error("[ChatbotController] Error handling message:", error);
      return res.status(500).json({
        success: false,
        error: error.message || "Failed to process chat message",
      });
    }
  }

  /**
   * Retrieve list of agents available to act as chatbot personas
   */
  static async getAvailablePersonas(req: Request, res: Response) {
    try {
      const agents = await prisma.agent.findMany({
        where: { status: "ACTIVE" },
        select: {
          id: true,
          name: true,
          language: true,
          greeting: true,
          prompt: true,
        },
        orderBy: { createdAt: "desc" },
      });

      return res.json({
        success: true,
        agents: [
          {
            id: "default",
            name: "SmartCaller Assistant (Default)",
            language: "en-IN / hi-IN",
            greeting: "Namaste! Main SmartCaller AI Assistant hoon. Main aapki kya madad kar sakta hoon?",
          },
          ...agents,
        ],
      });
    } catch (error: any) {
      console.error("[ChatbotController] Error fetching personas:", error);
      return res.status(500).json({
        success: false,
        error: error.message || "Failed to fetch personas",
      });
    }
  }

  /**
   * Capture lead data submitted through the chatbot
   */
  static async captureLead(req: Request, res: Response) {
    try {
      const { name, phone, email, query, source = "CHATBOT" } = req.body;

      if (!name || (!phone && !email)) {
        return res.status(400).json({
          success: false,
          error: "Name and at least one contact method (phone or email) is required",
        });
      }

      // Check if client exists
      let client = null;
      if (email) {
        client = await prisma.client.findFirst({
          where: { email: email.trim().toLowerCase() },
        });
      }
      if (!client && phone) {
        client = await prisma.client.findFirst({
          where: { phone: phone.trim() },
        });
      }

      if (client) {
        // Update query and notes
        client = await prisma.client.update({
          where: { id: client.id },
          data: {
            query: query ? `${client.query ? client.query + " | " : ""}${query}` : client.query,
          },
        });
      } else {
        // Create new client
        client = await prisma.client.create({
          data: {
            name: name.trim(),
            phone: (phone || "N/A").trim(),
            email: (email || "N/A").trim().toLowerCase(),
            query: query || "Captured from AI Chatbot conversation",
            source,
          },
        });
      }

      return res.json({
        success: true,
        message: "Lead successfully captured!",
        client,
      });
    } catch (error: any) {
      console.error("[ChatbotController] Error capturing lead:", error);
      return res.status(500).json({
        success: false,
        error: error.message || "Failed to capture lead",
      });
    }
  }
}

