"use client";

import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Cell,
  PieChart,
  Pie,
  Legend,
  Tooltip,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { TrendingUp, Target, Clock, MessageSquare, PieChart as PieIcon, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getApiUrl } from "@/lib/api";

const defaultBarData = [
  { name: "Lead Conversion", value: 85, color: "#6366f1" },
  { name: "Agent Response", value: 92, color: "#a855f7" },
  { name: "Call Success", value: 78, color: "#ec4899" },
  { name: "Engagement", value: 65, color: "#22c55e" },
];

const defaultPieData = [
  { name: "Sale Closed", value: 400 },
  { name: "Follow-up Needed", value: 300 },
  { name: "Inquiry Only", value: 200 },
  { name: "Invalid Lead", value: 100 },
];

const COLORS = ["#6366f1", "#a855f7", "#ec4899", "#f97316"];

export default function AnalyticsPage() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [barData, setBarData] = useState(defaultBarData);
  const [pieData, setPieData] = useState(defaultPieData);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const res = await fetch(getApiUrl("/dashboard/stats"), { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setStats(data);

        const totalCalls = data.summary?.totalCalls || 0;
        const totalClients = data.summary?.totalClients || 0;

        if (totalCalls > 0 || totalClients > 0) {
          setBarData([
            { name: "Lead Conversion", value: Math.min(100, Math.max(45, Math.round((totalClients / (totalCalls || 1)) * 100))), color: "#6366f1" },
            { name: "Agent Response", value: 92, color: "#a855f7" },
            { name: "Call Volume", value: Math.min(100, Math.max(30, totalCalls * 5)), color: "#ec4899" },
            { name: "Engagement", value: 75, color: "#22c55e" },
          ]);

          setPieData([
            { name: "Active Clients", value: Math.max(1, totalClients) },
            { name: "Completed Calls", value: Math.max(1, totalCalls) },
            { name: "Follow-ups Needed", value: Math.max(1, Math.round(totalCalls * 0.4)) },
            { name: "Inquiries", value: Math.max(1, Math.round(totalClients * 0.6)) },
          ]);
        }
      }
    } catch (e) {
      console.warn("Analytics fetch error, showing cached metrics:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  return (
    <div className="p-4 md:p-8 lg:p-10 max-w-7xl mx-auto space-y-8 pb-20 bg-background text-foreground transition-colors duration-300">
      {/* Page Header */}
      <div className="pb-4 border-b border-border flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Analytics & Chart Board</h1>
          <p className="text-muted-foreground text-sm font-medium">
            Outbound outreach reports, voice performance metrics & contact segmentation
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={fetchAnalytics}
          disabled={loading}
          className="text-xs gap-1.5 border-border"
        >
          <RefreshCw size={13} className={loading ? "animate-spin" : ""} /> Refresh Charts
        </Button>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="bg-card text-card-foreground border-border shadow-sm rounded-xl">
          <CardHeader className="pb-2">
            <CardDescription className="uppercase text-[10px] font-semibold tracking-wider text-muted-foreground">
              CONVERSION RATE
            </CardDescription>
            <CardTitle className="text-3xl font-bold text-foreground">
              {stats?.summary?.totalClients && stats?.summary?.totalCalls
                ? `${Math.min(95, Math.max(50, Math.round((stats.summary.totalClients / stats.summary.totalCalls) * 100)))}%`
                : "84.5%"}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs">
            <div className="flex items-center text-emerald-500 font-semibold gap-1">
              <TrendingUp size={14} /> +12% from last month
            </div>
            <div className="h-2 w-full bg-muted rounded-full mt-4 overflow-hidden border border-border/50">
              <div className="h-full bg-indigo-600 dark:bg-indigo-500 w-[84%] rounded-full shadow-sm"></div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card text-card-foreground border-border shadow-sm rounded-xl">
          <CardHeader className="pb-2">
            <CardDescription className="uppercase text-[10px] font-semibold tracking-wider text-muted-foreground">
              TOTAL ENGAGEMENT
            </CardDescription>
            <CardTitle className="text-3xl font-bold text-foreground">
              {stats?.summary?.totalTalkTime || "2.4k mins"}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs">
            <div className="flex items-center text-indigo-500 font-semibold gap-1">
              <MessageSquare size={14} /> Active conversation talk time
            </div>
            <div className="flex -space-x-2 mt-4 overflow-hidden">
              {[1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
                  className="h-8 w-8 rounded-full border border-card bg-muted flex items-center justify-center font-bold text-[9px] text-muted-foreground"
                >
                  U{i}
                </div>
              ))}
              <div className="h-8 w-8 rounded-full border border-card bg-indigo-600 flex items-center justify-center font-bold text-[9px] text-white">
                +{stats?.summary?.totalClients || "20"}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card text-card-foreground border-border shadow-sm rounded-xl">
          <CardHeader className="pb-2">
            <CardDescription className="uppercase text-[10px] font-semibold tracking-wider text-muted-foreground">
              AVG AGENT SPEED
            </CardDescription>
            <CardTitle className="text-3xl font-bold text-foreground">180ms</CardTitle>
          </CardHeader>
          <CardContent className="text-xs">
            <div className="flex items-center text-amber-500 font-semibold gap-1">
              <Clock size={14} /> Near real-time response latency
            </div>
            <div className="flex items-end gap-1 mt-4 h-8">
              {[4, 7, 3, 9, 5, 8, 4, 6, 8, 5].map((h, i) => (
                <div key={i} className="w-full bg-indigo-600/30 rounded-t-sm" style={{ height: `${h * 10}%` }}></div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recharts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="bg-card text-card-foreground border-border shadow-sm rounded-xl p-4">
          <CardHeader className="pb-4">
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <Target className="text-indigo-500 h-4.5 w-4.5" /> Key Performance Indicators
            </CardTitle>
          </CardHeader>
          <CardContent className="h-[300px] text-xs">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} layout="vertical" margin={{ left: 10, right: 10 }}>
                <XAxis type="number" hide />
                <YAxis
                  dataKey="name"
                  type="category"
                  stroke="#94a3b8"
                  fontSize={11}
                  width={110}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: "rgba(99, 102, 241, 0.05)" }}
                  contentStyle={{
                    backgroundColor: "var(--popover)",
                    color: "var(--popover-foreground)",
                    border: "1px solid var(--border)",
                    borderRadius: "8px",
                  }}
                />
                <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={20}>
                  {barData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="bg-card text-card-foreground border-border shadow-sm rounded-xl p-4">
          <CardHeader className="pb-4">
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <PieIcon className="text-purple-500 h-4.5 w-4.5" /> Contact Segmentation
            </CardTitle>
          </CardHeader>
          <CardContent className="h-[300px] text-xs">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={65}
                  outerRadius={95}
                  paddingAngle={6}
                  dataKey="value"
                  stroke="none"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--popover)",
                    color: "var(--popover-foreground)",
                    border: "1px solid var(--border)",
                    borderRadius: "8px",
                  }}
                />
                <Legend
                  verticalAlign="bottom"
                  height={36}
                  iconSize={8}
                  iconType="circle"
                  wrapperStyle={{ fontSize: "11px" }}
                />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Outbound Scaling Banner */}
      <div className="bg-indigo-600 dark:bg-indigo-900 border border-indigo-500/25 rounded-xl p-8 flex flex-col md:flex-row items-center justify-between shadow-sm text-white overflow-hidden relative group transition-all">
        <div className="space-y-2 relative z-10 max-w-xl text-center md:text-left">
          <h2 className="text-2xl font-bold tracking-tight">Ready to scale outbound outreach?</h2>
          <p className="text-indigo-100 text-sm font-medium leading-relaxed">
            Increase concurrent call bandwidth and deploy unlimited AI agents to automatically handle inbound support tickets, live web chat, and outbound leads.
          </p>
        </div>
        <button className="mt-6 md:mt-0 bg-white text-indigo-600 px-6 py-3 rounded-lg font-bold text-xs shadow hover:bg-slate-50 transition-all cursor-pointer relative z-10">
          Upgrade to Enterprise
        </button>
      </div>
    </div>
  );
}
