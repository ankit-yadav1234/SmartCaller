"use client";

import { useEffect, useState, use } from "react";
import { 
  Calendar, Clock, Bot, ArrowLeft, ArrowUpRight, ArrowDownLeft, 
  Activity, PhoneOutgoing, PhoneIncoming, User as UserIcon, Share2, Users2, Shuffle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import Link from "next/link";
import { io } from "socket.io-client";
import { BACKEND_URL, getApiUrl } from "@/lib/api";

export default function ClientDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [client, setClient] = useState<any>(null);
  const [calls, setCalls] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedTranscripts, setExpandedTranscripts] = useState<Record<string, boolean>>({});

  const toggleTranscript = (callId: string) => {
    setExpandedTranscripts(prev => ({ ...prev, [callId]: !prev[callId] }));
  };

  const handleAction = async (action: string) => {
    const activeCall = calls[0];
    if (!activeCall) {
      alert("No active or recent call session found to perform this action.");
      return;
    }

    if (action === 'Blind Transfer' || action === 'Warm Transfer') {
      const target = prompt(`Enter the number to ${action}:`, "+91");
      if (target) {
        try {
          const res = await fetch(getApiUrl('/calls/transfer'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              callId: activeCall.id,
              targetNumber: target,
              type: action.split(' ')[0].toUpperCase()
            })
          });
          if (res.ok) alert(`${action} initiated to ${target}`);
        } catch (err) {
          alert('Failed to initiate transfer');
        }
      }
    } else if (action === 'Conference') {
        const target = prompt("Enter the participant number to add to conference:", "+91");
        if (target) {
          try {
            const res = await fetch(getApiUrl('/calls/conference'), {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                callId: activeCall.id,
                participantNumber: target
              })
            });
            if (res.ok) alert(`Participant ${target} added to conference`);
          } catch (err) {
            alert('Failed to add to conference');
          }
        }
    }
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const clientRes = await fetch(getApiUrl('/clients'));
      if (clientRes.ok) {
        const clients = await clientRes.json();
        const found = clients.find((c: any) => c.id === id);
        setClient(found);
      }

      const callsRes = await fetch(getApiUrl(`/calls/client/${id}`));
      if (callsRes.ok) {
        setCalls(await callsRes.json());
      }
    } catch (error) {
      console.error("Failed to fetch details:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();

    const socket = io(BACKEND_URL);
    socket.on("call-updated", (updatedCall: any) => {
      if (updatedCall.clientId === id) {
        setCalls(prev => {
          const index = prev.findIndex(c => c.id === updatedCall.id);
          if (index !== -1) {
            const newCalls = [...prev];
            newCalls[index] = updatedCall;
            return newCalls;
          }
          return [updatedCall, ...prev];
        });
      }
    });

    return () => { socket.disconnect(); };
  }, [id]);

  if (loading) return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-background gap-4">
      <div className="h-10 w-10 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
      <p className="text-primary font-semibold tracking-wider uppercase text-xs">Syncing Contact Log...</p>
    </div>
  );

  if (!client) return <div className="p-20 text-foreground text-center">Contact not found.</div>;

  return (
    <div className="p-4 md:p-8 lg:p-10 max-w-7xl mx-auto space-y-8 pb-20 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-4 border-b border-border">
        <div className="flex items-center gap-4">
          <Link href="/agents-list">
            <Button variant="outline" size="icon" className="h-10 w-10 rounded-lg text-muted-foreground hover:text-foreground">
              <ArrowLeft className="h-4.5 w-4.5" />
            </Button>
          </Link>
          <div className="h-12 w-12 rounded-full bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-xl font-bold text-indigo-600 dark:text-indigo-400">
            {client.name?.[0]?.toUpperCase()}
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground tracking-tight">{client.name}</h1>
            <p className="text-xs text-muted-foreground mt-0.5 font-mono">{client.phone}</p>
          </div>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          <div className="bg-card text-card-foreground border border-border px-4 py-2 rounded-xl flex flex-col min-w-[100px] shadow-sm">
            <span className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">Total Duration</span>
            <span className="text-sm font-bold text-foreground mt-0.5">
              {Math.floor(calls.reduce((acc, c) => acc + (c.duration || 0), 0) / 60)}m {calls.reduce((acc, c) => acc + (c.duration || 0), 0) % 60}s
            </span>
          </div>
          <div className="bg-card text-card-foreground border border-border px-4 py-2 rounded-xl flex flex-col min-w-[100px] shadow-sm">
            <span className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">Sessions</span>
            <span className="text-sm font-bold text-foreground mt-0.5">{calls.length}</span>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center gap-3">
        <Button 
          onClick={() => handleAction('Blind Transfer')}
          variant="outline"
          className="rounded-lg h-10 px-4 font-semibold text-xs border-border"
        >
          <Shuffle className="mr-2 h-4 w-4 text-orange-500" /> Blind Transfer
        </Button>
        <Button 
          onClick={() => handleAction('Warm Transfer')}
          variant="outline"
          className="rounded-lg h-10 px-4 font-semibold text-xs border-border"
        >
          <Share2 className="mr-2 h-4 w-4 text-indigo-500" /> Warm Transfer
        </Button>
        <Button 
          onClick={() => handleAction('Conference')}
          variant="outline"
          className="rounded-lg h-10 px-4 font-semibold text-xs border-border"
        >
          <Users2 className="mr-2 h-4 w-4 text-emerald-500" /> Conference Participant
        </Button>
      </div>

      <Separator />

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="p-6 bg-card border-border shadow-sm space-y-4">
           <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-lg bg-indigo-500/10 flex items-center justify-center text-indigo-500 border border-indigo-500/20">
                 <PhoneIncoming className="h-4.5 w-4.5" />
              </div>
              <p className="text-muted-foreground font-semibold uppercase tracking-wider text-[10px]">Inbound Calls</p>
           </div>
           <p className="text-2xl font-bold text-foreground">{calls.filter(c => c.callType === 'INBOUND').length} sessions</p>
        </Card>
        <Card className="p-6 bg-card border-border shadow-sm space-y-4">
           <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-lg bg-purple-500/10 flex items-center justify-center text-purple-500 border border-purple-500/20">
                 <PhoneOutgoing className="h-4.5 w-4.5" />
              </div>
              <p className="text-muted-foreground font-semibold uppercase tracking-wider text-[10px]">Outbound Calls</p>
           </div>
           <p className="text-2xl font-bold text-foreground">{calls.filter(c => c.callType === 'OUTBOUND').length} sessions</p>
        </Card>
        <Card className="p-6 bg-card border-border shadow-sm space-y-4">
           <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-500 border border-emerald-500/20">
                 <Activity className="h-4.5 w-4.5" />
              </div>
              <p className="text-muted-foreground font-semibold uppercase tracking-wider text-[10px]">Last Session Status</p>
           </div>
           <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 capitalize">{calls[0]?.status?.toLowerCase() || 'Idle'}</p>
        </Card>
      </div>

      {/* History */}
      <div className="space-y-6">
        <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
          Call Activity Logs
          <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-pulse" />
        </h2>

        <div className="space-y-4">
          {calls.length === 0 ? (
            <div className="p-12 text-center border border-dashed border-border rounded-xl text-muted-foreground">
              No calling activity recorded.
            </div>
          ) : (
            calls.map((call) => (
              <div key={call.id} className="bg-card text-card-foreground border border-border rounded-xl p-5 hover:border-indigo-500/20 transition-all shadow-sm">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                  <div className="flex items-center gap-4 flex-1">
                     <div className={`h-11 w-11 rounded-lg flex items-center justify-center border transition-all ${
                       call.callType === 'INBOUND' 
                        ? 'bg-purple-500/10 border-purple-500/20 text-purple-500' 
                        : 'bg-indigo-500/10 border-indigo-500/20 text-indigo-500'
                     }`}>
                        {call.callType === 'INBOUND' ? <ArrowDownLeft className="h-5 w-5" /> : <ArrowUpRight className="h-5 w-5" />}
                     </div>
                     <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-foreground text-sm">
                            {call.callType === 'INBOUND' ? 'Inbound Call' : 'Outbound Campaign'}
                          </span>
                          <Badge variant="outline" className={`font-bold text-[9px] uppercase px-2 py-0 rounded ${
                            ['CONNECTED', 'COMPLETED'].includes(call.status?.toUpperCase()) ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20' : 
                            ['REJECTED', 'FAILED'].includes(call.status?.toUpperCase()) ? 'bg-rose-500/10 text-rose-500 border-rose-500/20' :
                            call.status?.toUpperCase() === 'MISSED' ? 'bg-orange-500/10 text-orange-500 border-orange-500/20' :
                            ['RINGING', 'IN_PROGRESS', 'INITIATED'].includes(call.status?.toUpperCase()) ? 'bg-blue-500/10 text-blue-500 border-blue-500/20 animate-pulse' :
                            'bg-muted text-muted-foreground border-border'
                          }`}>
                            {call.status}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-4 text-[10px] text-muted-foreground font-semibold">
                          <span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> {new Date(call.createdAt).toLocaleString()}</span>
                          <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {call.duration || 0}s duration</span>
                          <span className="flex items-center gap-1"><Bot className="h-3.5 w-3.5" /> {call.agent?.name}</span>
                        </div>
                     </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="px-3 py-1.5 bg-muted rounded-lg border border-border/80 flex flex-col items-center min-w-[70px]">
                      <span className="text-[9px] text-indigo-500 dark:text-indigo-400 font-bold uppercase tracking-wider">AI Score</span>
                      <span className="text-sm font-bold text-foreground mt-0.5">{call.responseScore || '0'}%</span>
                    </div>
                    <Button 
                      onClick={() => toggleTranscript(call.id)}
                      variant="outline" 
                      className={`h-10 px-4 font-semibold text-xs rounded-lg transition-all border-border`}
                    >
                      {expandedTranscripts[call.id] ? 'Hide Transcript' : 'View Transcript'}
                    </Button>
                  </div>
                </div>

                {call.summary && (
                  <div className="mt-4 p-4 bg-muted/40 rounded-lg border border-border/60">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">AI Session Insight</p>
                    <p className="text-xs text-foreground font-medium leading-relaxed italic">
                      "{call.summary}"
                    </p>
                  </div>
                )}

                {expandedTranscripts[call.id] && (
                  <div className="mt-4 p-5 bg-muted rounded-lg border border-border/50 animate-in fade-in duration-200">
                     <div className="flex items-center justify-between mb-3">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Raw Conversation Transcript</span>
                        <Button variant="ghost" size="sm" className="h-7 text-xs font-semibold" onClick={() => {
                           navigator.clipboard.writeText(call.transcript || "");
                           alert("Transcript copied!");
                        }}>Copy Text</Button>
                     </div>
                     <div className="text-foreground text-xs leading-relaxed whitespace-pre-wrap font-mono bg-background border border-border/60 p-4 rounded-lg">
                        {call.transcript || "No transcript data available for this session."}
                     </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
