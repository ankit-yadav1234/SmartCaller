"use client";

import { useState, useEffect } from "react";
import {
  Mail,
  Send,
  Sparkles,
  Users,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ShieldCheck,
  RefreshCw,
  FileSpreadsheet,
  Zap,
  ArrowRight,
  Bot
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getApiUrl } from "@/lib/api";

export default function EmailWorkforcePage() {
  const [activeTab, setActiveTab] = useState<"bulk" | "auto-responder" | "settings">("bulk");

  // SMTP Status state
  const [smtpStatus, setSmtpStatus] = useState<{ checked: boolean; success: boolean; message: string }>({
    checked: false,
    success: false,
    message: "",
  });
  const [verifyingSmtp, setVerifyingSmtp] = useState(false);

  // Bulk Email State
  const [bulkRawList, setBulkRawList] = useState(
    "ankit@example.com, Ankit Yadav\nrahul@example.com, Rahul Sharma\npriya@example.com, Priya Singh"
  );
  const [bulkSubject, setBulkSubject] = useState("Exclusive Update for {{name}} from SmartCaller AI");
  const [bulkBody, setBulkBody] = useState(
    "Hi {{name}},\n\nWe wanted to share an update about SmartCaller AI. Your registered email is {{email}}.\n\nLet us know if you would like to schedule a quick demo this week.\n\nBest regards,\nSmartCaller Team"
  );
  const [bulkDelay, setBulkDelay] = useState(1200);
  const [isBulkSending, setIsBulkSending] = useState(false);
  const [bulkResult, setBulkResult] = useState<any>(null);

  // Auto Responder State
  const [incomingSenderName, setIncomingSenderName] = useState("Vikram Malhotra");
  const [incomingSenderEmail, setIncomingSenderEmail] = useState("vikram@enterprise-corp.com");
  const [incomingSubject, setIncomingSubject] = useState("Request for product pricing and integration details");
  const [incomingBody, setIncomingBody] = useState(
    "Hello team, We are looking to automate outbound calling for our sales leads (approx 1000 daily leads). Does SmartCaller integrate with custom CRMs via webhook? What is the pricing structure?"
  );
  const [companyName, setCompanyName] = useState("SmartCaller AI");
  const [customInstructions, setCustomInstructions] = useState(
    "Be professional and enthusiastic. Confirm that we have full REST & Webhook CRM integrations. Pricing is tier-based. Invite them to schedule a walkthrough."
  );

  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [isSendingAiReply, setIsSendingAiReply] = useState(false);
  const [aiDraft, setAiDraft] = useState<any>(null);
  const [autoReplySendStatus, setAutoReplySendStatus] = useState<string | null>(null);

  // Check SMTP on mount
  useEffect(() => {
    checkSmtpStatus();
  }, []);

  const checkSmtpStatus = async () => {
    setVerifyingSmtp(true);
    try {
      const res = await fetch(getApiUrl("/emails/verify"));
      const data = await res.json();
      setSmtpStatus({
        checked: true,
        success: data.success,
        message: data.message || (data.success ? "Connected" : "Not configured"),
      });
    } catch (e: any) {
      setSmtpStatus({
        checked: true,
        success: false,
        message: "Failed to connect to backend email service.",
      });
    } finally {
      setVerifyingSmtp(false);
    }
  };

  // Parse bulk recipients
  const parseRecipients = () => {
    const lines = bulkRawList.split("\n").filter((l) => l.trim().length > 0);
    const recipients: Array<{ email: string; name: string }> = [];

    for (const line of lines) {
      const parts = line.split(",").map((p) => p.trim());
      if (parts.length >= 2) {
        recipients.push({ email: parts[0], name: parts[1] });
      } else if (parts[0].includes("@")) {
        recipients.push({ email: parts[0], name: parts[0].split("@")[0] });
      }
    }
    return recipients;
  };

  const handleBulkSend = async () => {
    const recipients = parseRecipients();
    if (recipients.length === 0) {
      alert("Please provide at least one valid recipient in format: email, name");
      return;
    }

    setIsBulkSending(true);
    setBulkResult(null);

    try {
      const res = await fetch(getApiUrl("/emails/send-bulk"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipients,
          subjectTemplate: bulkSubject,
          bodyTemplate: bulkBody,
          delayMs: bulkDelay,
          isHtml: false,
        }),
      });

      const data = await res.json();
      setBulkResult(data.summary || data);
    } catch (err: any) {
      alert("Bulk send failed: " + err.message);
    } finally {
      setIsBulkSending(false);
    }
  };

  const handleGenerateAiReply = async () => {
    setIsGeneratingAi(true);
    setAiDraft(null);
    setAutoReplySendStatus(null);

    try {
      const res = await fetch(getApiUrl("/emails/preview-ai"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          senderEmail: incomingSenderEmail,
          senderName: incomingSenderName,
          subject: incomingSubject,
          body: incomingBody,
          companyName,
          customInstructions,
        }),
      });

      const data = await res.json();
      if (data.draft) {
        setAiDraft(data.draft);
      } else {
        alert("Failed to generate AI draft: " + (data.error || "Unknown error"));
      }
    } catch (e: any) {
      alert("Error generating draft: " + e.message);
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const handleSendAiReply = async () => {
    if (!aiDraft) return;
    setIsSendingAiReply(true);

    try {
      const res = await fetch(getApiUrl("/emails/send-single"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: incomingSenderEmail,
          subject: aiDraft.subject,
          html: aiDraft.replyHtml,
          text: aiDraft.replyText,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setAutoReplySendStatus("SUCCESS: Reply dispatched successfully via Gmail SMTP!");
      } else {
        setAutoReplySendStatus("ERROR: " + (data.error || "Failed to send email"));
      }
    } catch (e: any) {
      setAutoReplySendStatus("ERROR: " + e.message);
    } finally {
      setIsSendingAiReply(false);
    }
  };

  const recipientsCount = parseRecipients().length;

  return (
    <div className="p-4 md:p-8 lg:p-10 max-w-7xl mx-auto space-y-8 pb-20 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-4 border-b border-border">
        <div className="space-y-1.5">
          <div className="flex items-center gap-3">
            <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 px-2 py-0">
              Omnichannel Workforce
            </Badge>
            <div className="flex items-center gap-1.5">
              <div
                className={`h-2 w-2 rounded-full ${
                  smtpStatus.success ? "bg-emerald-500 animate-pulse" : "bg-amber-500"
                }`}
              />
              <span
                className={`text-[10px] font-semibold uppercase tracking-wider ${
                  smtpStatus.success ? "text-emerald-500" : "text-amber-500"
                }`}
              >
                {smtpStatus.success ? "Gmail SMTP Live" : "Gmail Config Required"}
              </span>
            </div>
          </div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">AI Email & Bulk Dispatcher</h1>
          <p className="text-sm text-muted-foreground">
            Automated Gemini AI customer email auto-responder and rate-limited bulk email campaigns.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex bg-muted/50 p-1 rounded-xl border border-border">
          <button
            onClick={() => setActiveTab("bulk")}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
              activeTab === "bulk" ? "bg-primary text-primary-foreground shadow" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Users className="h-4 w-4" />
            Bulk Email Campaign
          </button>
          <button
            onClick={() => setActiveTab("auto-responder")}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
              activeTab === "auto-responder"
                ? "bg-primary text-primary-foreground shadow"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Bot className="h-4 w-4" />
            AI Auto-Responder
          </button>
          <button
            onClick={() => setActiveTab("settings")}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
              activeTab === "settings"
                ? "bg-primary text-primary-foreground shadow"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <ShieldCheck className="h-4 w-4" />
            Gmail & SMTP Setup
          </button>
        </div>
      </div>

      {/* TAB 1: BULK EMAIL CAMPAIGN */}
      {activeTab === "bulk" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-card text-card-foreground border border-border rounded-2xl p-6 shadow-sm space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-foreground flex items-center gap-2">
                  <Mail className="h-5 w-5 text-indigo-500" />
                  Email Content & Personalization
                </h3>
                <span className="text-xs text-muted-foreground">Variables: {"{{name}}"}, {"{{email}}"}</span>
              </div>

              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1.5 uppercase tracking-wider">
                  Subject Template
                </label>
                <input
                  type="text"
                  value={bulkSubject}
                  onChange={(e) => setBulkSubject(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1.5 uppercase tracking-wider">
                  Message Body
                </label>
                <textarea
                  rows={8}
                  value={bulkBody}
                  onChange={(e) => setBulkBody(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl p-4 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span>Throttle Delay:</span>
                  <select
                    value={bulkDelay}
                    onChange={(e) => setBulkDelay(Number(e.target.value))}
                    className="bg-background border border-border rounded-lg px-2.5 py-1 text-xs"
                  >
                    <option value={800}>0.8s (Fast)</option>
                    <option value={1200}>1.2s (Safe Gmail Rate)</option>
                    <option value={2000}>2.0s (Anti-Spam Max)</option>
                  </select>
                </div>

                <Button
                  onClick={handleBulkSend}
                  disabled={isBulkSending || recipientsCount === 0}
                  className="gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium"
                >
                  {isBulkSending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Sending {recipientsCount} Emails...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      Dispatch to {recipientsCount} Recipients
                    </>
                  )}
                </Button>
              </div>
            </div>

            {bulkResult && (
              <div className="bg-card border border-border rounded-2xl p-6 shadow-sm space-y-3">
                <h4 className="text-sm font-semibold flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  Campaign Delivery Report
                </h4>
                <div className="grid grid-cols-3 gap-4 pt-2">
                  <div className="p-3 bg-muted/40 rounded-xl border border-border text-center">
                    <p className="text-xs text-muted-foreground">Total</p>
                    <p className="text-xl font-bold">{bulkResult.total}</p>
                  </div>
                  <div className="p-3 bg-emerald-500/10 rounded-xl border border-emerald-500/20 text-center">
                    <p className="text-xs text-emerald-600 dark:text-emerald-400">Delivered</p>
                    <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400">
                      {bulkResult.successCount}
                    </p>
                  </div>
                  <div className="p-3 bg-red-500/10 rounded-xl border border-red-500/20 text-center">
                    <p className="text-xs text-red-500">Failed</p>
                    <p className="text-xl font-bold text-red-500">{bulkResult.failCount}</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Recipients List */}
          <div className="space-y-6">
            <div className="bg-card text-card-foreground border border-border rounded-2xl p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-foreground flex items-center gap-2">
                  <Users className="h-5 w-5 text-indigo-500" />
                  Recipient List
                </h3>
                <Badge variant="secondary">{recipientsCount} Contacts</Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                Enter one per line in format: <br />
                <code className="text-[11px] bg-muted px-1 py-0.5 rounded">email@domain.com, Full Name</code>
              </p>

              <textarea
                rows={12}
                value={bulkRawList}
                onChange={(e) => setBulkRawList(e.target.value)}
                placeholder="ankit@example.com, Ankit Yadav"
                className="w-full bg-background border border-border rounded-xl p-3 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-primary/50"
              />

              <div className="pt-2 text-xs text-muted-foreground border-t border-border space-y-1">
                <p>💡 <strong>Tip:</strong> Free Gmail accounts allow up to 500 emails/day.</p>
                <p>Google Workspace allows up to 2,000 emails/day.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: AI AUTO-RESPONDER SIMULATOR */}
      {activeTab === "auto-responder" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left: Incoming Email Input */}
          <div className="bg-card text-card-foreground border border-border rounded-2xl p-6 shadow-sm space-y-5">
            <h3 className="text-base font-semibold text-foreground flex items-center gap-2">
              <Mail className="h-5 w-5 text-indigo-500" />
              Incoming Client Email Simulator
            </h3>
            <p className="text-xs text-muted-foreground">
              Simulate or test what happens when a customer emails your company.
            </p>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1 uppercase tracking-wider">
                  Sender Name
                </label>
                <input
                  type="text"
                  value={incomingSenderName}
                  onChange={(e) => setIncomingSenderName(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1 uppercase tracking-wider">
                  Sender Email
                </label>
                <input
                  type="email"
                  value={incomingSenderEmail}
                  onChange={(e) => setIncomingSenderEmail(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1 uppercase tracking-wider">
                Subject
              </label>
              <input
                type="text"
                value={incomingSubject}
                onChange={(e) => setIncomingSubject(e.target.value)}
                className="w-full bg-background border border-border rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1 uppercase tracking-wider">
                Customer Message
              </label>
              <textarea
                rows={5}
                value={incomingBody}
                onChange={(e) => setIncomingBody(e.target.value)}
                className="w-full bg-background border border-border rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1 uppercase tracking-wider">
                AI Agent Instructions & Context
              </label>
              <textarea
                rows={2}
                value={customInstructions}
                onChange={(e) => setCustomInstructions(e.target.value)}
                className="w-full bg-background border border-border rounded-xl p-3 text-xs focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>

            <Button
              onClick={handleGenerateAiReply}
              disabled={isGeneratingAi}
              className="w-full gap-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-medium shadow-md"
            >
              {isGeneratingAi ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Gemini AI Analyzing & Drafting Reply...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Generate AI Response with Gemini 3 Flash
                </>
              )}
            </Button>
          </div>

          {/* Right: AI Generated Draft */}
          <div className="bg-card text-card-foreground border border-border rounded-2xl p-6 shadow-sm space-y-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-border">
                <h3 className="text-base font-semibold text-foreground flex items-center gap-2">
                  <Bot className="h-5 w-5 text-purple-500" />
                  Gemini Generated Response
                </h3>
                {aiDraft && (
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs bg-purple-500/10 text-purple-500 border-purple-500/20">
                      {aiDraft.sentiment}
                    </Badge>
                    <Badge variant="secondary" className="text-xs">
                      {aiDraft.keyIntent}
                    </Badge>
                  </div>
                )}
              </div>

              {!aiDraft && !isGeneratingAi && (
                <div className="py-20 text-center text-muted-foreground space-y-3">
                  <Sparkles className="h-10 w-10 text-muted-foreground/30 mx-auto" />
                  <p className="text-sm">Click "Generate AI Response" to see the auto-responder draft live.</p>
                </div>
              )}

              {isGeneratingAi && (
                <div className="py-20 text-center text-muted-foreground space-y-3">
                  <Loader2 className="h-8 w-8 text-primary animate-spin mx-auto" />
                  <p className="text-sm">Gemini is reading customer query and writing a contextual reply...</p>
                </div>
              )}

              {aiDraft && (
                <div className="space-y-4 pt-4">
                  <div className="p-3 bg-muted/40 rounded-xl border border-border text-xs">
                    <span className="font-semibold text-muted-foreground">Subject: </span>
                    <span className="font-medium text-foreground">{aiDraft.subject}</span>
                  </div>

                  <div className="p-4 bg-background border border-border rounded-xl text-sm leading-relaxed max-h-[300px] overflow-y-auto whitespace-pre-wrap font-sans">
                    {aiDraft.replyText}
                  </div>
                </div>
              )}
            </div>

            {aiDraft && (
              <div className="space-y-3 pt-4 border-t border-border">
                {autoReplySendStatus && (
                  <p
                    className={`text-xs font-semibold p-2.5 rounded-lg border ${
                      autoReplySendStatus.startsWith("SUCCESS")
                        ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
                        : "bg-red-500/10 text-red-500 border-red-500/20"
                    }`}
                  >
                    {autoReplySendStatus}
                  </p>
                )}
                <Button
                  onClick={handleSendAiReply}
                  disabled={isSendingAiReply}
                  className="w-full gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium"
                >
                  {isSendingAiReply ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Sending to {incomingSenderEmail}...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      Send AI Response to Customer Email
                    </>
                  )}
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: GMAIL & SMTP CONFIGURATION */}
      {activeTab === "settings" && (
        <div className="max-w-3xl mx-auto space-y-6">
          <div className="bg-card text-card-foreground border border-border rounded-2xl p-6 shadow-sm space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-border">
              <div>
                <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-indigo-500" />
                  Gmail SMTP Service Credentials
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Configure Gmail App Password or SMTP to send bulk emails and auto-replies.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={checkSmtpStatus}
                disabled={verifyingSmtp}
                className="gap-2 text-xs"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${verifyingSmtp ? "animate-spin" : ""}`} />
                Test Connection
              </Button>
            </div>

            {/* Status Alert */}
            <div
              className={`p-4 rounded-xl border flex items-start gap-3 ${
                smtpStatus.success
                  ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400"
                  : "bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400"
              }`}
            >
              {smtpStatus.success ? (
                <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
              )}
              <div className="text-xs space-y-1">
                <p className="font-semibold">
                  {smtpStatus.success ? "Gmail SMTP Successfully Authenticated" : "Gmail App Password Required"}
                </p>
                <p className="opacity-90">{smtpStatus.message}</p>
              </div>
            </div>

            {/* Step-by-step setup guide */}
            <div className="space-y-4 pt-2">
              <h4 className="text-sm font-semibold text-foreground">How to get your Free Gmail App Password:</h4>
              <ol className="list-decimal list-inside text-xs text-muted-foreground space-y-2.5 leading-relaxed bg-muted/40 p-4 rounded-xl border border-border">
                <li>Go to your Google Account (<a href="https://myaccount.google.com" target="_blank" className="text-primary underline">myaccount.google.com</a>).</li>
                <li>Under the <strong>Security</strong> tab, make sure <strong>2-Step Verification</strong> is ON.</li>
                <li>Search for <strong>"App passwords"</strong> in the search bar.</li>
                <li>Enter an app name like <code>SmartCaller</code> and click <strong>Create</strong>.</li>
                <li>Google will show a 16-character password (e.g., <code>abcd efgh ijkl mnop</code>).</li>
                <li>
                  Add both variables into your <code>backend/.env</code> file:
                  <pre className="mt-2 p-3 bg-background rounded-lg border border-border font-mono text-[11px] text-foreground">
                    GMAIL_USER="your-email@gmail.com"&#10;GMAIL_APP_PASSWORD="abcd efgh ijkl mnop"
                  </pre>
                </li>
              </ol>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

