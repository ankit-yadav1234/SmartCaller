# 🤖 SmartCaller AI — Omni-Channel AI Communication Platform

SmartCaller is a full-stack, production-grade **AI-powered communication platform** that automates:
- 📞 **Outbound & Inbound AI Voice Calls** (Twilio + Gemini Live + VideoSDK)
- 📧 **Gmail Auto-Responder & Bulk Email Campaigns** (Nodemailer + Gemini 3 Flash)
- 💬 **AI Chatbot with Lead Capture** (Multi-turn Gemini conversations + PostgreSQL CRM)
- 📊 **Real-Time Analytics Dashboard** (Recharts, live stats)
- 🗓️ **Auto Dialer & Campaign Manager** (Rate-limited concurrent calling)

---

## 🏗️ Project Structure

```
SmartCaller/
├── backend/              # Node.js + Express + TypeScript API Server
│   ├── controllers/      # Route controllers (calls, agents, email, chatbot, etc.)
│   ├── services/         # Business logic (AI, Email, InboxWatcher, VideoSDK, Twilio)
│   ├── routes/           # API route definitions
│   ├── modules/          # Feature modules (campaigns)
│   ├── database/         # Prisma schema (schema.prisma)
│   ├── ai-agent/         # Orchestrator for Gemini Live AI agent
│   ├── call-handler/     # Twilio WebSocket media stream handler
│   └── server.ts         # App entry point
│
├── smart-caller-web/     # Next.js 16 Frontend Dashboard
│   ├── app/              # Pages: dashboard, calls, agents, emails, chatbot, analytics
│   ├── components/       # Reusable UI components (Sidebar, CallHistory, ChatbotWidget…)
│   └── lib/              # Utilities (api.ts with BACKEND_URL)
│
├── agent_call/           # Python AI Voice Agent
│   ├── main.py           # VideoSDK + Gemini Live voice agent entry point
│   └── requirements.txt  # Python dependencies
│
├── .env.example          # Template for required environment variables
└── README.md             # This file
```

---

## ⚙️ Tech Stack

