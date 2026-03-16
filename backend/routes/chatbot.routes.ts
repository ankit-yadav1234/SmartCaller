import { Router } from "express";
import { ChatbotController } from "../controllers/chatbot.controller";

const router = Router();

// Send message to AI Chatbot
router.post("/message", ChatbotController.handleMessage);

// Get available agent personas for chatbot
router.get("/personas", ChatbotController.getAvailablePersonas);

// Save captured lead from chatbot
router.post("/lead", ChatbotController.captureLead);

export default router;

