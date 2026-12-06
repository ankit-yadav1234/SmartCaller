"use client";

import { useEffect, useState } from "react";
import {
  Plus, Bot, Mic, Languages, PlayCircle, Settings2, Trash2,
  Terminal, Activity, Users as UsersIcon
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AgentDialog } from "@/components/AgentDialog";
import Link from "next/link";
import { getApiUrl } from "@/lib/api";

export default function AgentsPage() {
  const [agents, setAgents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAgents = async () => {
    setLoading(true);
    try {
      const response = await fetch(getApiUrl("/agents"));
      if (response.ok) {
        const data = await response.json();
        setAgents(data);
      }
    } catch (error) {
      console.error("Failed to fetch agents:", error);
    } finally {
      setLoading(false);
    }
  };

  const deleteAgent = async (id: string) => {
    if (!confirm("Are you sure you want to delete this AI Agent? This cannot be undone.")) return;
    try {
      const response = await fetch(getApiUrl(`/agents/${id}`), {
        method: "DELETE",
      });
      if (response.ok) {
        fetchAgents();
      }
    } catch (error) {
      console.error("Failed to delete agent:", error);
    }
  };

  useEffect(() => {
    fetchAgents();
  }, []);

  return (
    <div className="p-4 md:p-8 lg:p-10 max-w-7xl mx-auto space-y-8 min-h-screen animate-in fade-in duration-500">
      <div className="flex justify-between items-end pb-4 border-b border-border">
        <div className="space-y-1.5">
          <h1 className="text-3xl font-bold text-foreground tracking-tight">
            AI Voice Agents
          </h1>
          <p className="text-muted-foreground text-sm font-medium">Deploy and manage your automated voice agent workforce</p>
        </div>
        <Link href="/agents/create">
          <Button className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs h-10 px-4 rounded-lg cursor-pointer">
            <Plus className="mr-2 h-4 w-4" /> Create Voice Agent
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-card text-card-foreground border border-border p-6 rounded-xl shadow-sm">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-indigo-500/10 rounded-lg">
              <Activity className="h-5 w-5 text-indigo-500" />
            </div>
            <span className="text-muted-foreground font-semibold uppercase tracking-wider text-[10px]">Active Agents</span>
          </div>
          <p className="text-3xl font-bold text-foreground">{agents.filter(a => a.status === 'ACTIVE').length}</p>
        </div>
        <div className="bg-card text-card-foreground border border-border p-6 rounded-xl shadow-sm">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-purple-500/10 rounded-lg">
              <Bot className="h-5 w-5 text-purple-500" />
            </div>
            <span className="text-muted-foreground font-semibold uppercase tracking-wider text-[10px]">Total Agents</span>
          </div>
          <p className="text-3xl font-bold text-foreground">{agents.length}</p>
        </div>
        <div className="bg-card text-card-foreground border border-border p-6 rounded-xl shadow-sm">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-pink-500/10 rounded-lg">
              <Terminal className="h-5 w-5 text-pink-500" />
            </div>
            <span className="text-muted-foreground font-semibold uppercase tracking-wider text-[10px]">Total Instructions</span>
          </div>
          <p className="text-3xl font-bold text-foreground">{agents.reduce((acc, a) => acc + (a.script?.length || 0), 0)}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {loading ? (
          <div className="bg-card border border-border rounded-xl p-20 flex flex-col items-center justify-center gap-4 shadow-sm">
            <div className="h-8 w-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-indigo-500 font-semibold tracking-wider uppercase text-xs">Syncing AI Agents...</p>
          </div>
        ) : agents.length === 0 ? (
          <div className="bg-card border border-border rounded-xl p-24 flex flex-col items-center justify-center gap-4 text-center shadow-sm">
            <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center">
              <Bot className="h-6 w-6 text-muted-foreground" />
            </div>
            <div className="space-y-1">
              <p className="text-foreground font-semibold text-lg">No Voice Agents Found</p>
              <p className="text-muted-foreground max-w-sm mx-auto text-sm">Your digital workforce is currently empty. Click "Create Voice Agent" to deploy your first AI employee.</p>
            </div>
            <Link href="/agents/create">
              <Button className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs h-10 px-4 rounded-lg cursor-pointer">
                <Plus className="mr-2 h-4 w-4" /> Create Voice Agent
              </Button>
            </Link>
          </div>
        ) : (
          agents.map((agent) => (
            <div key={agent.id} className="bg-card border border-border rounded-xl p-6 hover:border-indigo-500/30 transition-all shadow-sm">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="flex items-center gap-5">
                  <div className="h-14 w-14 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-600 p-[1px] shadow-sm flex-shrink-0">
                    <div className="h-full w-full bg-background rounded-[11px] flex items-center justify-center">
                      <Bot className="h-6 w-6 text-indigo-500" />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center gap-3">
                      <h3 className="text-lg font-bold text-foreground leading-none">{agent.name}</h3>
                      <Badge className={`px-2 py-0 rounded text-[9px] font-bold uppercase ${agent.status === "ACTIVE"
                          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                          : "bg-muted text-muted-foreground border border-border"
                        }`}>
                        {agent.status}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs">
                      <div className="flex items-center gap-1.5 text-muted-foreground">
                        <Mic className="h-3.5 w-3.5 text-indigo-500" />
                        <span className="font-semibold text-foreground text-xs">{agent.voiceProvider || 'ElevenLabs'}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-muted-foreground">
                        <Languages className="h-3.5 w-3.5 text-purple-500" />
                        <span className="font-semibold text-foreground text-xs">{agent.language === 'hi-IN' ? 'Hindi (India)' : 'English (US)'}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-muted-foreground">
                        <UsersIcon className="h-3.5 w-3.5 text-pink-500" />
                        <span className="font-semibold text-foreground text-xs">0 Calls</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button variant="outline" size="icon" className="rounded-lg h-9 w-9 border-border text-muted-foreground hover:text-foreground">
                    <PlayCircle className="h-4.5 w-4.5" />
                  </Button>
                  <AgentDialog
                    onAgentSaved={fetchAgents}
                    agent={agent}
                    trigger={
                      <Button variant="outline" size="icon" className="rounded-lg h-9 w-9 border-border text-muted-foreground hover:text-foreground">
                        <Settings2 className="h-4.5 w-4.5" />
                      </Button>
                    }
                  />
                  <Button
                    onClick={() => deleteAgent(agent.id)}
                    variant="outline"
                    size="icon"
                    className="rounded-lg h-9 w-9 border-border text-muted-foreground hover:text-rose-500 hover:bg-rose-500/5"
                  >
                    <Trash2 className="h-4.5 w-4.5" />
                  </Button>
                  <Button variant="outline" className="rounded-lg h-9 px-4 text-xs font-semibold">
                    View Script
                  </Button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