| Layer | Technology |
|-------|------------|
| **Frontend** | Next.js 16, React 19, TypeScript, Tailwind CSS, Recharts, Framer Motion |
| **Backend** | Node.js, Express, TypeScript, ts-node-dev |
| **Database** | PostgreSQL (Neon Cloud) + Prisma ORM |
| **AI Engine** | Google Gemini 3 Flash Preview (Chat, Email, Summaries) + Gemini Live (Voice) |
| **Telephony** | Twilio (Outbound calling, TwiML, WebSocket Media Streams) |
| **Video/Voice** | VideoSDK (Real-time room-based AI voice agent) |
| **Email** | Nodemailer (Gmail SMTP) + IMAP (TLS port 993) |
| **Auth** | Clerk (JWT-based authentication) |
| **Deployment** | Runs locally; deployable on Vercel (frontend) + Railway/Render (backend) |

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** v18+ and **npm**
- **Python** 3.10+
- **Git**
- A **Neon PostgreSQL** database (free at [neon.tech](https://neon.tech))
- A **Google Cloud** project with Gemini API enabled
- A **Twilio** account (for phone calling)
- A **Gmail** account with **App Password** enabled
- A **Clerk** account (for auth)
- A **VideoSDK** account (for voice AI rooms)

---

### Step 1 — Clone the Repository

```bash
git clone https://github.com/ankit-yadav1234/smartcaller.git
cd SmartCaller
```

---

### Step 2 — Set Up Environment Variables

Copy the example file and fill in your credentials:

```bash
cp .env.example backend/.env
cp .env.example agent_call/.env
```

Edit `backend/.env`:
```env
# Database
DATABASE_URL="postgresql://USER:PASS@HOST/neondb?sslmode=require"

# Google Gemini
GOOGLE_API_KEY="your-google-gemini-api-key"

# Twilio
TWILIO_ACCOUNT_SID="ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
TWILIO_AUTH_TOKEN="your-twilio-auth-token"
TWILIO_PHONE_NUMBER="+1xxxxxxxxxx"

# Gmail SMTP + IMAP
GMAIL_USER="your-gmail@gmail.com"
GMAIL_APP_PASSWORD="xxxx xxxx xxxx xxxx"

# VideoSDK
VIDEOSDK_API_KEY="your-videosdk-api-key"
VIDEOSDK_SECRET="your-videosdk-secret"

# Clerk Auth
CLERK_SECRET_KEY="sk_test_xxxx"

# App
PORT=5000
BACKEND_URL="http://localhost:5000"
```

Edit `smart-caller-web/.env.local`:
```env
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY="pk_test_xxxx"
CLERK_SECRET_KEY="sk_test_xxxx"
NEXT_PUBLIC_BACKEND_URL="http://localhost:5000"
```

Edit `agent_call/.env`:
```env
GOOGLE_API_KEY="your-google-gemini-api-key"
VIDEOSDK_API_KEY="your-videosdk-api-key"
VIDEOSDK_SECRET="your-videosdk-secret"
```

---

### Step 3 — Install Dependencies

#### Backend
```bash
cd backend
npm install
```

#### Frontend
```bash
cd smart-caller-web
npm install
```

#### Python Agent
```bash
cd agent_call
python -m venv .venv
# Windows:
.venv\Scripts\activate
# Mac/Linux:
source .venv/bin/activate
pip install -r requirements.txt
```

---

### Step 4 — Set Up Database

```bash
cd backend
npx prisma generate
npx prisma db push
```

---

### Step 5 — Run the Project

Open **3 separate terminals**:

**Terminal 1 — Backend API Server (Port 5000)**
```bash
cd backend
npm run dev
```
> Starts Express server, Gemini AI email watcher, and call watchdog on port 5000.

**Terminal 2 — Frontend Dashboard (Port 3000)**
```bash
cd smart-caller-web
npm run dev
```
> Opens the Next.js dashboard at http://localhost:3000

**Terminal 3 — Python Voice AI Agent** *(only needed for live voice calls)*
```bash
cd agent_call
.venv\Scripts\activate      # Windows
source .venv/bin/activate   # Mac/Linux
python main.py
```

---

## 🔥 Key Features

### 📞 AI Voice Calling
- Create AI Agents with custom scripts, greeting, and voice persona.
- Make outbound calls to any number via Twilio.
- Real-time transcription + post-call AI summary (sentiment, keywords, coaching advice).

### 📧 Email Automation
- **Inbox Auto-Responder:** Gmail inbox is polled every 30 seconds. Any new customer email triggers Gemini 3 Flash to generate and send an intelligent, context-aware reply automatically.
- **Bulk Email Campaigns:** Upload a CSV of contacts and send thousands of personalized emails with `{{name}}` templating and rate limiting.

### 💬 AI Chatbot
- Full-page chatbot workspace at `/chatbot` with multi-turn memory, persona selection, and lead detection.
- Floating chat widget available on every page of the dashboard.
- Auto-captures visitor name, phone, and email from conversation and saves to CRM.

### 📊 Analytics
- Live dashboard: Total calls, clients, agents, talk time.
- Interactive Recharts — KPI bar chart and contact segmentation donut chart.

### 🗓️ Auto Dialer / Campaign Manager
- Create dial campaigns with a list of contacts.
- Set concurrency (parallel calls) and delay between dials.
- Real-time progress tracking.

---

## 📡 API Endpoints (Backend — Port 5000)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/dashboard/stats` | Live dashboard statistics |
| GET | `/agents` | List all AI Agents |
| POST | `/agents` | Create new AI Agent |
| GET | `/calls` | Call history |
| POST | `/calls/initiate` | Start an outbound call |
| POST | `/chatbot/message` | Send message to AI Chatbot |
| GET | `/chatbot/personas` | List available agent personas |
| POST | `/chatbot/lead` | Save captured lead to CRM |
| POST | `/emails/send-single` | Send a single email |
| POST | `/emails/send-bulk` | Bulk email campaign |
| GET | `/emails/verify` | Test Gmail SMTP auth |
| POST | `/emails/check-inbox` | Manually trigger inbox scan |

---

## 🗄️ Database Schema (Prisma)

Key models in `backend/database/schema.prisma`:
- **Agent** — AI persona with script, voice, language, tools
- **Client** — CRM contacts with call and lead history
- **Call** — Full call record (Twilio SID, transcript, AI summary, sentiment, score)
- **Campaign / CampaignContact** — Bulk outbound dialing jobs
- **TelephonyProvider** — Multi-provider support (Twilio, Exotel, etc.)
- **PhoneNumber** — Owned numbers linked to agents
- **Analytics** — Daily aggregated stats

---

## 🔐 Security Notes

- **Never commit `.env` files.** Use `.env.example` as a template.
- All credentials (Twilio, Gemini, Gmail) are loaded from environment variables only.
- Clerk handles all user authentication via JWT.

---

## 👨‍💻 Author

**Ankit Yadav** — [ankitybarahi@gmail.com](mailto:ankitybarahi@gmail.com)  
GitHub: [@ankit-yadav1234](https://github.com/ankit-yadav1234)

---

*Built with ❤️ using Google Gemini, Twilio, Next.js, and Neon PostgreSQL.*

