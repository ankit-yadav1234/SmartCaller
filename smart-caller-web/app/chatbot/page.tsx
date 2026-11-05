"use client";

import { useState, useEffect, useRef } from "react";
import {
  Bot,
  Send,
  User,
  Sparkles,
  RefreshCw,
  PhoneCall,
  Mail,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  ChevronRight,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { getApiUrl } from "@/lib/api";

interface Message {
  id: string;
  role: "user" | "model";
  content: string;
  timestamp: string;
  suggestedActions?: string[];
  detectedLead?: {
    name?: string;
    phone?: string;
    email?: string;
    intent?: string;
  };
}

interface AgentPersona {
  id: string;
  name: string;
  language: string;
  greeting?: string;
  prompt?: string;
}

export default function ChatbotPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [personas, setPersonas] = useState<AgentPersona[]>([]);
  const [selectedPersonaId, setSelectedPersonaId] = useState("default");
  const [leadSaved, setLeadSaved] = useState(false);
  const [lastLead, setLastLead] = useState<any>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load available agent personas
  useEffect(() => {
    async function fetchPersonas() {
      try {
        const res = await fetch(getApiUrl("/chatbot/personas"));
        if (res.ok) {
          const data = await res.json();
          if (data.agents && data.agents.length > 0) {
            setPersonas(data.agents);
            const defaultAgent = data.agents[0];
            initDefaultGreeting(defaultAgent);
          }
        }
      } catch (err) {
        console.warn("Failed to load personas, using default", err);
        initDefaultGreeting({
          id: "default",
          name: "SmartCaller Assistant",
          language: "Hinglish & English",
          greeting:
            "Namaste! 🙏 Main SmartCaller AI Assistant hoon. Main aapki AI Voice Calling, Bulk Email Automation, aur CRM queries me kaise madad kar sakta hoon?",
        });
      }
    }
    fetchPersonas();
  }, []);

  const initDefaultGreeting = (agent: AgentPersona) => {
    setMessages([
      {
        id: "msg-initial",
        role: "model",
        content:
          agent.greeting ||
          "Namaste! 🙏 Main SmartCaller AI Assistant hoon. Main aapki AI Voice Calling, Bulk Email Automation, aur CRM queries me kaise madad kar sakta hoon?",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        suggestedActions: [
          "💰 SmartCaller Pricing kya hai?",
          "📞 AI Voice Calling kaise kaam karti hai?",
          "📧 Bulk Email Automation ki details batao",
          "🚀 Ek Live Demo schedule karein",
        ],
      },
    ]);
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputMessage).trim();
    if (!text || isLoading) return;

    const userMsg: Message = {
      id: "usr-" + Date.now(),
      role: "user",
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputMessage("");
    setIsLoading(true);

    // Build context history
    const historyPayload = messages.slice(-8).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    try {
      const res = await fetch(getApiUrl("/chatbot/message"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          conversationHistory: historyPayload,
          agentId: selectedPersonaId !== "default" ? selectedPersonaId : undefined,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const aiMsg: Message = {
          id: "ai-" + Date.now(),
          role: "model",
          content: data.reply,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          suggestedActions: data.suggestedActions,
          detectedLead: data.detectedLead,
        };

        if (data.detectedLead) {
          setLastLead(data.detectedLead);
          setLeadSaved(false);
        }

        setMessages((prev) => [...prev, aiMsg]);
      } else {
        throw new Error("Failed response from Chatbot server");
      }
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: "err-" + Date.now(),
          role: "model",
          content:
            "⚠️ Network ya server timeout. SmartCaller backend se connect nahi ho paya. Kripya check karein ki backend server chalu hai.",
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveLead = async () => {
    if (!lastLead) return;
    try {
      const res = await fetch(getApiUrl("/chatbot/lead"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: lastLead.name || "Chatbot Lead",
          phone: lastLead.phone || "N/A",
          email: lastLead.email || "N/A",
          query: lastLead.intent || "Captured from AI Chatbot conversation",
          source: "CHATBOT",
        }),
      });
      if (res.ok) {
        setLeadSaved(true);
      }
    } catch (e) {
      console.error("Lead save error:", e);
    }
  };

  const handleResetChat = () => {
    const curAgent = personas.find((p) => p.id === selectedPersonaId) || {
      id: "default",
      name: "SmartCaller Assistant",
      language: "Hinglish & English",
    };
    initDefaultGreeting(curAgent);
    setLastLead(null);
    setLeadSaved(false);
  };

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6 pb-20">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-border">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-3xl font-bold tracking-tight text-foreground">AI Chatbot Assistant</h1>
            <Badge variant="outline" className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20 text-xs gap-1">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" /> Live & Ready
            </Badge>
          </div>
          <p className="text-muted-foreground text-sm font-medium mt-1">
            Omni-channel intelligent AI chatbot with multi-turn memory, persona selection & lead capture
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-3">
          <select
            value={selectedPersonaId}
            onChange={(e) => {
              setSelectedPersonaId(e.target.value);
              const p = personas.find((item) => item.id === e.target.value);
              if (p) initDefaultGreeting(p);
            }}
            className="px-3 py-2 text-xs font-semibold rounded-lg bg-card border border-border text-foreground focus:outline-none focus:ring-1 focus:ring-primary shadow-sm"
          >
            {personas.map((p) => (
              <option key={p.id} value={p.id}>
                🎭 {p.name}
              </option>
            ))}
          </select>

          <Button
            variant="outline"
            size="sm"
            onClick={handleResetChat}
            className="text-xs gap-1.5 border-border hover:bg-muted"
          >
            <RefreshCw size={13} /> Reset Chat
          </Button>
        </div>
      </div>

      {/* Main Grid: Chat Workspace + Intelligence Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Chat Window (3 cols) */}
        <Card className="lg:col-span-3 border-border shadow-sm flex flex-col h-[650px] bg-card text-card-foreground overflow-hidden rounded-xl">
          {/* Chat Window Top Bar */}
          <div className="px-5 py-3.5 bg-muted/30 border-b border-border flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-500">
                <Bot size={20} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-foreground">
                  {personas.find((p) => p.id === selectedPersonaId)?.name || "SmartCaller Assistant"}
                </h3>
                <span className="text-[11px] text-muted-foreground">Powered by Gemini 3 Flash • Multilingual</span>
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <ShieldCheck size={14} className="text-indigo-400" />
              <span>Context Memory Active</span>
            </div>
          </div>

          {/* Lead Detected Floating Alert */}
          {lastLead && (
            <div className="mx-4 mt-3 p-3 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 flex items-center justify-between text-xs transition-all">
              <div className="flex items-center gap-2">
                <Zap size={16} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
                <span className="text-foreground">
                  <strong>Lead Detected:</strong> {lastLead.name || "Customer"}{" "}
                  {lastLead.phone ? `• 📞 ${lastLead.phone}` : ""}{" "}
                  {lastLead.email ? `• 📧 ${lastLead.email}` : ""}
                </span>
              </div>
              <Button
                size="sm"
                onClick={handleSaveLead}
                disabled={leadSaved}
                className="text-[11px] h-7 bg-indigo-600 hover:bg-indigo-700 text-white gap-1"
              >
                {leadSaved ? (
                  <>
                    <CheckCircle2 size={12} /> Saved in CRM
                  </>
                ) : (
                  <>Save Lead to CRM</>
                )}
              </Button>
            </div>
          )}

          {/* Messages Scroll Area */}
          <div className="flex-1 p-5 overflow-y-auto space-y-4 scrollbar-thin">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                {msg.role === "model" && (
                  <div className="h-8 w-8 rounded-full bg-indigo-600 text-white flex items-center justify-center shrink-0 mt-0.5 text-xs font-bold shadow-sm">
                    AI
                  </div>
                )}
                <div className={`max-w-[80%] space-y-2`}>
                  <div
                    className={`p-4 rounded-2xl text-sm leading-relaxed ${
                      msg.role === "user"
                        ? "bg-indigo-600 text-white rounded-br-none shadow-sm"
                        : "bg-muted text-foreground border border-border/60 rounded-bl-none shadow-xs"
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                    <div
                      className={`text-[10px] mt-2 font-medium ${
                        msg.role === "user" ? "text-indigo-200 text-right" : "text-muted-foreground text-left"
                      }`}
                    >
                      {msg.timestamp}
                    </div>
                  </div>

                  {/* Suggested Quick Actions */}
                  {msg.suggestedActions && msg.suggestedActions.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {msg.suggestedActions.map((action, idx) => (
                        <button
                          key={idx}
                          onClick={() => handleSendMessage(action)}
                          className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-background hover:bg-primary/10 border border-border hover:border-primary/30 text-foreground transition-all flex items-center gap-1 shadow-2xs"
                        >
                          <Sparkles size={11} className="text-indigo-500" /> {action}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {msg.role === "user" && (
                  <div className="h-8 w-8 rounded-full bg-muted border border-border flex items-center justify-center shrink-0 mt-0.5 text-xs text-muted-foreground font-semibold">
                    <User size={15} />
                  </div>
                )}
              </div>
            ))}

            {isLoading && (
              <div className="flex gap-3 justify-start">
                <div className="h-8 w-8 rounded-full bg-indigo-600 text-white flex items-center justify-center shrink-0 mt-0.5 text-xs font-bold animate-pulse">
                  AI
                </div>
                <div className="p-4 rounded-2xl rounded-bl-none bg-muted border border-border/60 flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="h-2 w-2 rounded-full bg-indigo-500 animate-bounce" />
                  <span className="h-2 w-2 rounded-full bg-indigo-500 animate-bounce [animation-delay:0.2s]" />
                  <span className="h-2 w-2 rounded-full bg-indigo-500 animate-bounce [animation-delay:0.4s]" />
                  <span>SmartCaller is thinking...</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Box */}
          <div className="p-4 bg-muted/20 border-t border-border">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="flex items-center gap-2"
            >
              <Input
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                placeholder="Ask about AI calling, email automation, pricing, or request a demo..."
                disabled={isLoading}
                className="flex-1 bg-background text-sm h-11 border-border focus-visible:ring-indigo-500 shadow-2xs"
              />
              <Button
                type="submit"
                disabled={!inputMessage.trim() || isLoading}
                className="h-11 px-5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold gap-1.5 shadow-sm"
              >
                <Send size={15} />
                <span className="hidden sm:inline">Send</span>
              </Button>
            </form>
          </div>
        </Card>

        {/* Intelligence & Info Sidebar (1 col) */}
        <div className="space-y-4">
          <Card className="border-border shadow-sm bg-card text-card-foreground rounded-xl">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <Sparkles size={16} className="text-indigo-500" /> Chatbot Capabilities
              </CardTitle>
              <CardDescription className="text-xs">
                How this AI Chatbot works with your SmartCaller ecosystem:
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="p-2.5 rounded-lg bg-muted/50 border border-border/50 space-y-1">
                <span className="font-semibold text-foreground flex items-center gap-1.5">
                  <PhoneCall size={13} className="text-emerald-500" /> Voice Call Handoff
                </span>
                <p className="text-muted-foreground text-[11px] leading-relaxed">
                  Visitors can share their phone number to trigger immediate or scheduled AI phone calls.
                </p>
              </div>

              <div className="p-2.5 rounded-lg bg-muted/50 border border-border/50 space-y-1">
                <span className="font-semibold text-foreground flex items-center gap-1.5">
                  <Mail size={13} className="text-indigo-500" /> Email Sync
                </span>
                <p className="text-muted-foreground text-[11px] leading-relaxed">
                  Inquiries captured here sync directly with your Gmail auto-responder and campaign lists.
                </p>
              </div>

              <div className="p-2.5 rounded-lg bg-muted/50 border border-border/50 space-y-1">
                <span className="font-semibold text-foreground flex items-center gap-1.5">
                  <Zap size={13} className="text-amber-500" /> Auto Lead Capture
                </span>
                <p className="text-muted-foreground text-[11px] leading-relaxed">
                  Automatically detects customer phone, email, and requirements and saves them to your Neon PostgreSQL Client CRM.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Quick Prompts Helper */}
          <Card className="border-border shadow-sm bg-card text-card-foreground rounded-xl">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Testing Quick Prompts
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5">
              {[
                "Hi, I want to automate 500 sales calls a day. How does it work?",
                "Mera naam Amit Sharma hai, phone 9876543210. Mujhe price details bhejo.",
                "Can your AI voice agent speak in fluent Hindi?",
                "How do I setup bulk email campaigns in SmartCaller?",
              ].map((sample, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendMessage(sample)}
                  className="w-full text-left p-2 rounded-lg text-[11px] hover:bg-muted text-foreground transition-colors border border-transparent hover:border-border flex items-start gap-1.5"
                >
                  <ChevronRight size={13} className="text-indigo-500 shrink-0 mt-0.5" />
                  <span className="line-clamp-2">{sample}</span>
                </button>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

