"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { 
  Phone, 
  Calendar, 
  Clock, 
  ChevronRight, 
  ChevronLeft, 
  Search, 
  Play, 
  TrendingUp, 
  TrendingDown,
  ChevronDown,
  PhoneCall,
  X
} from "lucide-react";
import { io } from "socket.io-client";
import {
  useReactTable,
  getCoreRowModel,
  getPaginationRowModel,
  flexRender,
  createColumnHelper,
} from "@tanstack/react-table";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { BACKEND_URL, getApiUrl } from "@/lib/api";

export default function CallsPage() {
  const router = useRouter();
  const [calls, setCalls] = useState<any[]>([]);
  const [agents, setAgents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Filter States
  const [selectedChannel, setSelectedChannel] = useState("All Channels");
  const [selectedAssistant, setSelectedAssistant] = useState("All Assistants");
  const [selectedStatus, setSelectedStatus] = useState("All Status");
  const [searchQuery, setSearchQuery] = useState("");
  
  // Date Picker Popover State
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [startDateInput, setStartDateInput] = useState("");
  const [endDateInput, setEndDateInput] = useState("");
  const [appliedStartDate, setAppliedStartDate] = useState("");
  const [appliedEndDate, setAppliedEndDate] = useState("");

  const datePickerRef = useRef<HTMLDivElement>(null);

  const fetchCallsAndAgents = async () => {
    try {
      setLoading(true);
      const callsRes = await fetch(getApiUrl("/calls"), { cache: "no-store" });
      if (callsRes.ok) {
        const data = await callsRes.json();
        setCalls(Array.isArray(data) ? data : []);
      }
      const agentsRes = await fetch(getApiUrl("/agents"), { cache: "no-store" });
      if (agentsRes.ok) {
        const agData = await agentsRes.json();
        setAgents(Array.isArray(agData) ? agData : []);
      }
      return true;
    } catch (error) {
      console.warn("Backend server offline.");
      setCalls([]);
      setAgents([]);
      return false;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let socket: any = null;

    fetchCallsAndAgents().then((backendOnline) => {
      if (backendOnline && typeof window !== "undefined") {
        try {
          socket = io(BACKEND_URL, { 
            reconnection: false,
            transports: ["websocket", "polling"]
          });
          socket.on("call-updated", (updatedCall: any) => {
            setCalls((prevCalls) => {
              const index = prevCalls.findIndex((c) => c.id === updatedCall.id);
              if (index !== -1) {
                const newCalls = [...prevCalls];
                newCalls[index] = updatedCall;
                return newCalls;
              } else {
                return [updatedCall, ...prevCalls];
              }
            });
          });
        } catch (err) {
          console.warn("Socket connection failed:", err);
        }
      }
    });

    return () => { 
      if (socket) socket.disconnect(); 
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (datePickerRef.current && !datePickerRef.current.contains(event.target as Node)) {
        setShowDatePicker(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const availableAssistants = useMemo(() => {
    const list: string[] = [];
    agents.forEach(a => { if (a.name && !list.includes(a.name)) list.push(a.name); });
    calls.forEach(c => { if (c.agent?.name && !list.includes(c.agent.name)) list.push(c.agent.name); });
    return list;
  }, [agents, calls]);

  // Filtering Logic
  const filteredCalls = useMemo(() => {
    return calls.filter((call) => {
      const q = searchQuery.toLowerCase();
      const clientName = (call.client?.name || "Customer").toLowerCase();
      const clientPhone = (call.client?.phone || "").toLowerCase();
      const agentName = (call.agent?.name || "Unassigned AI").toLowerCase();
      const statusStr = (call.status || "resolved").toLowerCase();

      const matchesSearch = clientName.includes(q) || clientPhone.includes(q) || agentName.includes(q);
      const matchesAssistant = selectedAssistant === "All Assistants" || agentName.includes(selectedAssistant.toLowerCase());

      let matchesStatus = true;
      if (selectedStatus !== "All Status") {
        const targetSt = selectedStatus.toLowerCase();
        if (targetSt === "resolved") {
          matchesStatus = statusStr.includes("resolv") || statusStr.includes("complet") || statusStr.includes("success");
        } else if (targetSt === "escalated") {
          matchesStatus = statusStr.includes("escalat") || statusStr.includes("fail") || statusStr.includes("reject");
        } else if (targetSt === "unanswered") {
          matchesStatus = statusStr.includes("unanswer") || statusStr.includes("miss") || statusStr.includes("no_answer");
        }
      }

      let matchesChannel = true;
      if (selectedChannel !== "All Channels") {
        const targetCh = selectedChannel.toLowerCase();
        const callCh = (call.channel || "voice").toLowerCase();
        matchesChannel = callCh === targetCh;
      }

      let matchesDate = true;
      if (appliedStartDate && appliedEndDate) {
        const callDate = new Date(call.createdAt).getTime();
        const start = new Date(appliedStartDate).getTime();
        const end = new Date(appliedEndDate).setHours(23, 59, 59, 999);
        matchesDate = callDate >= start && callDate <= end;
      }

      return matchesSearch && matchesAssistant && matchesStatus && matchesChannel && matchesDate;
    });
  }, [calls, searchQuery, selectedAssistant, selectedStatus, selectedChannel, appliedStartDate, appliedEndDate]);

  // Stats Logic
  const stats = useMemo(() => {
    const count = filteredCalls.length;
    if (count === 0) {
      return {
        totalConversations: "0",
        avgDuration: "0m 0s",
        aiResolution: "0.0%",
        escalationRate: "0.0%",
        sentimentScore: "0.0",
        totalMinutes: "0.00 mins"
      };
    }

    let totalSecs = 0;
    let resolvedCount = 0;
    let escalatedCount = 0;
    let sentimentSum = 0;

    filteredCalls.forEach(c => {
      const sec = Number(c.duration) || 0;
      totalSecs += sec;
      const st = (c.status || "resolved").toLowerCase();
      if (st.includes("resolv") || st.includes("complet") || st.includes("success") || st.includes("end")) {
        resolvedCount++;
      } else if (st.includes("escalat") || st.includes("fail") || st.includes("reject")) {
        escalatedCount++;
      }
      sentimentSum += Number(c.sentimentScore || 1.2);
    });

    const avgSecs = Math.round(totalSecs / count);
    const avgMins = Math.floor(avgSecs / 60);
    const remainSecs = avgSecs % 60;
    const totalMinutesFormatted = (totalSecs / 60).toFixed(2);
    const resRate = ((resolvedCount / count) * 100).toFixed(1);
    const escRate = ((escalatedCount / count) * 100).toFixed(1);
    const avgSentiment = (sentimentSum / count).toFixed(1);

    return {
      totalConversations: count.toLocaleString(),
      avgDuration: `${avgMins}m ${remainSecs}s`,
      aiResolution: `${resRate}%`,
      escalationRate: `${escRate}%`,
      sentimentScore: avgSentiment,
      totalMinutes: `${totalMinutesFormatted} mins`
    };
  }, [filteredCalls]);

  const handleRowClick = (callId: string) => {
    router.push(`/calls/${callId}`);
  };

  const formatDuration = (seconds: number) => {
    if (!seconds) return "0m 0s";
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}m ${s}s`;
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return "-";
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return "-";
    const hours = d.getHours().toString().padStart(2, '0');
    const mins = d.getMinutes().toString().padStart(2, '0');
    const day = d.getDate().toString().padStart(2, '0');
    const month = (d.getMonth() + 1).toString().padStart(2, '0');
    const year = d.getFullYear();
    return `${hours}:${mins}, ${day}-${month}-${year}`;
  };

  const handleApplyDateFilter = () => {
    setAppliedStartDate(startDateInput);
    setAppliedEndDate(endDateInput);
    setShowDatePicker(false);
  };

  const handleCancelDateFilter = () => {
    setStartDateInput("");
    setEndDateInput("");
    setAppliedStartDate("");
    setAppliedEndDate("");
    setShowDatePicker(false);
  };

  const handleExportData = () => {
    if (filteredCalls.length === 0) return;
    const jsonStr = JSON.stringify(filteredCalls, null, 2);
    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `conversation_logs_export_${Date.now()}.json`;
    a.click();
  };

  // TanStack Table setup
  const columnHelper = createColumnHelper<any>();
  const columns = useMemo(() => [
    columnHelper.accessor("client", {
      header: "Contact",
      cell: info => {
        const client = info.getValue();
        const dest = info.row.original.destinationNumber || "+91 00000 00000";
        const nameDisplay = client?.name || `Customer (${dest})`;
        const initials = nameDisplay.substring(0, 1).toUpperCase();
        return (
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center text-foreground font-bold text-xs shrink-0 border border-border">
              {initials}
            </div>
            <div>
              <p className="font-semibold text-foreground text-sm leading-tight">{nameDisplay}</p>
              <p className="text-muted-foreground text-xs font-mono mt-0.5">{client?.phone || dest}</p>
            </div>
          </div>
        );
      }
    }),
    columnHelper.accessor("channel", {
      header: "Channel",
      cell: info => (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-500 border border-indigo-500/20">
          <PhoneCall className="h-3 w-3 shrink-0" /> {info.getValue() || "Voice"}
        </span>
      )
    }),
    columnHelper.accessor("agent", {
      header: "Assistant",
      cell: info => (
        <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
          <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
          {info.getValue()?.name || "KJ Realtime"}
        </div>
      )
    }),
    columnHelper.accessor("createdAt", {
      header: "Call End Time",
      cell: info => formatDate(info.getValue())
    }),
    columnHelper.accessor("duration", {
      header: "Duration",
      cell: info => formatDuration(info.getValue())
    }),
    columnHelper.accessor("endedBy", {
      header: "Call Ended By",
      cell: info => (info.row.original.duration > 0 ? "Agent" : "User")
    }),
    columnHelper.accessor("status", {
      header: "Status",
      cell: info => {
        const statusStr = (info.getValue() || "resolved").toLowerCase();
        let badgeClass = "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20";
        let statusLabel = "Resolved";
        if (statusStr.includes("escalat") || statusStr.includes("fail") || statusStr.includes("reject")) {
          badgeClass = "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20";
          statusLabel = "Escalated";
        } else if (statusStr.includes("unanswer") || statusStr.includes("miss") || statusStr.includes("no_answer")) {
          badgeClass = "bg-muted text-muted-foreground border border-border";
          statusLabel = "Unanswered";
        } else if (statusStr.includes("ring") || statusStr.includes("init")) {
          badgeClass = "bg-blue-500/10 text-blue-500 border border-blue-500/20 animate-pulse";
          statusLabel = "Ringing";
        } else if (statusStr.includes("connect") || statusStr.includes("progress")) {
          badgeClass = "bg-indigo-500/10 text-indigo-500 border border-indigo-500/20";
          statusLabel = "Connected";
        }

        return (
          <span className={`inline-flex items-center justify-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${badgeClass}`}>
            {statusLabel}
          </span>
        );
      }
    }),
    columnHelper.display({
      id: "actions",
      header: () => <span className="block text-center">Actions</span>,
      cell: props => (
        <div className="flex items-center justify-center">
          <button 
            onClick={(e) => {
              e.stopPropagation();
              handleRowClick(props.row.original.id);
            }}
            className="p-1.5 rounded hover:bg-muted text-primary cursor-pointer transition-colors"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
          </button>
        </div>
      )
    })
  ], [calls]);

  const table = useReactTable({
    data: filteredCalls,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: {
        pageSize: 10
      }
    }
  });

  return (
    <div className="p-4 md:p-8 lg:p-10 max-w-7xl mx-auto space-y-8 pb-20 animate-in fade-in duration-500">
      
      {/* Title */}
      <div className="flex flex-col gap-1.5 pb-4 border-b border-border">
        <h1 className="text-3xl font-bold text-foreground tracking-tight">
          Conversation Logs
        </h1>
        <p className="text-muted-foreground text-sm font-medium">Outreach analytics, logs, and historical call archives.</p>
      </div>

      {/* Top Filters & Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto relative">
          
          {/* Channel Dropdown */}
          <div className="relative inline-block w-full sm:w-44">
            <select 
              value={selectedChannel}
              onChange={(e) => setSelectedChannel(e.target.value)}
              className="w-full appearance-none bg-card border border-border rounded-lg pl-3 pr-8 py-2 text-xs font-semibold text-foreground shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 cursor-pointer"
            >
              <option value="All Channels">All Channels</option>
              <option value="Voice">Voice</option>
              <option value="Chat">Chat</option>
              <option value="WhatsApp">WhatsApp</option>
              <option value="Email">Email</option>
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
          </div>

          {/* Assistant Dropdown */}
          <div className="relative inline-block w-full sm:w-48">
            <select 
              value={selectedAssistant}
              onChange={(e) => setSelectedAssistant(e.target.value)}
              className="w-full appearance-none bg-card border border-border rounded-lg pl-3 pr-8 py-2 text-xs font-semibold text-foreground shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 cursor-pointer truncate"
            >
              <option value="All Assistants">All Assistants</option>
              {availableAssistants.length === 0 ? (
                <option disabled>No agents created yet</option>
              ) : (
                availableAssistants.map((ast, idx) => (
                  <option key={idx} value={ast}>{ast}</option>
                ))
              )}
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
          </div>

          {/* Date Range Picker Popover */}
          <div className="relative inline-block w-full sm:w-auto" ref={datePickerRef}>
            <button 
              onClick={() => setShowDatePicker(!showDatePicker)}
              className={`flex items-center justify-between gap-2 bg-card border rounded-lg px-4 py-2 text-xs font-semibold shadow-sm hover:bg-muted/50 transition-colors w-full sm:w-48 ${
                appliedStartDate && appliedEndDate ? "border-indigo-500 text-indigo-600 dark:text-indigo-400 bg-indigo-500/5" : "border-border text-foreground"
              }`}
            >
              <div className="flex items-center gap-2 truncate">
                <Calendar className="h-4 w-4 text-muted-foreground shrink-0" />
                <span>{appliedStartDate && appliedEndDate ? `${appliedStartDate} to ${appliedEndDate}` : "Date Range"}</span>
              </div>
              {appliedStartDate && appliedEndDate && (
                <X 
                  className="h-3.5 w-3.5 text-muted-foreground hover:text-foreground ml-1" 
                  onClick={(e) => { e.stopPropagation(); handleCancelDateFilter(); }} 
                />
              )}
            </button>

            {showDatePicker && (
              <div className="absolute top-12 left-0 z-50 w-80 bg-popover text-popover-foreground rounded-lg shadow-xl border border-border p-5 space-y-4 text-left animate-in zoom-in-95 duration-200">
                <h3 className="text-xs font-bold text-foreground uppercase tracking-wider">Filter by Date Range</h3>
                
                <div className="space-y-3">
                  <div>
                    <label className="text-[10px] font-bold text-muted-foreground block mb-1">Start Date</label>
                    <div className="flex items-center gap-2">
                      <input 
                        type="date"
                        value={startDateInput}
                        onChange={(e) => setStartDateInput(e.target.value)}
                        className="flex-1 bg-background border border-border rounded-lg px-3 py-1.5 text-xs text-foreground focus:outline-none"
                      />
                      <span className="text-[11px] font-mono text-muted-foreground px-2 py-1.5 bg-muted rounded-lg border border-border">12:00 AM</span>
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-muted-foreground block mb-1">End Date</label>
                    <div className="flex items-center gap-2">
                      <input 
                        type="date"
                        value={endDateInput}
                        onChange={(e) => setEndDateInput(e.target.value)}
                        className="flex-1 bg-background border border-border rounded-lg px-3 py-1.5 text-xs text-foreground focus:outline-none"
                      />
                      <span className="text-[11px] font-mono text-muted-foreground px-2 py-1.5 bg-muted rounded-lg border border-border">11:59 PM</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                  <button 
                    onClick={handleCancelDateFilter}
                    className="px-3 py-1.5 text-xs font-semibold text-muted-foreground bg-background border border-border rounded-lg hover:bg-muted transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={handleApplyDateFilter}
                    className="px-3 py-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors shadow-sm cursor-pointer"
                  >
                    Apply
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Status Dropdown */}
          <div className="relative inline-block w-full sm:w-44">
            <select 
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full appearance-none bg-card border border-border rounded-lg pl-3 pr-8 py-2 text-xs font-semibold text-foreground shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 cursor-pointer"
            >
              <option value="All Status">All Status</option>
              <option value="Resolved">Resolved</option>
              <option value="Escalated">Escalated</option>
              <option value="Unanswered">Unanswered</option>
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
          {/* Search Box */}
          <div className="relative flex-1 sm:w-72">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input 
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by assistant or contact"
              className="w-full bg-card border border-border rounded-lg pl-10 pr-4 py-2 text-xs font-medium text-foreground shadow-sm focus:outline-none placeholder:text-muted-foreground"
            />
          </div>

          {/* Export Button */}
          <button 
            onClick={handleExportData}
            disabled={filteredCalls.length === 0}
            className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold px-4 py-2 rounded-lg transition-colors shadow-sm shrink-0 cursor-pointer"
          >
            Export Logs
          </button>
        </div>
      </div>

      {/* 6 Stat Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
        {[
          { label: "Total Conversations", value: stats.totalConversations, percent: "+8.2%", trend: "up" },
          { label: "Avg. Duration", value: stats.avgDuration, percent: "+2.1%", trend: "up" },
          { label: "AI Resolution %", value: stats.aiResolution, percent: "N/A", trend: "neutral" },
          { label: "Escalation Rate", value: stats.escalationRate, percent: "N/A", trend: "neutral" },
          { label: "Sentiment Score", value: stats.sentimentScore, percent: "N/A", trend: "neutral" },
          { label: "Total Minutes", value: stats.totalMinutes, percent: "N/A", trend: "neutral" }
        ].map((card, idx) => (
          <div key={idx} className="bg-card p-5 rounded-xl border border-border shadow-sm space-y-2">
            <p className="text-xs font-semibold text-muted-foreground">{card.label}</p>
            <h3 className="text-xl font-bold text-foreground">{card.value}</h3>
            <p className={`text-[10px] font-bold flex items-center gap-1 ${
              card.trend === "up" ? "text-emerald-500" : card.trend === "down" ? "text-rose-500" : "text-muted-foreground"
            }`}>
              {card.trend === "up" && <TrendingUp className="h-3 w-3" />}
              {card.trend === "down" && <TrendingDown className="h-3 w-3" />}
              {card.percent}
            </p>
          </div>
        ))}
      </div>

      {/* Main Table Container (TanStack Table) */}
      <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden flex flex-col">
        <div className="overflow-x-auto w-full">
          <Table>
            <TableHeader>
              {table.getHeaderGroups().map(headerGroup => (
                <TableRow key={headerGroup.id}>
                  {headerGroup.headers.map(header => (
                    <TableHead key={header.id} className="text-xs font-bold text-muted-foreground tracking-wider uppercase py-3 px-6">
                      {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={columns.length} className="py-16 text-center text-xs font-semibold text-muted-foreground">
                    <div className="flex items-center justify-center gap-2">
                      <div className="h-4 w-4 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                      Fetching conversation logs...
                    </div>
                  </TableCell>
                </TableRow>
              ) : table.getRowModel().rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={columns.length} className="py-20 text-center text-xs font-semibold text-muted-foreground">
                    <div className="flex flex-col items-center justify-center gap-3">
                      <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center">
                        <Phone className="h-5 w-5 text-muted-foreground" />
                      </div>
                      <p className="text-sm font-semibold text-foreground">No conversation logs found.</p>
                      <p className="text-xs text-muted-foreground max-w-sm">Outbound outreach records and summaries will compile here automatically once calls trigger.</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                table.getRowModel().rows.map(row => (
                  <TableRow 
                    key={row.id} 
                    onClick={() => handleRowClick(row.original.id)}
                    className="hover:bg-muted/40 transition-colors cursor-pointer text-xs"
                  >
                    {row.getVisibleCells().map(cell => (
                      <TableCell key={cell.id} className="py-4 px-6">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Table Footer / Pagination */}
        {filteredCalls.length > 0 && (
          <div className="p-4 sm:px-6 bg-card border-t border-border flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-xs font-semibold text-muted-foreground">
              Showing <span className="font-bold text-foreground">{table.getState().pagination.pageIndex * table.getState().pagination.pageSize + 1}</span> to <span className="font-bold text-foreground">{Math.min((table.getState().pagination.pageIndex + 1) * table.getState().pagination.pageSize, filteredCalls.length)}</span> of <span className="font-bold text-foreground">{filteredCalls.length}</span> entries
            </div>

            <div className="flex items-center gap-1.5">
              <button 
                disabled={!table.getCanPreviousPage()}
                onClick={() => table.previousPage()}
                className="h-8 px-3 rounded-lg border border-border text-xs font-semibold text-muted-foreground bg-background hover:bg-muted disabled:opacity-40 transition-colors flex items-center cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5 sm:mr-1" /> <span className="hidden sm:inline">Previous</span>
              </button>

              <div className="flex items-center gap-1">
                {Array.from({ length: table.getPageCount() }).map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => table.setPageIndex(idx)}
                    className={`h-8 w-8 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      table.getState().pagination.pageIndex === idx
                        ? "bg-indigo-600 text-white shadow-sm border border-indigo-700"
                        : "bg-background border border-border text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    {idx + 1}
                  </button>
                ))}
              </div>

              <button 
                disabled={!table.getCanNextPage()}
                onClick={() => table.nextPage()}
                className="h-8 px-3 rounded-lg border border-border text-xs font-semibold text-muted-foreground bg-background hover:bg-muted disabled:opacity-40 transition-colors flex items-center cursor-pointer"
              >
                <span className="hidden sm:inline">Next</span> <ChevronRight className="h-3.5 w-3.5 sm:ml-1" />
              </button>
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
