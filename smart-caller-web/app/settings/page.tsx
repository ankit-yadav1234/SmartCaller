"use client";

import { useState, useEffect } from "react";
import { Save, Key, PhoneForwarded, Plus, Trash2, AlertCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { getApiUrl } from "@/lib/api";

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<"api" | "telephony">("api");
  
  // Telephony providers states
  const [providers, setProviders] = useState<any[]>([]);
  const [loadingProviders, setLoadingProviders] = useState(true);
  
  // Add provider form states
  const [provName, setProvName] = useState("");
  const [provType, setProvType] = useState("TWILIO");
  const [twilioSid, setTwilioSid] = useState("");
  const [twilioToken, setTwilioToken] = useState("");
  const [exotelKey, setExotelKey] = useState("");
  const [exotelToken, setExotelToken] = useState("");
  const [exotelSubdomain, setExotelSubdomain] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const fetchProviders = async () => {
    setLoadingProviders(true);
    try {
      const res = await fetch(getApiUrl("/providers"));
      if (res.ok) {
        const data = await res.json();
        setProviders(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingProviders(false);
    }
  };

  useEffect(() => {
    fetchProviders();
  }, []);

  const handleAddProvider = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");

    if (!provName) {
      setErrorMessage("Provider name is required.");
      return;
    }

    let credentials: any = {};
    if (provType === "TWILIO") {
      if (!twilioSid || !twilioToken) {
        setErrorMessage("Twilio Account SID and Auth Token are required.");
        return;
      }
      credentials = { accountSid: twilioSid, authToken: twilioToken };
    } else if (provType === "EXOTEL") {
      if (!exotelKey || !exotelToken || !exotelSubdomain) {
        setErrorMessage("Exotel API Key, API Token, and Subdomain are required.");
        return;
      }
      credentials = { apiKey: exotelKey, apiToken: exotelToken, subdomain: exotelSubdomain };
    }

    try {
      const res = await fetch(getApiUrl("/providers"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: provName,
          type: provType,
          credentials,
        }),
      });

      if (res.ok) {
        setProvName("");
        setTwilioSid("");
        setTwilioToken("");
        setExotelKey("");
        setExotelToken("");
        setExotelSubdomain("");
        fetchProviders();
      } else {
        const errData = await res.json();
        setErrorMessage(errData.error || "Failed to create provider.");
      }
    } catch (err) {
      console.error(err);
      setErrorMessage("Network error occurred.");
    }
  };

  const handleDeleteProvider = async (id: string) => {
    if (!confirm("Are you sure you want to delete this telephony provider? This will fail if numbers are still linked to it.")) return;
    try {
      const res = await fetch(getApiUrl(`/providers/${id}`), {
        method: "DELETE",
      });
      if (res.ok) {
        fetchProviders();
      } else {
        const errData = await res.json();
        alert(errData.error || "Failed to delete provider.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="p-4 md:p-8 lg:p-10 max-w-7xl mx-auto space-y-8 pb-20 bg-background text-foreground transition-colors duration-300">
      <div className="pb-4 border-b border-border">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Platform Settings</h1>
        <p className="text-muted-foreground text-sm font-medium">Configure credentials, dynamic telephony integrations, and platform tools</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Navigation Sidebar */}
        <div className="lg:col-span-1 flex flex-row lg:flex-col gap-2 overflow-x-auto lg:overflow-x-visible pb-2 lg:pb-0">
          <Button
            variant={activeTab === "api" ? "secondary" : "ghost"}
            onClick={() => setActiveTab("api")}
            className={`w-full justify-start h-10 px-4 rounded-lg text-xs font-semibold shrink-0 cursor-pointer ${activeTab === "api" ? "bg-primary/10 text-primary border border-primary/20" : "text-muted-foreground hover:bg-muted"}`}
          >
            <Key className="mr-2 h-4 w-4" /> API Credentials
          </Button>
          <Button
            variant={activeTab === "telephony" ? "secondary" : "ghost"}
            onClick={() => setActiveTab("telephony")}
            className={`w-full justify-start h-10 px-4 rounded-lg text-xs font-semibold shrink-0 cursor-pointer ${activeTab === "telephony" ? "bg-primary/10 text-primary border border-primary/20" : "text-muted-foreground hover:bg-muted"}`}
          >
            <PhoneForwarded className="mr-2 h-4 w-4" /> Telephony Gateways
          </Button>
        </div>

        {/* Content Area */}
        <div className="lg:col-span-3 space-y-6">
          {activeTab === "api" && (
            <Card className="bg-card text-card-foreground border-border shadow-sm rounded-xl">
              <CardHeader>
                <CardTitle className="text-foreground text-lg font-bold">Voice AI Credentials</CardTitle>
                <CardDescription className="text-muted-foreground text-xs font-medium">Add platform keys to enable high-quality speech rendering models.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 text-xs">
                <div className="space-y-1.5">
                  <label className="font-semibold text-muted-foreground">OpenAI API Key</label>
                  <Input type="password" placeholder="sk-..." className="bg-transparent border-input text-foreground h-10 rounded-lg" />
                </div>
                <div className="space-y-1.5">
                  <label className="font-semibold text-muted-foreground">ElevenLabs API Key</label>
                  <Input type="password" placeholder="7c6..." className="bg-transparent border-input text-foreground h-10 rounded-lg" />
                </div>
                <div className="space-y-1.5">
                  <label className="font-semibold text-muted-foreground">Deepgram API Key</label>
                  <Input type="password" placeholder="dg_..." className="bg-transparent border-input text-foreground h-10 rounded-lg" />
                </div>
                <div className="pt-4 border-t border-border flex justify-end mt-6">
                  <Button className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg h-10 px-4 text-xs cursor-pointer">
                    <Save className="mr-2 h-4 w-4" /> Save Credentials
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {activeTab === "telephony" && (
            <div className="space-y-6 animate-in fade-in duration-200">
              {/* Existing Providers List */}
              <Card className="bg-card text-card-foreground border-border shadow-sm rounded-xl">
                <CardHeader>
                  <CardTitle className="text-foreground text-lg font-bold">Active Telephony Gateways</CardTitle>
                  <CardDescription className="text-muted-foreground text-xs font-medium">Configured carrier services and active SIP integrations.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {loadingProviders ? (
                    <p className="text-xs text-muted-foreground text-center py-4">Loading gateways...</p>
                  ) : providers.length > 0 ? (
                    <div className="divide-y divide-border text-xs">
                      {providers.map((p) => (
                        <div key={p.id} className="py-3 flex items-center justify-between first:pt-0 last:pb-0">
                          <div>
                            <p className="font-bold text-foreground">{p.name}</p>
                            <p className="text-[10px] text-indigo-500 font-bold uppercase mt-0.5">{p.type}</p>
                          </div>
                          <Button
                            variant="ghost"
                            onClick={() => handleDeleteProvider(p.id)}
                            className="text-rose-500 hover:bg-rose-500/5 h-8 w-8 p-0 rounded-lg cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground text-center py-4">No gateways configured. Link one below.</p>
                  )}
                </CardContent>
              </Card>

              {/* Add Provider Form */}
              <Card className="bg-card text-card-foreground border-border shadow-sm rounded-xl">
                <CardHeader>
                  <CardTitle className="text-foreground text-lg font-bold">Link Telephony Gateway</CardTitle>
                  <CardDescription className="text-muted-foreground text-xs font-medium">Add a SIP carrier provider trunk (Twilio, Exotel) for automated calling routes.</CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleAddProvider} className="space-y-4 text-xs">
                    {errorMessage && (
                      <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-lg flex items-center gap-2 text-rose-500 text-sm">
                        <AlertCircle className="h-4.5 w-4.5" />
                        <span>{errorMessage}</span>
                      </div>
                    )}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="font-semibold text-muted-foreground">Provider Label Name</label>
                        <Input
                          value={provName}
                          onChange={(e) => setProvName(e.target.value)}
                          placeholder="My Twilio Trunk"
                          className="bg-transparent border-input text-foreground h-10 rounded-lg"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="font-semibold text-muted-foreground">Carrier Platform Type</label>
                        <select
                          value={provType}
                          onChange={(e) => setProvType(e.target.value)}
                          className="flex h-10 w-full rounded-lg border border-input bg-transparent px-3 py-2 text-xs text-foreground focus:outline-none cursor-pointer"
                        >
                          <option value="TWILIO">Twilio</option>
                          <option value="EXOTEL">Exotel</option>
                        </select>
                      </div>
                    </div>

                    {/* Twilio Specific Fields */}
                    {provType === "TWILIO" && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-border/50">
                        <div className="space-y-1.5">
                          <label className="font-semibold text-muted-foreground">Twilio Account SID</label>
                          <Input
                            value={twilioSid}
                            onChange={(e) => setTwilioSid(e.target.value)}
                            placeholder="AC..."
                            className="bg-transparent border-input text-foreground h-10 rounded-lg"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="font-semibold text-muted-foreground">Twilio Auth Token</label>
                          <Input
                            type="password"
                            value={twilioToken}
                            onChange={(e) => setTwilioToken(e.target.value)}
                            placeholder="Auth Token"
                            className="bg-transparent border-input text-foreground h-10 rounded-lg"
                          />
                        </div>
                      </div>
                    )}

                    {/* Exotel Specific Fields */}
                    {provType === "EXOTEL" && (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-border/50">
                        <div className="space-y-1.5">
                          <label className="font-semibold text-muted-foreground">Exotel API Key</label>
                          <Input
                            value={exotelKey}
                            onChange={(e) => setExotelKey(e.target.value)}
                            placeholder="API Key"
                            className="bg-transparent border-input text-foreground h-10 rounded-lg"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="font-semibold text-muted-foreground">Exotel API Token</label>
                          <Input
                            type="password"
                            value={exotelToken}
                            onChange={(e) => setExotelToken(e.target.value)}
                            placeholder="API Token"
                            className="bg-transparent border-input text-foreground h-10 rounded-lg"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="font-semibold text-muted-foreground">Exotel Subdomain</label>
                          <Input
                            value={exotelSubdomain}
                            onChange={(e) => setExotelSubdomain(e.target.value)}
                            placeholder="api.exotel.com"
                            className="bg-transparent border-input text-foreground h-10 rounded-lg"
                          />
                        </div>
                      </div>
                    )}

                    <div className="pt-4 border-t border-border flex justify-end mt-6">
                      <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg h-10 px-4 text-xs cursor-pointer">
                        <Plus className="mr-2 h-4 w-4" /> Link Gateway
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
