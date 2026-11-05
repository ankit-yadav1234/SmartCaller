"use client";

import { useEffect, useState } from "react";
import {
  LucideIcon, Phone, Users as UsersIcon, Clock,
  ArrowUpRight, Activity, Bot, Zap, MessageSquare,
  History as LucideHistory
} from "lucide-react";
import { motion } from "framer-motion";
import { CallHistory } from "@/components/CallHistory";
import { AudioVisualizer } from "@/components/AudioVisualizer";
import { Badge } from "@/components/ui/badge";
import { getApiUrl } from "@/lib/api";

const StatCard = ({ title, value, icon: Icon, color, delay }: { title: string, value: string, icon: LucideIcon, color: string, delay: number }) => (
  <motion.div
    initial={{ opacity: 0, y: 15 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.4, delay }}
    className="bg-card text-card-foreground border border-border p-6 rounded-xl flex items-center justify-between hover:border-primary/30 transition-all shadow-sm group relative overflow-hidden"
  >
    <div className="flex items-center gap-4 relative z-10">
      <div className={`h-12 w-12 rounded-lg ${color} bg-opacity-10 text-opacity-100 flex items-center justify-center border border-border/50`}>
        <Icon size={20} className={color} />
      </div>
      <div>
        <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">{title}</p>
        <h3 className="text-2xl font-bold mt-1 text-foreground tabular-nums tracking-tight">{value}</h3>
      </div>
    </div>
    <div className="text-emerald-600 dark:text-emerald-400 flex items-center text-[10px] font-bold bg-emerald-500/10 px-2 py-1 rounded-md border border-emerald-500/20">
      <ArrowUpRight size={12} className="mr-1" /> 12%
    </div>
  </motion.div>
);

