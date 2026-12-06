import dns from 'dns';
const originalLookup = dns.lookup;
(dns as any).lookup = function(hostname: string, options: any, callback: any) {
  let cb = callback;
  let opts = options;
  if (typeof options === 'function') {
    cb = options;
    opts = {};
  }
  if (hostname && hostname.includes('neon.tech')) {
    opts = Object.assign({}, opts, { family: 4 });
  }
  return originalLookup(hostname, opts, cb);
};

import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/auth.routes';
import clientRoutes from './routes/client.routes';
import agentRoutes from './routes/agent.routes';
import callRoutes from './routes/call.routes';
import analyticsRoutes from './routes/analytics.routes';
import dashboardRoutes from './routes/dashboard.routes';
import autoDialerRoutes from './routes/auto-dialer.routes';
import settingsRoutes from './routes/settings.routes';
import providerRoutes from './routes/provider.routes';
import phoneNumberRoutes from './routes/phoneNumber.routes';
import campaignRoutes from './modules/campaigns/campaign.routes';
import dynamicToolRoutes from './routes/dynamicTool.routes';
import emailRoutes from './routes/email.routes';
import chatbotRoutes from './routes/chatbot.routes';
import { handleMediaStream } from './call-handler/media-stream.handler';
import { WebSocketServer } from 'ws';

dotenv.config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use((req, res, next) => {
  console.log(`[API Request] ${req.method} ${req.originalUrl}`);
  next();
});



import { requireAuth } from './utils/auth.middleware';

// Routes
// app.use('/auth', authRoutes); // Removed custom auth
import webhookRoutes from './routes/webhook.routes';

console.log("Inside server")

// Health check routes (used by Railway/Render/Vercel)
app.get('/', (_req, res) => {
  res.status(200).json({ status: 'ok', service: 'SmartCaller Backend', timestamp: new Date().toISOString() });
});
app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use('/webhooks', webhookRoutes);

app.use('/clients', requireAuth, clientRoutes);
app.use('/agents', requireAuth, agentRoutes);
app.use('/calls', callRoutes);
app.use('/analytics', requireAuth, analyticsRoutes);
app.use('/dashboard', requireAuth, dashboardRoutes);
app.use('/dialer', autoDialerRoutes);
app.use('/campaigns', campaignRoutes);
app.use('/tools', dynamicToolRoutes);
app.use('/emails', emailRoutes);
app.use('/chatbot', chatbotRoutes);
app.use('/settings', settingsRoutes);
app.use('/providers', requireAuth, providerRoutes);
app.use('/phone-numbers', requireAuth, phoneNumberRoutes);

// Socket.io injection into request for controllers/services
app.set('io', io);

io.on('connection', (socket) => {
  console.log('Client connected to real-time dashboard');
  
  socket.on('live_transcript', (data) => {
    // Relay from Python worker to frontend
    io.emit('live_transcript', data);
  });

  socket.on('whisper_to_agent', (data) => {
    // Relay from frontend to Python worker
    io.emit('whisper_to_agent', data);
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected');
  });
});

// Twilio RAW WebSocket for Media Streams
const wss = new WebSocketServer({ noServer: true });

wss.on('connection', (ws) => {
  handleMediaStream(ws, io);
});

const isVercel = !!process.env.VERCEL;

const PORT = Number(process.env.PORT) || 5000;
if (!isVercel) {
  server.on('upgrade', (request, socket, head) => {
    if (request.url?.includes('/media-stream')) {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    }
  });
}

// ── Automated Call Lifecycle Watchdog ──────────────────────────────────────────
// Periodically transitions stale "INITIATED" calls (> 90s) to "FAILED" / "MISSED"
import { PrismaClient } from '@prisma/client';
const watchdogPrisma = new PrismaClient();

const runCallWatchdog = async () => {
  try {
    const cutoff = new Date(Date.now() - 90 * 1000);
    const result = await watchdogPrisma.call.updateMany({
      where: {
        status: "INITIATED",
        createdAt: { lt: cutoff },
      },
      data: {
        status: "FAILED",
      },
    });
    if (result.count > 0) {
      console.log(`[Call Watchdog] Auto-resolved ${result.count} stale initiated calls.`);
    }
  } catch (err: any) {
    console.error("[Call Watchdog] Error running stale call cleanup:", err.message || err);
  }
};

import { InboxWatcherService } from './services/inboxWatcher.service';

if (!isVercel) {
  // Run watchdog every 30 seconds
  setInterval(runCallWatchdog, 30 * 1000);
  runCallWatchdog(); // Run once immediately on server boot

  // ── Automated Gmail Inbox Auto-Responder Watcher ────────────────────────────
  InboxWatcherService.start(30 * 1000); // Check inbox every 30s

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`SmartCaller Backend running on port ${PORT}`);
  });
}

export default app;
