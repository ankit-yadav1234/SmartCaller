"use client";

import React, { useState, useEffect, useRef } from "react";
import { Upload, FileSpreadsheet, Play, CheckCircle2, AlertCircle, Loader2, Bot, Cpu, Sliders, ListFilter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const EnterpriseCampaignWizard = () => {
  const [agents, setAgents] = useState<any[]>([]);
  const [providers, setProviders] = useState<any[]>([]);
  const [selectedAgent, setSelectedAgent] = useState<string>("");
  const [selectedProvider, setSelectedProvider] = useState<string>("twilio");
  const [campaignName, setCampaignName] = useState<string>("");
  const [rateLimit, setRateLimit] = useState<number>(5);
  const [file, setFile] = useState<File | null>(null);
  const [parsedContacts, setParsedContacts] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Fetch AI Agents
    fetch("http://localhost:5000/agents")
      .then((r) => r.json())
      .then((data) => {
        setAgents(data || []);
        if (data && data.length > 0) setSelectedAgent(data[0].id);
      })
      .catch((e) => console.error("Failed to load agents", e));

    // Fetch Providers from Dynamic Registry
    fetch("http://localhost:5000/providers/available")
      .then((r) => r.json())
      .then((data) => {
        setProviders(data || []);
      })
      .catch((e) => {
        console.warn("Using fallback provider registry data", e);
        setProviders([
          { id: "twilio", name: "TWILIO" },
          { id: "telnyx", name: "TELNYX" },
          { id: "exotel", name: "EXOTEL" },
          { id: "plivo", name: "PLIVO" },
          { id: "wavix", name: "WAVIX" },
          { id: "didlogic", name: "DIDLOGIC" },
        ]);
      });
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selected = e.target.files[0];
      setFile(selected);

      // Parse CSV text for preview & variable mapping
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        if (!text) return;
        const lines = text.split("\n").filter((l) => l.trim().length > 0);
        if (lines.length > 1) {
          const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
          const contacts = [];
          for (let i = 1; i < Math.min(lines.length, 100); i++) {
            const cols = lines[i].split(",").map((c) => c.trim());
            if (cols.length >= 1) {
              const phone = cols[0];
              const name = cols[1] || `Contact ${i}`;
              contacts.push({ phone, name, customVariables: { rawRow: cols.join(" ") } });
            }
          }
          setParsedContacts(contacts);
        }
      };
      reader.readAsText(selected);
    }
  };

  const handleCreateCampaign = async () => {
    if (!campaignName.trim()) {
      setStatusMessage({ type: "error", text: "Please enter a Campaign Name." });
      return;
    }
    if (!selectedAgent) {
      setStatusMessage({ type: "error", text: "Please select an AI Voice Agent." });
      return;
    }
    if (parsedContacts.length === 0) {
      setStatusMessage({ type: "error", text: "Please upload a valid CSV file with contacts." });
      return;
    }

    setLoading(true);
    setStatusMessage(null);

    try {
      const payload = {
        name: campaignName,
        agentId: selectedAgent,
        providerId: selectedProvider,
        rateLimit,
        contacts: parsedContacts,
      };

      const res = await fetch("http://localhost:5000/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error("Failed to create campaign.");

      const campaign = await res.json();

      // Trigger Start Action
      await fetch(`http://localhost:5000/campaigns/${campaign.id}/action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "START" }),
      });

      setStatusMessage({
        type: "success",
        text: `Campaign "${campaign.name}" created & queued successfully via ${selectedProvider.toUpperCase()} Provider!`,
      });

      setFile(null);
      setParsedContacts([]);
      setCampaignName("");
    } catch (err: any) {
      setStatusMessage({ type: "error", text: err.message || "Failed to initiate campaign." });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="border border-border shadow-sm">
      <CardHeader>
        <div className="flex justify-between items-center">
          <div>
            <CardTitle className="text-xl font-bold">New Auto-Dialer Campaign</CardTitle>
            <CardDescription className="text-xs">Configure your target sheet, dynamic provider, and rate limits</CardDescription>
          </div>
          <Badge variant="outline" className="bg-indigo-500/10 text-indigo-500 border-indigo-500/30 font-mono text-[10px]">
            Enterprise Engine
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Campaign Name */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-foreground uppercase tracking-wider">Campaign Title</label>
          <input
            type="text"
            placeholder="e.g., Q3 Customer Feedback Campaign"
            value={campaignName}
            onChange={(e) => setCampaignName(e.target.value)}
            className="w-full px-4 py-2.5 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
          />
        </div>

        {/* Agent & Provider Selection */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-xs font-semibold text-foreground uppercase tracking-wider flex items-center gap-1.5">
              <Bot className="h-4 w-4 text-indigo-500" /> Select AI Agent
            </label>
            <select
              value={selectedAgent}
              onChange={(e) => setSelectedAgent(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
            >
              {agents.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.language})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-foreground uppercase tracking-wider flex items-center gap-1.5">
              <Cpu className="h-4 w-4 text-purple-500" /> SIP Telephony Provider (Dynamic Registry)
            </label>
            <select
              value={selectedProvider}
              onChange={(e) => setSelectedProvider(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg border border-border bg-background text-sm font-semibold text-indigo-500 uppercase focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
            >
              {providers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} {p.id === "twilio" ? "(Default)" : ""}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Rate Limiting */}
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <label className="text-xs font-semibold text-foreground uppercase tracking-wider flex items-center gap-1.5">
              <Sliders className="h-4 w-4 text-emerald-500" /> Parallel Calling Rate Limit
            </label>
            <span className="text-xs font-mono font-bold text-indigo-500">{rateLimit} calls / sec</span>
          </div>
          <input
            type="range"
            min="1"
            max="50"
            value={rateLimit}
            onChange={(e) => setRateLimit(Number(e.target.value))}
            className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-indigo-500"
          />
        </div>

        {/* File Upload Box */}
        <div
          className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${
            file ? "border-indigo-500/50 bg-indigo-500/5" : "border-border hover:border-indigo-500/30 bg-muted/20"
          }`}
          onClick={() => fileInputRef.current?.click()}
        >
          <input ref={fileInputRef} type="file" accept=".csv" className="hidden" onChange={handleFileSelect} />
          {file ? (
            <div className="flex flex-col items-center gap-2">
              <FileSpreadsheet className="h-8 w-8 text-indigo-500" />
              <p className="text-sm font-bold text-foreground">{file.name}</p>
              <Badge variant="secondary" className="text-[10px]">
                {parsedContacts.length} Contacts Parsed
              </Badge>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <Upload className="h-8 w-8 text-muted-foreground" />
              <p className="text-sm font-semibold text-foreground">Click to upload Contact CSV</p>
              <p className="text-xs text-muted-foreground">Expected headers: phone, name, variable1, variable2</p>
            </div>
          )}
        </div>

        {/* Action Button */}
        {statusMessage && (
          <div
            className={`p-3 rounded-lg text-xs font-medium flex items-center gap-2 ${
              statusMessage.type === "success"
                ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
                : "bg-rose-500/10 text-rose-600 border border-rose-500/20"
            }`}
          >
            {statusMessage.type === "success" ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
            {statusMessage.text}
          </div>
        )}

        <Button
          onClick={handleCreateCampaign}
          disabled={loading || parsedContacts.length === 0}
          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2.5 rounded-lg flex items-center justify-center gap-2"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
          Launch Auto-Dialer Campaign
        </Button>
      </CardContent>
    </Card>
  );
};