export default function Dashboard() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedCall, setSelectedCall] = useState<any>(null);

  const fetchStats = async () => {
    try {
      const res = await fetch(getApiUrl("/dashboard/stats"), { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setStats(data);
        return true;
      }
      return false;
    } catch (err) {
      console.warn("Backend server offline. Setting default stats.");
      setStats({
        summary: { totalCalls: 0, totalClients: 0, activeAgents: 0, totalTalkTime: "0 min" },
        recentCalls: [],
        agentPerformance: []
      });
      return false;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let interval: any = null;
    fetchStats().then((online) => {
      if (online) {
        interval = setInterval(fetchStats, 5000);
      }
    });
    return () => { if (interval) clearInterval(interval); };
  }, []);

  const handlePlayClick = async (call: any) => {
    try {
      const res = await fetch(getApiUrl(`/calls/${call.id}`));
      if (res.ok) {
        const freshCall = await res.json();
        setSelectedCall(freshCall);
      } else {
        setSelectedCall(call);
      }
    } catch (e) {
      setSelectedCall(call);
    }
    setActiveTab('recordings');
  };

  return (
    <div className="p-4 md:p-8 lg:p-10 max-w-7xl mx-auto space-y-8 pb-20 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-4 border-b border-border">
        <div className="space-y-1.5">
          <div className="flex items-center gap-3">
            <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 px-2 py-0">v3.0 Beta</Badge>
            <div className="flex items-center gap-1.5">
              <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[10px] text-emerald-500 font-semibold uppercase tracking-wider">Systems Operational</span>
            </div>
          </div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">
            Dashboard Overview
          </h1>
          <p className="text-muted-foreground text-sm font-medium">Global AI agent performance, logs, and outbound telemetry.</p>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex items-center gap-1 bg-muted p-1 rounded-lg border border-border w-fit">
        {[
          { id: 'overview', label: 'Overview' },
          { id: 'logs', label: 'Call Logs' },
          { id: 'recordings', label: 'Recordings' }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-1.5 rounded-md text-xs font-semibold tracking-wide transition-all cursor-pointer ${activeTab === tab.id
                ? 'bg-background text-foreground shadow-sm border border-border/50'
                : 'text-muted-foreground hover:text-foreground'
              }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatCard title="Total Calls" value={stats?.summary?.totalCalls || "0"} icon={Zap} color="text-indigo-500" delay={0.05} />
            <StatCard title="Total Contacts" value={stats?.summary?.totalClients || "0"} icon={UsersIcon} color="text-purple-500" delay={0.1} />
            <StatCard title="Active Agents" value={stats?.summary?.activeAgents || "0"} icon={Bot} color="text-pink-500" delay={0.15} />
            <StatCard title="Avg Call Duration" value={stats?.summary?.totalTalkTime || "0 min"} icon={Activity} color="text-emerald-500" delay={0.2} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Call History Card */}
            <div className="bg-card text-card-foreground border border-border p-6 rounded-xl shadow-sm">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-lg font-bold text-foreground">Recent Activity</h3>
                  <p className="text-muted-foreground text-xs font-medium">Latest incoming and outgoing calls</p>
                </div>
                <button onClick={() => setActiveTab('logs')} className="p-2.5 bg-muted rounded-lg text-muted-foreground hover:text-foreground transition-all border border-border/50 cursor-pointer">
                  <LucideHistory size={16} />
                </button>
              </div>
              <div className="space-y-3">
                {loading ? (
                  <div className="py-12 flex justify-center">
                    <div className="h-6 w-6 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                  </div>
                ) : !stats?.recentCalls?.length ? (
                  <div className="py-12 text-center border border-dashed border-border rounded-lg">
                    <Phone className="mx-auto h-8 w-8 text-muted-foreground opacity-50 mb-2" />
                    <p className="text-muted-foreground font-semibold text-xs uppercase tracking-wider">No recent calls</p>
                  </div>
                ) : stats?.recentCalls?.map((call: any) => (
                  <div key={call.id} className="p-3.5 bg-muted/40 border border-border/50 rounded-lg hover:bg-muted/85 transition-all flex items-center justify-between cursor-pointer" onClick={() => handlePlayClick(call)}>
                    <div className="flex items-center gap-3">
                      <div className="h-9 w-9 bg-primary/10 rounded-lg flex items-center justify-center border border-primary/20">
                        <MessageSquare className="h-4.5 w-4.5 text-primary" />
                      </div>
                      <div>
                        <p className="text-foreground font-semibold text-sm">{call.client?.name || 'Customer'}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-[10px] text-muted-foreground font-mono">{call.client?.phone}</span>
                          <span className="inline-flex items-center rounded-md px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">{call.status}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Agent Efficiency Card */}
            <div className="bg-card text-card-foreground border border-border p-6 rounded-xl shadow-sm">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-lg font-bold text-foreground">Agent Performance</h3>
                  <p className="text-muted-foreground text-xs font-medium">Ratings and total completed logs</p>
                </div>
                <button className="p-2.5 bg-muted rounded-lg text-muted-foreground hover:text-foreground transition-all border border-border/50 cursor-pointer">
                  <Activity size={16} />
                </button>
              </div>
              <div className="space-y-3">
                {loading ? (
                  <div className="py-12 flex justify-center">
                    <div className="h-6 w-6 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                  </div>
                ) : !stats?.agentPerformance?.length ? (
                  <div className="py-12 text-center border border-dashed border-border rounded-lg">
                    <Bot className="mx-auto h-8 w-8 text-muted-foreground opacity-50 mb-2" />
                    <p className="text-muted-foreground font-semibold text-xs uppercase tracking-wider">No agent stats available</p>
                  </div>
                ) : stats?.agentPerformance?.map((agent: any, index: number) => (
                  <div key={agent.agentId} className="flex items-center gap-4 p-4 bg-muted/40 border border-border/50 rounded-lg hover:bg-muted/85 transition-all">
                    <div className="h-10 w-10 bg-muted border border-border rounded-lg flex items-center justify-center font-bold text-sm text-muted-foreground">
                      #{index + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-foreground font-semibold text-sm truncate">{agent.agentId}</h4>
                      <p className="text-[10px] text-muted-foreground font-medium">{agent._count.id} total call sessions</p>
                    </div>
                    <div className="text-right">
                      <div className="text-xl font-bold text-pink-500 tabular-nums">
                        {agent._avg.responseScore ? agent._avg.responseScore.toFixed(1) : '0.0'}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {activeTab === 'logs' && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          <CallHistory onPlayClick={handlePlayClick} />
        </motion.div>
      )}

      {activeTab === 'recordings' && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <AudioVisualizer call={selectedCall || stats?.recentCalls?.find((c: any) => c.recordingUrl) || stats?.recentCalls?.[0]} />
        </motion.div>
      )}
    </div>
  );
}
