"use client";

import { useState, useEffect } from "react";
import {
  Plus,
  Search,
  RefreshCw,
  Trash2,
  AlertCircle,
  PhoneCall,
  CheckCircle2,
  Globe,
  Radio,
  Server,
  Sparkles,
  Zap,
  Phone,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { getApiUrl } from "@/lib/api";

export default function PhoneNumbersPage() {
  const [phoneNumbers, setPhoneNumbers] = useState<any[]>([]);
  const [providers, setProviders] = useState<any[]>([]);
  const [agents, setAgents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProviderFilter, setSelectedProviderFilter] = useState("ALL");
  const [isSyncingTwilio, setIsSyncingTwilio] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Dialog States
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [isAvailableOpen, setIsAvailableOpen] = useState(false);
  const [isAddProviderOpen, setIsAddProviderOpen] = useState(false);

  // Form states for registering new number
  const [newNumber, setNewNumber] = useState("");
  const [friendlyName, setFriendlyName] = useState("");
  const [numberType, setNumberType] = useState("INBOUND");
  const [selectedProviderId, setSelectedProviderId] = useState("");
  const [selectedAgentId, setSelectedAgentId] = useState("");
  const [videoSdkGatewayId, setVideoSdkGatewayId] = useState("");
  const [formError, setFormError] = useState("");

  // Form states for new Telephony Provider
  const [newProvName, setNewProvName] = useState("");
  const [newProvType, setNewProvType] = useState("TWILIO");
  const [newProvAccountSid, setNewProvAccountSid] = useState("");
  const [newProvAuthToken, setNewProvAuthToken] = useState("");
  const [providerFormError, setProviderFormError] = useState("");

  // Available Numbers State
  const [availableNumbers, setAvailableNumbers] = useState<any[]>([]);
  const [availableLoading, setAvailableLoading] = useState(false);
  const [availableCountry, setAvailableCountry] = useState("US");

  const fetchData = async () => {
    setLoading(true);
    try {
      const numRes = await fetch(getApiUrl("/phone-numbers"));
      if (numRes.ok) {
        const numData = await numRes.json();
        setPhoneNumbers(numData);
      }
      const provRes = await fetch(getApiUrl("/providers"));
      if (provRes.ok) {
        const provData = await provRes.json();
        setProviders(provData);
      }
      const agentRes = await fetch(getApiUrl("/agents"));
      if (agentRes.ok) {
        const agentData = await agentRes.json();
        setAgents(agentData);
      }
    } catch (err) {
      console.error("Error loading phone numbers dashboard:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Fetch Available Numbers from Backend API
  const fetchAvailableNumbers = async (countryCode = "US") => {
    setAvailableLoading(true);
    try {
      const res = await fetch(getApiUrl(`/phone-numbers/available?country=${countryCode}`));
      if (res.ok) {
        const data = await res.json();
        setAvailableNumbers(data.numbers || []);
      }
    } catch (err) {
      console.error("Failed to load available numbers:", err);
    } finally {
      setAvailableLoading(false);
    }
  };

  const handleOpenAvailableNumbers = () => {
    setIsAvailableOpen(true);
    fetchAvailableNumbers(availableCountry);
  };

  // Sync numbers directly with Twilio account
  const handleSyncTwilio = async () => {
    setIsSyncingTwilio(true);
    setStatusMessage(null);
    try {
      const res = await fetch(getApiUrl("/phone-numbers/sync-twilio"));
      const data = await res.json();
      if (res.ok) {
        setStatusMessage({ type: "success", text: data.message || "Twilio numbers synchronized!" });
        fetchData();
      } else {
        setStatusMessage({ type: "error", text: data.error || "Failed to sync Twilio numbers." });
      }
    } catch (err) {
      console.error(err);
      setStatusMessage({ type: "error", text: "Network error syncing Twilio numbers." });
    } finally {
      setIsSyncingTwilio(false);
    }
  };

  // Register / Buy new number submit
  const handleRegisterNumber = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (!newNumber || !friendlyName || !selectedProviderId) {
      setFormError("Phone number, friendly name, and telephony provider are required.");
      return;
    }

    try {
      const res = await fetch(getApiUrl("/phone-numbers"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          number: newNumber,
          friendlyName,
          type: numberType,
          providerId: selectedProviderId,
          agentId: selectedAgentId || null,
          videoSdkGatewayId: videoSdkGatewayId || null,
        }),
      });

      if (res.ok) {
        setIsRegisterOpen(false);
        setNewNumber("");
        setFriendlyName("");
        setNumberType("INBOUND");
        setSelectedProviderId("");
        setSelectedAgentId("");
        setVideoSdkGatewayId("");
        setStatusMessage({ type: "success", text: "Phone number registered successfully!" });
        fetchData();
      } else {
        const errorData = await res.json();
        setFormError(errorData.error || "Failed to register phone number.");
      }
    } catch (err) {
      console.error(err);
      setFormError("Network error occurred.");
    }
  };

  // Claim Available Number from modal
  const handleClaimAvailableNumber = async (availNum: any) => {
    // Find or pick default provider
    const targetProv =
      providers.find((p) => p.type.toLowerCase() === availNum.provider.toLowerCase()) ||
      providers[0];

    if (!targetProv) {
      alert("Please add a Telephony Provider first!");
      return;
    }

    try {
      const res = await fetch(getApiUrl("/phone-numbers"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          number: availNum.number,
          friendlyName: availNum.locality ? `${availNum.provider} ${availNum.locality}` : availNum.friendlyName,
          type: "INBOUND",
          providerId: targetProv.id,
          agentId: agents.length > 0 ? agents[0].id : null,
          videoSdkGatewayId: null,
        }),
      });

      if (res.ok) {
        setIsAvailableOpen(false);
        setStatusMessage({ type: "success", text: `Imported ${availNum.number} from ${availNum.provider}!` });
        fetchData();
      } else {
        const errData = await res.json();
        alert(errData.error || "Failed to claim number");
      }
    } catch (err) {
      console.error(err);
      alert("Error importing number.");
    }
  };

  // Add new Telephony Provider submit
  const handleCreateProvider = async (e: React.FormEvent) => {
    e.preventDefault();
    setProviderFormError("");

    if (!newProvName || !newProvType) {
      setProviderFormError("Provider name and type are required.");
      return;
    }

    try {
      const res = await fetch(getApiUrl("/providers"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newProvName,
          type: newProvType,
          credentials: {
            accountSid: newProvAccountSid,
            authToken: newProvAuthToken,
          },
          isActive: true,
        }),
      });

      if (res.ok) {
        setIsAddProviderOpen(false);
        setNewProvName("");
        setNewProvType("TWILIO");
        setNewProvAccountSid("");
        setNewProvAuthToken("");
        setStatusMessage({ type: "success", text: "New Telephony Provider added!" });
        fetchData();
      } else {
        const errData = await res.json();
        setProviderFormError(errData.error || "Failed to add provider.");
      }
    } catch (err) {
      console.error(err);
      setProviderFormError("Network error adding provider.");
    }
  };

  // Update Agent Link
  const handleUpdateAgentLink = async (numberId: string, agentId: string) => {
    try {
      const numberToUpdate = phoneNumbers.find((n) => n.id === numberId);
      if (!numberToUpdate) return;

      const res = await fetch(getApiUrl(`/phone-numbers/${numberId}`), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...numberToUpdate,
          agentId: agentId || null,
        }),
      });

      if (res.ok) {
        fetchData();
      }
    } catch (err) {
      console.error("Failed to update agent link:", err);
    }
  };

  // Update Number Type (Inbound/Outbound)
  const handleUpdateNumberType = async (numberId: string, type: string) => {
    try {
      const numberToUpdate = phoneNumbers.find((n) => n.id === numberId);
      if (!numberToUpdate) return;

      const res = await fetch(getApiUrl(`/phone-numbers/${numberId}`), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...numberToUpdate,
          type,
        }),
      });

      if (res.ok) {
        fetchData();
      }
    } catch (err) {
      console.error("Failed to update number type:", err);
    }
  };

  // Delete / Release Number
  const handleDeleteNumber = async (id: string) => {
    if (!confirm("Are you sure you want to delete/release this phone number assignment?")) return;

    try {
      const res = await fetch(getApiUrl(`/phone-numbers/${id}`), {
        method: "DELETE",
      });
      if (res.ok) {
        setStatusMessage({ type: "success", text: "Phone number assignment removed." });
        fetchData();
      }
    } catch (err) {
      console.error("Failed to delete phone number:", err);
    }
  };

  // Filtered Numbers List
  const filteredNumbers = phoneNumbers.filter((n) => {
    const matchesSearch =
      n.number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      n.friendlyName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (n.agent?.name || "").toLowerCase().includes(searchQuery.toLowerCase());

    const matchesProvider =
      selectedProviderFilter === "ALL" ||
      (n.provider?.type || "").toUpperCase() === selectedProviderFilter.toUpperCase();

    return matchesSearch && matchesProvider;
  });

  // Date Formatter helper
  const formatDate = (dateStr: string) => {
    if (!dateStr) return "N/A";
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  // Provider Badge Renderer
  const renderProviderBadge = (provider: any) => {
    const pName = provider?.name || "Twilio";
    const pType = (provider?.type || "TWILIO").toUpperCase();

    let badgeClass = "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20";
    if (pType === "TWILIO") {
      badgeClass = "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20";
    } else if (pType === "PLIVO") {
      badgeClass = "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20";
    } else if (pType === "TELNYX") {
      badgeClass = "bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/20";
    } else if (pType === "EXOTEL") {
      badgeClass = "bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20";
    }

    return (
      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-semibold ${badgeClass}`}>
        <Server className="h-3 w-3" />
        {pName}
      </span>
    );
  };

  // Number Type Badge Renderer
  const renderNumberTypeBadge = (type: string) => {
    const t = (type || "INBOUND").toUpperCase();
    if (t === "OUTBOUND") {
      return (
        <span className="px-3 py-1 rounded-full bg-purple-500/15 text-purple-600 dark:bg-purple-500/25 dark:text-purple-300 text-xs font-medium border border-purple-500/20">
          Outbound
        </span>
      );
    }
    if (t === "BOTH") {
      return (
        <span className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-600 dark:bg-emerald-500/25 dark:text-emerald-300 text-xs font-medium border border-emerald-500/20">
          In & Out
        </span>
      );
    }
    return (
      <span className="px-3 py-1 rounded-full bg-blue-500/15 text-blue-600 dark:bg-blue-500/25 dark:text-blue-300 text-xs font-medium border border-blue-500/20">
        Inbound
      </span>
    );
  };

  return (
    <div className="p-4 md:p-8 lg:p-10 max-w-7xl mx-auto space-y-6 pb-20 bg-background text-foreground transition-colors duration-300">
      {/* Alert Banner */}
      {statusMessage && (
        <div
          className={`p-4 rounded-xl border flex items-center justify-between text-xs font-medium ${
            statusMessage.type === "success"
              ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400"
              : "bg-rose-500/10 border-rose-500/20 text-rose-600 dark:text-rose-400"
          }`}
        >
          <div className="flex items-center gap-2">
            {statusMessage.type === "success" ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
            <span>{statusMessage.text}</span>
          </div>
          <button onClick={() => setStatusMessage(null)} className="text-muted-foreground hover:text-foreground">
            ✕
          </button>
        </div>
      )}

      {/* Header matching requested visual layout */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-2 border-b border-border">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-2">
            Your Numbers
          </h1>
          <p className="text-muted-foreground text-sm font-medium">Manage your phone number assignments</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Available Numbers Button */}
          <Button
            variant="outline"
            onClick={handleOpenAvailableNumbers}
            className="border-sky-500/40 text-sky-600 dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-950/40 font-semibold rounded-lg h-10 px-4 text-xs cursor-pointer gap-2"
          >
            <PhoneCall className="h-4 w-4 text-sky-500" />
            Available Numbers
          </Button>

          {/* Buy / Register Number Button */}
          <Dialog open={isRegisterOpen} onOpenChange={setIsRegisterOpen}>
            <DialogTrigger asChild>
              <Button className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg h-10 px-4 text-xs cursor-pointer gap-2 shadow-sm">
                <Plus className="h-4 w-4" /> Buy Number
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md bg-card text-card-foreground border border-border shadow-xl">
              <DialogHeader>
                <DialogTitle className="text-foreground text-lg font-bold flex items-center gap-2">
                  <Phone className="h-5 w-5 text-emerald-500" />
                  Register / Purchase Phone Number
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  Connect a phone number from Twilio, Plivo, Telnyx, or Exotel to an AI agent.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleRegisterNumber} className="space-y-4 pt-2 text-xs">
                {formError && (
                  <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-lg flex items-center gap-2 text-rose-500 text-xs font-medium">
                    <AlertCircle className="h-4 w-4" />
                    <span>{formError}</span>
                  </div>
                )}
                <div className="space-y-1.5">
                  <label className="font-semibold text-muted-foreground">Phone Number (E.164 format)</label>
                  <Input
                    value={newNumber}
                    onChange={(e) => setNewNumber(e.target.value)}
                    placeholder="+918044319120"
                    className="bg-transparent border-input text-foreground h-10 rounded-lg font-mono"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="font-semibold text-muted-foreground font-mono">Friendly Label Name</label>
                  <Input
                    value={friendlyName}
                    onChange={(e) => setFriendlyName(e.target.value)}
                    placeholder="Dhanteras Sales Line"
                    className="bg-transparent border-input text-foreground h-10 rounded-lg"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="font-semibold text-muted-foreground">Number Type</label>
                    <select
                      value={numberType}
                      onChange={(e) => setNumberType(e.target.value)}
                      className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:outline-none"
                    >
                      <option value="INBOUND">Inbound</option>
                      <option value="OUTBOUND">Outbound</option>
                      <option value="BOTH">Inbound & Outbound</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="font-semibold text-muted-foreground">Telephony Provider</label>
                    <select
                      value={selectedProviderId}
                      onChange={(e) => setSelectedProviderId(e.target.value)}
                      className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:outline-none"
                    >
                      <option value="">Select Provider</option>
                      {providers.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.type})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="font-semibold text-muted-foreground">Linked AI Agent</label>
                  <select
                    value={selectedAgentId}
                    onChange={(e) => setSelectedAgentId(e.target.value)}
                    className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:outline-none"
                  >
                    <option value="">Not Linked (Unassigned)</option>
                    {agents.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="font-semibold text-muted-foreground">VideoSDK Gateway ID (Optional)</label>
                  <Input
                    value={videoSdkGatewayId}
                    onChange={(e) => setVideoSdkGatewayId(e.target.value)}
                    placeholder="6801d703-10bc-4969-8cdb..."
                    className="bg-transparent border-input text-foreground h-10 rounded-lg font-mono text-[11px]"
                  />
                </div>
                <div className="pt-4 flex justify-end gap-2 border-t border-border mt-4">
                  <Button type="button" variant="ghost" className="h-10 text-xs" onClick={() => setIsRegisterOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg h-10 px-5 text-xs cursor-pointer">
                    Register Number
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>

          {/* Sync Twilio button */}
          <Button
            variant="outline"
            onClick={handleSyncTwilio}
            disabled={isSyncingTwilio}
            className="border-indigo-500/30 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 font-semibold rounded-lg h-10 px-3 text-xs cursor-pointer gap-1.5"
            title="Import live active numbers from Twilio account"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isSyncingTwilio ? "animate-spin text-indigo-500" : ""}`} />
            Sync Twilio
          </Button>

          {/* Add Telephony Provider Dialog */}
          <Dialog open={isAddProviderOpen} onOpenChange={setIsAddProviderOpen}>
            <DialogTrigger asChild>
              <Button variant="ghost" className="text-muted-foreground hover:text-foreground h-10 text-xs border border-border px-3 rounded-lg">
                <Server className="h-3.5 w-3.5 mr-1.5" /> + Provider
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md bg-card text-card-foreground border border-border">
              <DialogHeader>
                <DialogTitle className="text-foreground text-lg font-bold">Add Telephony Provider</DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  Configure a new SIP Trunk or Provider (Twilio, Plivo, Telnyx, Exotel, Wavix)
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateProvider} className="space-y-4 pt-2 text-xs">
                {providerFormError && (
                  <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-lg text-rose-500 text-xs">
                    {providerFormError}
                  </div>
                )}
                <div className="space-y-1.5">
                  <label className="font-semibold text-muted-foreground">Provider Name</label>
                  <Input
                    value={newProvName}
                    onChange={(e) => setNewProvName(e.target.value)}
                    placeholder="My Plivo Account"
                    className="bg-transparent border-input text-foreground h-10 rounded-lg"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="font-semibold text-muted-foreground">Provider Platform / Type</label>
                  <select
                    value={newProvType}
                    onChange={(e) => setNewProvType(e.target.value)}
                    className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:outline-none"
                  >
                    <option value="TWILIO">Twilio</option>
                    <option value="PLIVO">Plivo</option>
                    <option value="TELNYX">Telnyx</option>
                    <option value="EXOTEL">Exotel</option>
                    <option value="WAVIX">Wavix</option>
                    <option value="CUSTOM_SIP">Custom SIP / Provider</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="font-semibold text-muted-foreground">Account SID / Key</label>
                  <Input
                    value={newProvAccountSid}
                    onChange={(e) => setNewProvAccountSid(e.target.value)}
                    placeholder="AC..."
                    className="bg-transparent border-input text-foreground h-10 rounded-lg font-mono text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="font-semibold text-muted-foreground">Auth Token / Secret</label>
                  <Input
                    type="password"
                    value={newProvAuthToken}
                    onChange={(e) => setNewProvAuthToken(e.target.value)}
                    placeholder="••••••••••••••••"
                    className="bg-transparent border-input text-foreground h-10 rounded-lg font-mono text-xs"
                  />
                </div>
                <div className="pt-4 flex justify-end gap-2 border-t border-border mt-4">
                  <Button type="button" variant="ghost" className="h-10 text-xs" onClick={() => setIsAddProviderOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg h-10 px-4 text-xs">
                    Save Provider
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Filter and Search Bar matching user image layout */}
      <div className="bg-card border border-border rounded-2xl p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[280px]">
            {/* Search Input Box */}
            <div className="relative flex-1 min-w-[220px]">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search phone numbers..."
                className="w-full h-10 pl-10 pr-4 text-xs bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/30 text-foreground placeholder:text-muted-foreground transition-all"
              />
            </div>

            {/* Provider Filter Dropdown */}
            <select
              value={selectedProviderFilter}
              onChange={(e) => setSelectedProviderFilter(e.target.value)}
              className="h-10 px-3 text-xs bg-background border border-border rounded-xl text-foreground focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Providers</option>
              <option value="TWILIO">Twilio</option>
              <option value="PLIVO">Plivo</option>
              <option value="TELNYX">Telnyx</option>
              <option value="EXOTEL">Exotel</option>
            </select>

            {/* Green Search Button matching screenshot */}
            <Button className="bg-emerald-500 hover:bg-emerald-600 text-white font-semibold rounded-xl h-10 px-5 text-xs shadow-sm cursor-pointer gap-2">
              <Search className="h-3.5 w-3.5" /> Search
            </Button>
          </div>

          {/* Right side counter display (e.g. 4 of 4 assignments) */}
          <div className="text-xs text-muted-foreground font-semibold px-3 py-1.5 bg-muted/50 rounded-lg border border-border/40">
            {filteredNumbers.length} of {phoneNumbers.length} assignments
          </div>
        </div>
      </div>

      {/* Main Table: Phone Number Assignments */}
      <div className="bg-card text-card-foreground border border-border rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold tracking-tight text-foreground flex items-center gap-2">
            Phone Number Assignments
          </h2>
          <Button variant="ghost" onClick={fetchData} className="text-muted-foreground hover:text-foreground h-8 text-xs">
            <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${loading ? "animate-spin" : ""}`} /> Refresh
          </Button>
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto w-full rounded-xl border border-border/60">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="text-[11px] uppercase tracking-wider text-muted-foreground border-b border-border bg-muted/40 font-bold">
                <th className="px-5 py-3.5">S.No.</th>
                <th className="px-5 py-3.5">Phone Number</th>
                <th className="px-5 py-3.5">Provider</th>
                <th className="px-5 py-3.5">Number Type</th>
                <th className="px-5 py-3.5">Agent Linked</th>
                <th className="px-5 py-3.5">Active</th>
                <th className="px-5 py-3.5">Assigned Date</th>
                <th className="px-5 py-3.5 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-foreground font-normal">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-muted-foreground font-medium">
                    <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2 text-indigo-500" />
                    Loading phone number assignments...
                  </td>
                </tr>
              ) : filteredNumbers.length > 0 ? (
                filteredNumbers.map((num, idx) => (
                  <tr key={num.id} className="hover:bg-muted/30 transition-colors">
                    {/* S.No */}
                    <td className="px-5 py-4 font-semibold text-muted-foreground">{idx + 1}</td>

                    {/* Phone Number */}
                    <td className="px-5 py-4">
                      <div className="flex flex-col">
                        <span className="font-mono text-sm font-bold text-foreground">{num.number}</span>
                        <span className="text-[11px] text-muted-foreground">{num.friendlyName}</span>
                      </div>
                    </td>

                    {/* Provider */}
                    <td className="px-5 py-4">{renderProviderBadge(num.provider)}</td>

                    {/* Number Type */}
                    <td className="px-5 py-4">
                      <select
                        value={num.type || "INBOUND"}
                        onChange={(e) => handleUpdateNumberType(num.id, e.target.value)}
                        className="bg-transparent text-xs font-semibold focus:outline-none cursor-pointer"
                      >
                        <option value="INBOUND">Inbound</option>
                        <option value="OUTBOUND">Outbound</option>
                        <option value="BOTH">In & Out</option>
                      </select>
                      <div className="mt-1">{renderNumberTypeBadge(num.type || "INBOUND")}</div>
                    </td>

                    {/* Agent Linked */}
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <select
                          value={num.agentId || ""}
                          onChange={(e) => handleUpdateAgentLink(num.id, e.target.value)}
                          className="h-9 rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground focus:outline-none cursor-pointer max-w-[200px]"
                        >
                          <option value="">Not Linked</option>
                          {agents.map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </td>

                    {/* Active */}
                    <td className="px-5 py-4">
                      <span className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-600 dark:bg-emerald-500/25 dark:text-emerald-400 font-semibold text-xs border border-emerald-500/20">
                        Active
                      </span>
                    </td>

                    {/* Assigned Date */}
                    <td className="px-5 py-4 text-muted-foreground font-medium">
                      {formatDate(num.createdAt)}
                    </td>

                    {/* Actions */}
                    <td className="px-5 py-4 text-center">
                      <Button
                        variant="ghost"
                        onClick={() => handleDeleteNumber(num.id)}
                        className="text-rose-500 hover:bg-rose-500/10 h-8 w-8 p-0 rounded-lg cursor-pointer"
                        title="Remove Number"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-muted-foreground">
                    No phone numbers matching your search. Click "Buy Number" or "Available Numbers" to add one!
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Available Numbers Drawer / Dialog */}
      <Dialog open={isAvailableOpen} onOpenChange={setIsAvailableOpen}>
        <DialogContent className="max-w-2xl bg-card text-card-foreground border border-border shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-foreground text-xl font-bold flex items-center gap-2">
              <Globe className="h-5 w-5 text-sky-500" />
              Available Phone Numbers
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Browse available numbers from your Telephony Providers (Twilio, Plivo, Telnyx, Exotel) ready to claim.
            </DialogDescription>
          </DialogHeader>

          {/* Country Selector */}
          <div className="flex items-center justify-between gap-4 py-2 border-b border-border text-xs">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-muted-foreground">Country:</span>
              <select
                value={availableCountry}
                onChange={(e) => {
                  setAvailableCountry(e.target.value);
                  fetchAvailableNumbers(e.target.value);
                }}
                className="h-8 rounded-lg border border-border bg-background px-3 text-xs font-semibold text-foreground"
              >
                <option value="US">United States (+1)</option>
                <option value="IN">India (+91)</option>
                <option value="GB">United Kingdom (+44)</option>
                <option value="CA">Canada (+1)</option>
              </select>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => fetchAvailableNumbers(availableCountry)}
              className="h-8 text-xs text-sky-600 dark:text-sky-400"
            >
              <RefreshCw className={`h-3 w-3 mr-1 ${availableLoading ? "animate-spin" : ""}`} /> Refresh Pool
            </Button>
          </div>

          {/* Available Numbers List */}
          <div className="max-h-[350px] overflow-y-auto space-y-2 py-2 pr-1">
            {availableLoading ? (
              <div className="py-12 text-center text-muted-foreground text-xs">
                <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2 text-sky-500" />
                Querying provider inventory...
              </div>
            ) : availableNumbers.length > 0 ? (
              availableNumbers.map((item, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between p-3.5 bg-muted/40 hover:bg-muted/70 rounded-xl border border-border/50 transition-all text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-bold text-foreground">{item.number}</span>
                      <span className="px-2 py-0.5 rounded bg-sky-500/10 text-sky-600 dark:text-sky-400 text-[10px] font-bold border border-sky-500/20">
                        {item.provider}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                      <span>{item.locality || item.friendlyName}</span>
                      <span>•</span>
                      <span className="text-emerald-600 dark:text-emerald-400 font-semibold">{item.monthlyPrice} / mo</span>
                    </div>
                  </div>

                  <Button
                    onClick={() => handleClaimAvailableNumber(item)}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold h-8 text-xs px-3 rounded-lg cursor-pointer"
                  >
                    Claim & Import
                  </Button>
                </div>
              ))
            ) : (
              <div className="py-8 text-center text-muted-foreground text-xs">
                No available numbers returned. Click refresh or register a custom number manually.
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
