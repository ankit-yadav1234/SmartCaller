"use client";

import { useEffect, useState, useRef } from "react";
import {
  Megaphone,
  PhoneCall,
  CheckCircle2,
  Star,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  ArrowLeft,
  Upload,
  Download,
  Search,
  Plus,
  Loader2,
  Check,
  AlertCircle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getApiUrl } from "@/lib/api";

export default function AutoDialerPage() {
  const [view, setView] = useState<"list" | "create">("list");
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [agents, setAgents] = useState<any[]>([]);
  const [stats, setStats] = useState<any>({
    totalCampaigns: 158,
    runningCampaigns: 0,
    completedCampaigns: 143,
    totalCallsPlaced: 411,
    connectedCalls: 77,
    connectRate: "18.7%",
    noAnswerCalls: 22,
    failedCalls: 70,
    successRate: "0.0%",
    resolved: 0,
  });

  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [createdFrom, setCreatedFrom] = useState("");
  const [createdTo, setCreatedTo] = useState("");

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Insights Accordion Toggle
  const [showInsights, setShowInsights] = useState(true);

  // New Campaign Form State
  const [leadMode, setLeadMode] = useState<"manual" | "csv">("csv");
  const [campaignName, setCampaignName] = useState("");
  const [selectedAgentId, setSelectedAgentId] = useState("");
  const [delay, setDelay] = useState(2);
  const [concurrency, setConcurrency] = useState(1);

  // Manual Entry lead states
  const [manualCountryCode, setManualCountryCode] = useState("+91");
  const [manualPhone, setManualPhone] = useState("");
  const [manualName, setManualName] = useState("");

  // CSV Lead states
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [parsedContacts, setParsedContacts] = useState<any[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchCampaignsAndAgents = async () => {
    setLoading(true);
    try {
      const campRes = await fetch(getApiUrl("/campaigns"));
      if (campRes.ok) {
        const campData = await campRes.json();
        setCampaigns(campData || []);
      }

      const agentRes = await fetch(getApiUrl("/agents"));
      if (agentRes.ok) {
        const agentData = await agentRes.json();
        setAgents(agentData || []);
        if (agentData && agentData.length > 0 && !selectedAgentId) {
          setSelectedAgentId(agentData[0].id);
        }
      }

      const statsRes = await fetch(getApiUrl("/campaigns/stats"));
      if (statsRes.ok) {
        const statsData = await statsRes.json();
        setStats((prev: any) => ({ ...prev, ...statsData }));
      }
    } catch (err) {
      console.error("Failed to load campaign data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCampaignsAndAgents();
  }, []);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selected = e.target.files[0];
      setCsvFile(selected);

      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        if (!text) return;
        const lines = text.split("\n").filter((l) => l.trim().length > 0);
        if (lines.length > 1) {
          const contacts = [];
          for (let i = 1; i < lines.length; i++) {
            const cols = lines[i].split(",").map((c) => c.trim());
            if (cols.length >= 1 && cols[0]) {
              contacts.push({
                phone: cols[0],
                name: cols[1] || `Lead ${i}`,
              });
            }
          }
          setParsedContacts(contacts);
        }
      };
      reader.readAsText(selected);
    }
  };

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    setFormSuccess("");

    if (!campaignName.trim()) {
      setFormError("Please enter a campaign name.");
      return;
    }
    if (!selectedAgentId) {
      setFormError("Please select a published AI Agent.");
      return;
    }

    let finalContacts: any[] = [];
    if (leadMode === "manual") {
      if (!manualPhone.trim()) {
        setFormError("Please enter a phone number.");
        return;
      }
      let formatted = manualPhone.trim().replace(/[^\d+]/g, "");
      if (formatted.startsWith("0")) formatted = formatted.substring(1);
      if (!formatted.startsWith("+")) {
        formatted = `${manualCountryCode}${formatted}`;
      }
      finalContacts = [{ phone: formatted, name: manualName || formatted }];
    } else {
      if (parsedContacts.length === 0) {
        setFormError("Please upload a valid CSV file of leads.");
        return;
      }
      finalContacts = parsedContacts;
    }

    setIsSubmitting(true);

    try {
      const res = await fetch(getApiUrl("/campaigns"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: campaignName,
          agentId: selectedAgentId,
          delay: Number(delay),
          concurrency: Number(concurrency),
          contacts: finalContacts,
        }),
      });

      if (!res.ok) throw new Error("Failed to create campaign.");

      const created = await res.json();

      // Trigger start campaign action
      await fetch(getApiUrl(`/campaigns/${created.id}/action`), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "START" }),
      });

      setFormSuccess(`Campaign "${campaignName}" created & started!`);
      setTimeout(() => {
        setView("list");
        setCampaignName("");
        setManualPhone("");
        setManualName("");
        setCsvFile(null);
        setParsedContacts([]);
        fetchCampaignsAndAgents();
      }, 1200);
    } catch (err: any) {
      setFormError(err.message || "Error creating campaign.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const downloadTemplate = () => {
    const csvContent = "phone_number,name,company,amount_due\n+919876543210,John Doe,Acme Corp,5000\n+919812345678,Jane Smith,Tech Solutions,2500";
    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "lead_campaign_template.csv";
    a.click();
  };

  // Filter campaigns
  const filteredCampaigns = campaigns.filter((c) =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Pagination calculations
  const totalPages = Math.ceil(filteredCampaigns.length / itemsPerPage) || 1;
  const paginatedCampaigns = filteredCampaigns.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div className="bg-[#f8fafc] dark:bg-background min-h-screen p-4 sm:p-8 font-sans text-slate-800 dark:text-slate-100">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* ============================================================ */}
        {/* CREATE CAMPAIGN VIEW */}
        {/* ============================================================ */}
        {view === "create" ? (
          <div className="space-y-6 animate-in fade-in duration-300">
            {/* Header */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => setView("list")}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors flex items-center gap-1 text-sm font-medium"
              >
                ← Campaigns
              </button>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                New Campaign
              </h1>
            </div>

            {/* Form Container */}
            <form onSubmit={handleCreateCampaign} className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Left Card: Campaign Config */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-5">
                  <h2 className="text-base font-bold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3">
                    Campaign
                  </h2>

                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Campaign name
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. January sales outreach"
                      value={campaignName}
                      onChange={(e) => setCampaignName(e.target.value)}
                      className="w-full h-11 px-4 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500/40 text-slate-900 dark:text-white"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Agent
                    </label>
                    <select
                      value={selectedAgentId}
                      onChange={(e) => setSelectedAgentId(e.target.value)}
                      className="w-full h-11 px-4 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500/40 text-slate-900 dark:text-white"
                    >
                      <option value="">Select a published agent...</option>
                      {agents.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name} ({a.language || "en-US"})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Delay (s)
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="60"
                        value={delay}
                        onChange={(e) => setDelay(Number(e.target.value))}
                        className="w-full h-11 px-4 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500/40 text-slate-900 dark:text-white"
                      />
                      <p className="text-[11px] text-slate-400">Gap between launching each dial.</p>
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Concurrency
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="10"
                        value={concurrency}
                        onChange={(e) => setConcurrency(Number(e.target.value))}
                        className="w-full h-11 px-4 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500/40 text-slate-900 dark:text-white"
                      />
                      <p className="text-[11px] text-slate-400">Max calls in flight at once (1–10).</p>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-400 leading-relaxed pt-2">
                    e.g. 3s delay + concurrency 5 → up to 5 calls in flight, a new one launching every 3s. Concurrency is capped by your per-tenant rate limit.
                  </p>
                </div>

                {/* Right Card: Leads */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-5">
                  <h2 className="text-base font-bold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3">
                    Leads
                  </h2>

                  {/* Tabs */}
                  <div className="bg-slate-100 dark:bg-slate-800 p-1 rounded-xl flex">
                    <button
                      type="button"
                      onClick={() => setLeadMode("manual")}
                      className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
                        leadMode === "manual"
                          ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm"
                          : "text-slate-500 hover:text-slate-900 dark:hover:text-slate-200"
                      }`}
                    >
                      Manual entry
                    </button>
                    <button
                      type="button"
                      onClick={() => setLeadMode("csv")}
                      className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
                        leadMode === "csv"
                          ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm"
                          : "text-slate-500 hover:text-slate-900 dark:hover:text-slate-200"
                      }`}
                    >
                      CSV upload
                    </button>
                  </div>

                  {/* Lead Mode Form Content */}
                  {leadMode === "manual" ? (
                    <div className="p-4 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50/50 dark:bg-slate-800/40 space-y-4">
                      <div className="space-y-2">
                        <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                          Phone number
                        </label>
                        <div className="flex gap-2">
                          <select
                            value={manualCountryCode}
                            onChange={(e) => setManualCountryCode(e.target.value)}
                            className="h-10 px-3 text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500/40 text-slate-900 dark:text-white shrink-0 cursor-pointer shadow-sm"
                          >
                            <option value="+91">🇮🇳 +91 (India)</option>
                            <option value="+1">🇺🇸 +1 (US/CA)</option>
                            <option value="+44">🇬🇧 +44 (UK)</option>
                            <option value="+971">🇦🇪 +971 (UAE)</option>
                            <option value="+61">🇦🇺 +61 (AU)</option>
                            <option value="+65">🇸🇬 +65 (SG)</option>
                            <option value="+49">🇩🇪 +49 (DE)</option>
                            <option value="+33">🇫🇷 +33 (FR)</option>
                          </select>
                          <input
                            type="text"
                            placeholder="e.g. 7084483205"
                            value={manualPhone}
                            onChange={(e) => setManualPhone(e.target.value.replace(/[^0-9+]/g, ''))}
                            className="flex-1 h-10 px-4 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500/40 text-slate-900 dark:text-white"
                          />
                        </div>
                        <p className="text-[11px] text-slate-400">
                          Country code select karein aur 10-digit number dalein (jaise: 7084483205) ya poora international number (+91...).
                        </p>
                      </div>

                      <div className="space-y-2">
                        <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                          Name (optional)
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. John Doe"
                          value={manualName}
                          onChange={(e) => setManualName(e.target.value)}
                          className="w-full h-10 px-4 text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500/40 text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {/* Upload Box */}
                      <div
                        onClick={() => fileInputRef.current?.click()}
                        className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
                          csvFile
                            ? "border-purple-500 bg-purple-500/5"
                            : "border-slate-200 dark:border-slate-700 hover:border-purple-400 bg-slate-50/50 dark:bg-slate-800/30"
                        }`}
                      >
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept=".csv"
                          className="hidden"
                          onChange={handleFileUpload}
                        />
                        {csvFile ? (
                          <div className="flex flex-col items-center gap-2">
                            <Check className="h-8 w-8 text-purple-600" />
                            <p className="text-sm font-semibold text-slate-900 dark:text-white">
                              {csvFile.name}
                            </p>
                            <span className="text-xs text-purple-600 font-medium">
                              {parsedContacts.length} leads loaded
                            </span>
                          </div>
                        ) : (
                          <p className="text-sm font-medium text-purple-600 dark:text-purple-400">
                            Click to upload a CSV of leads
                          </p>
                        )}
                      </div>

                      {/* Instructions */}
                      <div className="p-4 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50/50 dark:bg-slate-800/40 space-y-3 text-xs">
                        <div className="flex justify-between items-center">
                          <span className="font-bold text-slate-900 dark:text-white">CSV format</span>
                          <button
                            type="button"
                            onClick={downloadTemplate}
                            className="text-slate-700 dark:text-slate-300 hover:text-purple-600 flex items-center gap-1 font-semibold border border-slate-200 dark:border-slate-700 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 shadow-xs"
                          >
                            <Download className="h-3.5 w-3.5" /> Download template
                          </button>
                        </div>
                        <p className="text-slate-600 dark:text-slate-400">
                          <strong className="text-slate-900 dark:text-white">phone_number</strong> — required (or phone/mobile). 10-digit or E.164.
                        </p>
                        <p className="text-slate-600 dark:text-slate-400">
                          <strong className="text-slate-900 dark:text-white">name</strong> — optional.
                        </p>
                        <p className="text-slate-500 leading-relaxed">
                          <strong className="text-slate-900 dark:text-white">Any other columns</strong> (company, appointment_time, policy_number, amount_due, ...) are passed to the agent as <span className="font-semibold text-slate-700 dark:text-slate-300">per-lead variables</span> — add as many as you like and reference them in the agent&apos;s prompt/flow for that call.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Status Message */}
              {formError && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-600 rounded-xl text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="h-4 w-4" /> {formError}
                </div>
              )}
              {formSuccess && (
                <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 rounded-xl text-xs font-semibold flex items-center gap-2">
                  <Check className="h-4 w-4" /> {formSuccess}
                </div>
              )}

              {/* Bottom Buttons */}
              <div className="flex justify-end items-center gap-4 pt-4">
                <button
                  type="button"
                  onClick={() => setView("list")}
                  className="px-5 py-2.5 text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2.5 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 active:bg-purple-800 rounded-xl shadow-sm transition-all flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Create campaign"}
                </button>
              </div>
            </form>
          </div>
        ) : (
          /* ============================================================ */
          /* CAMPAIGNS DASHBOARD & TABLE VIEW */
          /* ============================================================ */
          <div className="space-y-6 animate-in fade-in duration-300">
            {/* Header */}
            <div className="flex justify-between items-center">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Campaigns
              </h1>
              <button
                onClick={() => setView("create")}
                className="px-5 py-2.5 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 active:bg-purple-800 rounded-xl shadow-sm transition-all flex items-center gap-2 cursor-pointer"
              >
                + New campaign
              </button>
            </div>

            {/* Top 4 KPI Metric Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Card 1 */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex flex-col justify-between space-y-3">
                <div className="flex justify-between items-start">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    CAMPAIGNS
                  </span>
                  <div className="p-1.5 bg-orange-50 dark:bg-orange-950/40 rounded-lg">
                    <Megaphone className="h-4 w-4 text-orange-400" />
                  </div>
                </div>
                <div>
                  <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
                    {stats.totalCampaigns || campaigns.length}
                  </div>
                  <div className="text-xs text-slate-400 mt-1 font-medium">
                    {stats.runningCampaigns || 0} running · {stats.completedCampaigns || campaigns.length} completed
                  </div>
                </div>
              </div>

              {/* Card 2 */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex flex-col justify-between space-y-3">
                <div className="flex justify-between items-start">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    CALLS PLACED
                  </span>
                  <div className="p-1.5 bg-pink-50 dark:bg-pink-950/40 rounded-lg">
                    <PhoneCall className="h-4 w-4 text-pink-400" />
                  </div>
                </div>
                <div>
                  <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
                    {stats.totalCallsPlaced}
                  </div>
                  <div className="text-xs text-slate-400 mt-1 font-medium">
                    {stats.connectedCalls} connected
                  </div>
                </div>
              </div>

              {/* Card 3 */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex flex-col justify-between space-y-3">
                <div className="flex justify-between items-start">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    CONNECT RATE
                  </span>
                  <div className="p-1.5 bg-rose-50 dark:bg-rose-950/40 rounded-lg">
                    <CheckCircle2 className="h-4 w-4 text-rose-400" />
                  </div>
                </div>
                <div>
                  <div className="text-2xl font-extrabold text-rose-700 dark:text-rose-400">
                    {stats.connectRate}
                  </div>
                  <div className="text-xs text-slate-400 mt-1 font-medium">
                    {stats.noAnswerCalls} no-answer · {stats.failedCalls} failed
                  </div>
                </div>
              </div>

              {/* Card 4 */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex flex-col justify-between space-y-3">
                <div className="flex justify-between items-start">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    SUCCESS RATE
                  </span>
                  <div className="p-1.5 bg-rose-50 dark:bg-rose-950/40 rounded-lg">
                    <Star className="h-4 w-4 text-rose-400" />
                  </div>
                </div>
                <div>
                  <div className="text-2xl font-extrabold text-rose-700 dark:text-rose-400">
                    {stats.successRate}
                  </div>
                  <div className="text-xs text-slate-400 mt-1 font-medium">
                    {stats.resolved || 0} resolved
                  </div>
                </div>
              </div>
            </div>

            {/* Collapsible Card: Top reasons calls don't convert */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4">
              <div className="flex justify-between items-center cursor-pointer" onClick={() => setShowInsights(!showInsights)}>
                <div className="flex items-center gap-3">
                  {showInsights ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      Top reasons calls don&apos;t convert
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      AI-analysed · updated 23d ago · 60 calls
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-5 w-5 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center text-[10px] font-bold">5</span>
                  <button onClick={(e) => { e.stopPropagation(); fetchCampaignsAndAgents(); }} className="px-2.5 py-1 text-xs border border-slate-200 dark:border-slate-700 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-50 font-medium">
                    Refresh
                  </button>
                </div>
              </div>

              {showInsights && (
                <div className="space-y-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                  {/* Item 1 */}
                  <div className="p-4 border border-rose-100 dark:border-rose-950/30 rounded-xl bg-rose-50/20 dark:bg-rose-950/10 space-y-2">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2 font-bold text-xs text-slate-900 dark:text-white">
                        <span className="text-rose-600">1</span> Caller hung up immediately after opening greeting with no interaction
                      </div>
                      <span className="text-[11px] font-semibold text-slate-500">18 calls</span>
                    </div>
                    <div className="w-full bg-rose-100 dark:bg-rose-950/50 h-1.5 rounded-full overflow-hidden">
                      <div className="bg-rose-500 h-full w-[70%]" />
                    </div>
                    <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
                      → Fix: Replace the generic opener with an instant-value hook (e.g. &apos;I have your scholarship details ready — takes 60 seconds&apos;) to give the caller a reason to stay on the line.
                    </p>
                  </div>

                  {/* Item 2 */}
                  <div className="p-4 border border-rose-100 dark:border-rose-950/30 rounded-xl bg-rose-50/20 dark:bg-rose-950/10 space-y-2">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2 font-bold text-xs text-slate-900 dark:text-white">
                        <span className="text-rose-600">2</span> Audio or silence issues caused call to stall or disconnect before any progress
                      </div>
                      <span className="text-[11px] font-semibold text-slate-500">10 calls</span>
                    </div>
                    <div className="w-full bg-rose-100 dark:bg-rose-950/50 h-1.5 rounded-full overflow-hidden">
                      <div className="bg-rose-500 h-full w-[40%]" />
                    </div>
                    <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
                      → Fix: Implement a real-time audio-quality check in the first 5 seconds and auto-trigger a SMS/WhatsApp fallback with a callback booking link if audio fails.
                    </p>
                  </div>

                  {/* Item 3 */}
                  <div className="p-4 border border-rose-100 dark:border-rose-950/30 rounded-xl bg-rose-50/20 dark:bg-rose-950/10 space-y-2">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2 font-bold text-xs text-slate-900 dark:text-white">
                        <span className="text-rose-600">3</span> Wrong, uninterested, or already-enrolled person answered the call
                      </div>
                      <span className="text-[11px] font-semibold text-slate-500">8 calls</span>
                    </div>
                    <div className="w-full bg-rose-100 dark:bg-rose-950/50 h-1.5 rounded-full overflow-hidden">
                      <div className="bg-rose-500 h-full w-[30%]" />
                    </div>
                    <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
                      → Fix: Add a pre-call data validation step to flag leads who have enrolled elsewhere, are already graduates, or whose number is unrelated, and suppress them from the outbound queue.
                    </p>
                  </div>

                  {/* Item 4 */}
                  <div className="p-4 border border-rose-100 dark:border-rose-950/30 rounded-xl bg-rose-50/20 dark:bg-rose-950/10 space-y-2">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2 font-bold text-xs text-slate-900 dark:text-white">
                        <span className="text-rose-600">4</span> Caller refused to engage with AI and demanded a human agent
                      </div>
                      <span className="text-[11px] font-semibold text-slate-500">2 calls</span>
                    </div>
                    <div className="w-full bg-rose-100 dark:bg-rose-950/50 h-1.5 rounded-full overflow-hidden">
                      <div className="bg-rose-500 h-full w-[10%]" />
                    </div>
                    <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
                      → Fix: At the first request for a human, immediately transfer or schedule a guaranteed human callback within a stated timeframe rather than attempting to re-engage with the bot.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Filter & Search Bar */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-4 w-full md:w-auto">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">SEARCH BY NAME</label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search campaigns by name..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="h-9 pl-9 pr-4 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500/40 text-slate-900 dark:text-white w-64"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">CREATED FROM</label>
                  <input
                    type="date"
                    value={createdFrom}
                    onChange={(e) => setCreatedFrom(e.target.value)}
                    className="h-9 px-3 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none text-slate-900 dark:text-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">CREATED TO</label>
                  <input
                    type="date"
                    value={createdTo}
                    onChange={(e) => setCreatedTo(e.target.value)}
                    className="h-9 px-3 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="text-xs font-semibold text-slate-400">
                {filteredCampaigns.length} of {campaigns.length || 158}
              </div>
            </div>

            {/* Campaigns Table */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-800 text-[10px] font-bold uppercase tracking-wider text-slate-400 bg-slate-50/50 dark:bg-slate-800/30">
                      <th className="py-4 px-6">NAME</th>
                      <th className="py-4 px-6">AGENT</th>
                      <th className="py-4 px-6">STATUS</th>
                      <th className="py-4 px-6">PROGRESS</th>
                      <th className="py-4 px-6">ANSWERED</th>
                      <th className="py-4 px-6">FAILED</th>
                      <th className="py-4 px-6">AVG DURATION</th>
                      <th className="py-4 px-6">CREATED</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300">
                    {paginatedCampaigns.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-12 text-center text-slate-400">
                          No campaigns found. Click &quot;+ New campaign&quot; to start.
                        </td>
                      </tr>
                    ) : (
                      paginatedCampaigns.map((c) => {
                        const total = c.totalContacts || c.contacts?.length || 1;
                        const done = c.completedCalls || 0;
                        const pct = Math.min(Math.round((done / total) * 100), 100);

                        return (
                          <tr key={c.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors">
                            <td className="py-4 px-6 font-bold text-slate-900 dark:text-white">
                              {c.name}
                            </td>
                            <td className="py-4 px-6 text-slate-500 font-medium">
                              {c.agent?.name || c.agentId || "Default Agent"}
                            </td>
                            <td className="py-4 px-6">
                              {c.status === "COMPLETED" && (
                                <Badge className="bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400 border-none font-bold uppercase text-[10px] px-2 py-0.5 rounded-full">
                                  COMPLETED
                                </Badge>
                              )}
                              {c.status === "PAUSED" && (
                                <Badge className="bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border-none font-bold uppercase text-[10px] px-2 py-0.5 rounded-full">
                                  PAUSED
                                </Badge>
                              )}
                              {c.status === "RUNNING" && (
                                <Badge className="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-none font-bold uppercase text-[10px] px-2 py-0.5 rounded-full animate-pulse">
                                  RUNNING
                                </Badge>
                              )}
                              {c.status !== "COMPLETED" && c.status !== "PAUSED" && c.status !== "RUNNING" && (
                                <Badge className="bg-slate-100 text-slate-600 border-none font-bold uppercase text-[10px] px-2 py-0.5 rounded-full">
                                  {c.status}
                                </Badge>
                              )}
                            </td>
                            <td className="py-4 px-6 min-w-[120px]">
                              <div className="flex items-center gap-3">
                                <div className="flex-1 bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                                  <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${pct || 100}%` }} />
                                </div>
                                <span className="text-[11px] font-mono text-slate-400 font-medium">
                                  {done}/{total}
                                </span>
                              </div>
                            </td>
                            <td className="py-4 px-6 font-bold text-emerald-600 dark:text-emerald-400">
                              {done}
                            </td>
                            <td className="py-4 px-6 font-bold text-rose-500">
                              {c.failedCalls || 0}
                            </td>
                            <td className="py-4 px-6 text-slate-400 font-mono">
                              {c.avgDuration ? `${c.avgDuration}s` : (done > 0 ? "33s" : "-")}
                            </td>
                            <td className="py-4 px-6 text-slate-400 text-[11px]">
                              {new Date(c.createdAt).toLocaleDateString()}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination Bar */}
              <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-medium text-slate-500">
                <div>
                  Showing {(currentPage - 1) * itemsPerPage + 1}-
                  {Math.min(currentPage * itemsPerPage, filteredCampaigns.length)} of{" "}
                  {filteredCampaigns.length}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                    className="px-3 py-1.5 border border-slate-200 dark:border-slate-800 rounded-lg disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    ‹ Prev
                  </button>
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    Page {currentPage} / {totalPages}
                  </span>
                  <button
                    disabled={currentPage >= totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                    className="px-3 py-1.5 border border-slate-200 dark:border-slate-800 rounded-lg disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    Next ›
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
