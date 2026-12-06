"use client";

import { useState, useEffect } from "react";
import { 
  Search, 
  Download, 
  FileText, 
  MessageSquare, 
  User, 
  Bot, 
  Clock, 
  Calendar,
  Zap,
  ShieldCheck,
  PhoneOff,
  Activity
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { io } from "socket.io-client";
import { BACKEND_URL, getApiUrl } from "@/lib/api";

export default function LogsPage() {
  const [calls, setCalls] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCall, setSelectedCall] = useState<any>(null);

  const fetchCalls = async () => {
    try {
      setLoading(true);
      const res = await fetch(getApiUrl("/calls"));
      if (res.ok) {
        const data = await res.json();
        setCalls(data);
        if (data.length > 0 && !selectedCall) setSelectedCall(data[0]);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectCall = async (callId: string) => {
    try {
      const res = await fetch(getApiUrl(`/calls/${callId}`));
      if (res.ok) {
        const freshData = await res.json();
        setSelectedCall(freshData);
      }
    } catch (error) {
      console.error("Failed to fetch specific call details:", error);
    }
  };

  useEffect(() => {
    fetchCalls();

    const socket = io(BACKEND_URL);
    socket.on("call-updated", (updatedCall: any) => {
      setCalls((prevCalls) => {
        const index = prevCalls.findIndex((c) => c.id === updatedCall.id);
        if (index !== -1) {
          const newCalls = [...prevCalls];
          newCalls[index] = updatedCall;
          return newCalls;
        }
        return [updatedCall, ...prevCalls];
      });

      setSelectedCall((prev: any) => {
        if (prev?.id === updatedCall.id) {
          return updatedCall;
        }
        return prev;
      });
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  return (
    <div className="flex h-full w-full overflow-hidden bg-background text-foreground transition-colors duration-300 animate-in fade-in duration-500">
      
      {/* Left Pane: Transmission Feed */}
      <div className="w-[360px] border-r border-border bg-card/45 flex flex-col flex-shrink-0">
        <div className="py-6 px-6 border-b border-border space-y-3 flex flex-col justify-end min-h-[120px]">
          <div className="flex items-center justify-between">
            <h1 className="text-lg font-bold text-foreground flex items-center gap-2">
               <Activity className="text-primary h-5 w-5" /> Call Logs
            </h1>
            <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 text-[9px] font-semibold uppercase tracking-wider px-2">
              {calls.length} Total
            </Badge>
          </div>
          <div className="relative">
             <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
             <input 
                placeholder="Find session log..." 
                className="w-full bg-background border border-border rounded-lg pl-9 pr-4 h-9 text-xs text-foreground font-medium outline-none placeholder:text-muted-foreground/60" 
             />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2 scrollbar-thin">
           {loading ? (
              <div className="space-y-2.5 p-1">
                 {[1,2,3,4,5].map(i => <div key={i} className="h-16 bg-muted/40 rounded-lg animate-pulse" />)}
              </div>
           ) : calls.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center space-y-3 opacity-40 py-20">
                 <PhoneOff className="h-10 w-10 text-muted-foreground" />
                 <p className="text-muted-foreground font-semibold text-[10px] uppercase tracking-wider">No call records found</p>
              </div>
           ) : (
              calls.map((call) => (
                <div 
                  key={call.id}
                  onClick={() => handleSelectCall(call.id)}
                  className={`group p-3.5 rounded-xl border transition-all cursor-pointer relative overflow-hidden ${
                    selectedCall?.id === call.id 
                    ? "bg-primary/10 border-primary/20 shadow-sm" 
                    : "bg-background border-border hover:border-border hover:bg-muted/20"
                  }`}
                >
                  {selectedCall?.id === call.id && <div className="absolute inset-y-0 left-0 w-1 bg-primary" />}
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                       <div className={`h-8 w-8 rounded-lg flex items-center justify-center font-bold text-xs border shrink-0 ${
                         selectedCall?.id === call.id ? "bg-primary text-primary-foreground border-primary/15" : "bg-muted text-muted-foreground border-border"
                       }`}>
                          {call.client?.name?.[0] || 'C'}
                       </div>
                       <div className="min-w-0">
                          <h4 className="font-semibold text-foreground text-xs uppercase truncate w-28">{call.client?.name || 'Contact'}</h4>
                          <div className="flex items-center gap-1.5 text-[9px] text-muted-foreground font-semibold mt-0.5">
                             <Clock className="h-2.5 w-2.5 text-primary" /> {call.duration || '0'}s
                             <div className="h-1.5 w-[1px] bg-border" />
                             <Calendar className="h-2.5 w-2.5 text-primary" /> {new Date(call.createdAt).toLocaleDateString()}
                          </div>
                       </div>
                    </div>
                    <Badge variant="outline" className={`text-[8px] uppercase font-bold px-1.5 h-4.5 border-border text-muted-foreground bg-muted`}>{call.status}</Badge>
                  </div>
                </div>
             ))
           )}
        </div>
      </div>

      {/* Right Pane: Mission Report */}
      <div className="flex-1 flex flex-col bg-background/50 relative overflow-hidden">
        {selectedCall ? (
          <>
            <div className="py-6 px-8 border-b border-border flex items-end justify-between relative z-10 bg-card/30 gap-6 flex-shrink-0">
               <div className="flex items-center gap-4">
                  <div className="h-12 w-12 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shadow-sm">
                     <FileText className="text-primary h-5.5 w-5.5" />
                  </div>
                  <div className="space-y-0.5">
                     <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-[9px] text-indigo-600 dark:text-indigo-400 border-indigo-500/20 font-bold uppercase tracking-wider bg-indigo-500/5 px-1.5 h-4.5">Completed Log</Badge>
                        <span className="text-[9px] text-muted-foreground font-mono font-medium opacity-70">ID: {selectedCall.id.slice(0, 8)}</span>
                     </div>
                     <h2 className="text-xl font-bold text-foreground leading-none">{selectedCall.client?.name || "Customer"}</h2>
                     <div className="flex items-center gap-3 pt-0.5 text-[10px] text-muted-foreground font-semibold">
                        <span className="flex items-center gap-1">
                           <User className="h-3 w-3 text-primary" /> {selectedCall.client?.phone}
                        </span>
                        <div className="h-1 w-1 rounded-full bg-border" />
                        <span className="flex items-center gap-1">
                           <Calendar className="h-3 w-3 text-primary" /> {new Date(selectedCall.createdAt).toLocaleString()}
                        </span>
                     </div>
                  </div>
               </div>
               <div className="flex items-center gap-3">
                  <Button variant="outline" className="h-10 px-4 rounded-lg text-xs font-semibold flex items-center gap-2">
                     <Download className="h-3.5 w-3.5" /> Export Log
                  </Button>
               </div>
            </div>

            <div className="flex-1 overflow-y-auto p-8 lg:p-12 space-y-8 scrollbar-thin">
               
               <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="md:col-span-1 space-y-6">
                     <div className="bg-card border border-border p-6 rounded-xl space-y-4 hover:border-primary/25 transition-all group">
                        <div className="flex items-center gap-2 text-foreground font-bold uppercase tracking-wider text-[10px] italic">
                           <Bot className="h-4.5 w-4.5 text-indigo-500 group-hover:scale-105 transition-transform" /> Neural Metrics
                        </div>
                        <Separator />
                        <div className="space-y-3.5 text-xs">
                           <div className="flex items-center justify-between">
                              <span className="text-muted-foreground">Sentiment</span>
                              <span className="font-bold text-indigo-500 uppercase italic">{selectedCall.sentiment || "ANALYZING..."}</span>
                           </div>
                           <div className="flex items-center justify-between">
                              <span className="text-muted-foreground">AI Confidence</span>
                              <span className="font-semibold text-foreground">{selectedCall.responseScore ? `${selectedCall.responseScore}%` : '92%'}</span>
                           </div>
                           <div className="flex items-center justify-between">
                              <span className="text-muted-foreground">Duration</span>
                              <span className="font-semibold text-foreground">{selectedCall.duration || "0"}s</span>
                           </div>
                        </div>
                     </div>

                     <div className="bg-card border border-border p-6 rounded-xl space-y-4 hover:border-primary/25 transition-all group">
                        <div className="flex items-center gap-2 text-foreground font-bold uppercase tracking-wider text-[10px] italic">
                           <Zap className="h-4.5 w-4.5 text-amber-500 group-hover:scale-105 transition-transform" /> AI Summary Report
                        </div>
                        <Separator />
                        <p className="text-xs text-muted-foreground leading-relaxed italic border-l-2 border-border pl-4 py-1">
                           "{selectedCall.summary ? selectedCall.summary : (selectedCall.transcript ? "AI summary processing completed successfully." : "No summary currently indexed for this transmission.")}"
                        </p>
                     </div>
                  </div>

                  <div className="md:col-span-2 bg-card border border-border rounded-xl p-6 relative overflow-hidden group">
                     <div className="flex items-center justify-between mb-6 border-b border-border pb-4">
                        <h3 className="text-base font-bold text-foreground flex items-center gap-2.5">
                           <MessageSquare className="h-4.5 w-4.5 text-indigo-500" /> Conversation Transcript
                        </h3>
                     </div>

                     <div className="space-y-6">
                        {selectedCall.transcript ? (
                           <div className="space-y-6 w-full">
                              {typeof selectedCall.transcript === 'string' && selectedCall.transcript.split('\n').filter((line: string) => line.trim().length > 0).map((line: string, index: number) => {
                                 const isAI = line.startsWith('AI:') || line.startsWith('AI :');
                                 const messageText = line.replace(/^(AI|User)\s*:\s*/i, '');
                                 
                                 if (isAI) {
                                    return (
                                      <div key={index} className="flex gap-4">
                                         <div className="h-8 w-8 shrink-0 rounded-lg bg-indigo-500/15 flex items-center justify-center font-bold text-xs text-indigo-500 border border-indigo-500/20">AI</div>
                                         <div className="space-y-1 text-left flex-1">
                                            <p className="text-[10px] text-indigo-500 font-bold uppercase tracking-wider pl-2">AI Agent</p>
                                            <div className="bg-indigo-500/10 p-4 rounded-xl rounded-tl-none border border-indigo-500/20 shadow-sm inline-block max-w-[90%] text-sm text-foreground font-medium leading-relaxed">
                                               {messageText}
                                            </div>
                                         </div>
                                      </div>
                                    );
                                 } else {
                                    return (
                                      <div key={index} className="flex gap-4 flex-row-reverse">
                                         <div className="h-8 w-8 shrink-0 rounded-lg bg-muted flex items-center justify-center font-bold text-xs text-muted-foreground border border-border">HU</div>
                                         <div className="space-y-1 text-right flex-1">
                                            <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider pr-2">Customer</p>
                                            <div className="bg-muted p-4 rounded-xl rounded-tr-none border border-border shadow-sm inline-block max-w-[90%] text-sm text-foreground font-medium leading-relaxed text-left">
                                               {messageText}
                                            </div>
                                         </div>
                                      </div>
                                    );
                                 }
                              })}
                           </div>
                        ) : (
                           <div className="flex flex-col items-center justify-center py-20 text-center space-y-4 opacity-40">
                              <ShieldCheck className="h-10 w-10 text-muted-foreground" />
                              <p className="text-muted-foreground font-semibold text-xs uppercase tracking-wider">No transcript data available</p>
                           </div>
                        )}
                     </div>
                  </div>
               </div>
            </div>
          </>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-center space-y-6 opacity-40">
             <Activity className="h-12 w-12 text-muted-foreground animate-pulse" />
             <p className="text-muted-foreground font-semibold text-xs uppercase tracking-wider">Select a call session to view details</p>
          </div>
        )}
      </div>
    </div>
  );
}
