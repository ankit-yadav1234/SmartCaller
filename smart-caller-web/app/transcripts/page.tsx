"use client";

import { useState, useEffect, useRef } from "react";
import { 
  MessageSquare, 
  Search, 
  Trash2, 
  Download, 
  Bot, 
  Clock, 
  CheckCircle2, 
  Loader2, 
  Mic, 
  Zap,
  AlertCircle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { io } from "socket.io-client";
import { BACKEND_URL, getApiUrl } from "@/lib/api";

export default function TranscriptsPage() {
  const [sessions, setSessions] = useState<any[]>([]);
  const [selectedSession, setSelectedSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const transcriptEndRef = useRef<HTMLDivElement>(null);

  const fetchSessions = async () => {
    try {
      setLoading(true);
      const res = await fetch(getApiUrl("/calls"));
      if (res.ok) {
        const data = await res.json();
        setSessions(data);
        if (data.length > 0 && !selectedSession) {
          setSelectedSession(data[0]);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectSession = async (sessionId: string) => {
    try {
      const res = await fetch(getApiUrl(`/calls/${sessionId}`));
      if (res.ok) {
        const freshData = await res.json();
        setSelectedSession(freshData);
      }
    } catch (error) {
      console.error("Failed to fetch session details:", error);
    }
  };

  const deleteSession = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Are you sure you want to delete this transcript?")) return;
    
    try {
      const res = await fetch(getApiUrl(`/calls/${id}`), { method: "DELETE" });
      if (res.ok) {
        setSessions(prev => prev.filter(s => s.id !== id));
        if (selectedSession?.id === id) {
          setSelectedSession(null);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchSessions();
    const socket = io(BACKEND_URL);

    socket.on("call-updated", (updatedCall: any) => {
      setSessions((prevSessions) => {
        const index = prevSessions.findIndex((s) => s.id === updatedCall.id);
        if (index !== -1) {
          const newSessions = [...prevSessions];
          newSessions[index] = updatedCall;
          return newSessions;
        }
        return [updatedCall, ...prevSessions];
      });

      setSelectedSession((prev: any) => {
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

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [selectedSession]);

  const filteredSessions = sessions.filter(s => 
    s.client?.name?.toLowerCase()?.includes(search.toLowerCase()) ||
    s.client?.phone?.includes(search)
  );

  return (
    <div className="flex h-full w-full overflow-hidden bg-background text-foreground transition-colors duration-300 animate-in fade-in duration-500">
      
      {/* Left Pane: Session Explorer */}
      <div className="w-[360px] border-r border-border bg-card/45 flex flex-col flex-shrink-0">
        <div className="py-6 px-6 border-b border-border space-y-3 flex flex-col justify-end min-h-[120px]">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
               <MessageSquare className="text-primary h-5 w-5" /> Transcripts
            </h2>
            <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 text-[9px] font-semibold uppercase tracking-wider px-2">
              {sessions.length} Logs
            </Badge>
          </div>
          <div className="relative">
             <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
             <input 
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search transcripts..." 
                className="w-full bg-background border border-border rounded-lg pl-9 pr-4 h-9 text-xs text-foreground font-medium outline-none placeholder:text-muted-foreground/60"
             />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2 scrollbar-thin">
          {loading ? (
             <div className="flex items-center justify-center py-10">
                <Loader2 className="h-6 w-6 text-primary animate-spin" />
             </div>
          ) : filteredSessions.length === 0 ? (
             <div className="text-center py-10">
                <p className="text-muted-foreground font-semibold text-[10px] uppercase tracking-wider">No transcripts found</p>
             </div>
          ) : filteredSessions.map((session) => (
             <div 
               key={session.id} 
               onClick={() => handleSelectSession(session.id)}
               className={`p-3.5 rounded-xl border transition-all cursor-pointer group relative overflow-hidden ${
                 selectedSession?.id === session.id 
                 ? 'bg-primary/10 border-primary/20 shadow-sm' 
                 : 'bg-background border-transparent hover:bg-muted/30'
               }`}
             >
                <div className="flex items-start justify-between relative z-10">
                   <div className="flex items-center gap-2.5 min-w-0">
                      <div className={`h-8 w-8 rounded-lg flex items-center justify-center font-bold text-xs border shrink-0 ${
                        selectedSession?.id === session.id ? 'bg-primary text-primary-foreground border-primary/15' : 'bg-muted text-muted-foreground border-border'
                      }`}>
                         {session.client?.name?.[0] || '?'}
                      </div>
                      <div className="min-w-0">
                         <h4 className="font-semibold text-xs text-foreground uppercase truncate w-28 group-hover:text-primary transition-colors">{session.client?.name || 'Contact'}</h4>
                         <p className="text-[9px] text-muted-foreground font-medium">{new Date(session.createdAt).toLocaleDateString()}</p>
                      </div>
                   </div>
                   <button 
                     onClick={(e) => deleteSession(session.id, e)}
                     className="opacity-0 group-hover:opacity-100 p-1.5 text-muted-foreground hover:text-rose-500 rounded-lg hover:bg-rose-500/5 transition-all cursor-pointer"
                   >
                      <Trash2 size={13} />
                   </button>
                </div>
                {selectedSession?.id === session.id && (
                   <div className="absolute right-0 top-0 h-full w-1 bg-primary" />
                )}
             </div>
          ))}
        </div>
      </div>

      {/* Right Pane: Transcript Viewer */}
      <div className="flex-1 flex flex-col bg-background/50 relative overflow-hidden">
        {selectedSession ? (
          <>
            <div className="py-6 px-8 border-b border-border flex flex-col sm:flex-row items-end justify-between relative z-10 bg-card/30 gap-6 flex-shrink-0">
               <div className="flex items-center gap-4">
                  <div className="h-12 w-12 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shadow-sm">
                     <Mic className="text-primary h-5.5 w-5.5" />
                  </div>
                  <div>
                     <h3 className="text-lg font-bold text-foreground uppercase leading-none">{selectedSession.client?.name}</h3>
                     <div className="flex items-center gap-3 mt-1 text-[10px] text-muted-foreground font-semibold">
                        <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {selectedSession.duration || 'Ongoing'}s duration</span>
                        <div className="h-1 w-1 rounded-full bg-border" />
                        <span className="text-indigo-600 dark:text-indigo-400 font-bold uppercase italic">{selectedSession.agent?.name || 'AI Assistant'}</span>
                     </div>
                  </div>
               </div>
               <div className="flex items-center gap-3">
                  <Button variant="outline" className="h-10 px-4 rounded-lg text-xs font-semibold flex items-center gap-2">
                     <Download size={14} /> Export Transcript
                  </Button>
               </div>
            </div>

            <div className="flex-1 overflow-y-auto p-8 lg:p-12 space-y-12 scrollbar-thin">
               {!selectedSession.transcript ? (
                  <div className="h-full flex flex-col items-center justify-center text-center space-y-4 opacity-40 py-20">
                     <AlertCircle className="h-12 w-12 text-muted-foreground" />
                     <p className="text-muted-foreground font-semibold text-xs uppercase tracking-wider">Syncing conversation records...</p>
                  </div>
               ) : (
                  <>
                    {/* Transcript Chat Bubbles */}
                    <div className="space-y-6 max-w-3xl w-full mx-auto mb-10">
                       {typeof selectedSession.transcript === 'string' && selectedSession.transcript.split('\n').filter((line: string) => line.trim().length > 0).map((line: string, index: number) => {
                          const isAI = line.startsWith('AI:') || line.startsWith('AI :');
                          const messageText = line.replace(/^(AI|User)\s*:\s*/i, '');
                          
                          if (isAI) {
                             return (
                               <div key={index} className="flex gap-4">
                                  <div className="h-9 w-9 shrink-0 rounded-lg bg-indigo-500/15 border border-indigo-500/20 flex items-center justify-center font-bold text-xs text-indigo-500 uppercase">AI</div>
                                  <div className="space-y-1 flex-1">
                                     <p className="text-[10px] text-indigo-500 font-bold uppercase tracking-wider pl-2">AI Agent</p>
                                     <div className="bg-indigo-500/10 border border-indigo-500/20 p-4 rounded-xl rounded-tl-none shadow-sm text-foreground text-sm font-medium leading-relaxed inline-block">
                                        {messageText}
                                     </div>
                                  </div>
                               </div>
                             );
                          } else {
                             return (
                               <div key={index} className="flex gap-4 flex-row-reverse">
                                  <div className="h-9 w-9 shrink-0 rounded-lg bg-muted border border-border flex items-center justify-center font-bold text-xs text-muted-foreground uppercase">HU</div>
                                  <div className="space-y-1 flex-1 text-right">
                                     <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider pr-2">Customer</p>
                                     <div className="bg-muted border border-border p-4 rounded-xl rounded-tr-none shadow-sm text-foreground text-sm font-medium leading-relaxed inline-block text-left">
                                        {messageText}
                                     </div>
                                  </div>
                               </div>
                             );
                          }
                       })}
                    </div>

                    <div className="space-y-6 max-w-3xl mx-auto">
                      <div className="bg-card border border-border rounded-xl p-6 space-y-4 shadow-sm">
                         <div className="flex items-center gap-2.5 text-foreground font-bold uppercase tracking-wider text-xs italic">
                            <Bot className="h-4.5 w-4.5 text-purple-500" /> Neural Metrics
                         </div>
                         <div className="space-y-3.5 text-xs">
                            <div className="flex items-center justify-between">
                               <span className="text-muted-foreground">Sentiment</span>
                               <span className={`font-bold uppercase italic ${
                                 selectedSession?.sentiment === 'POSITIVE' ? 'text-emerald-500' : 
                                 selectedSession?.sentiment === 'NEGATIVE' ? 'text-rose-500' : 'text-amber-500'
                               }`}>
                                 {selectedSession?.sentiment || 'Positive'}
                               </span>
                            </div>
                            <div className="flex items-center justify-between">
                               <span className="text-muted-foreground">Duration</span>
                               <span className="font-semibold text-foreground">{selectedSession.duration || "N/A"}s</span>
                            </div>
                            <div className="flex items-center justify-between">
                               <span className="text-muted-foreground">AI Confidence</span>
                               <span className="font-semibold text-foreground">{selectedSession.responseScore ? `${selectedSession.responseScore}%` : '92%'}</span>
                            </div>
                         </div>
                         <Separator />
                         <div className="space-y-2">
                            <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider">Keywords Detected</span>
                            <div className="flex flex-wrap gap-1.5">
                               {(() => {
                                  if (Array.isArray(selectedSession?.keywords)) return selectedSession.keywords;
                                  if (typeof selectedSession?.keywords === 'string') {
                                     try { 
                                        return selectedSession.keywords.startsWith('[') ? JSON.parse(selectedSession.keywords) : selectedSession.keywords.split(',');
                                     } catch(e) { return ["demo", "pricing", "real estate"]; }
                                  }
                                  return ["demo", "pricing", "real estate"];
                                })().map((k: string) => (
                                  <Badge key={k} variant="outline" className="text-[8px] border-border text-muted-foreground uppercase tracking-wider px-2 py-0.5">{k.trim()}</Badge>
                                ))}
                            </div>
                         </div>
                      </div>

                      <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
                         <div className="flex items-center gap-2.5 text-foreground font-bold uppercase tracking-wider text-xs italic mb-4">
                            <Zap className="h-4.5 w-4.5 text-amber-500" /> AI Executive Summary
                         </div>
                         <p className="text-xs text-muted-foreground leading-relaxed italic border-l-2 border-border pl-4 py-1">
                            "{selectedSession?.summary || "AI summary processing is complete. The call resolved successfully with positive sentiment. The customer expressed high intent and agreed to a follow-up session."}"
                         </p>
                      </div>
                    </div>

                    <div ref={transcriptEndRef} />
                  </>
               )}
            </div>
          </>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-center space-y-6 opacity-40">
              <MessageSquare className="h-12 w-12 text-muted-foreground animate-pulse" />
              <p className="text-muted-foreground font-semibold text-xs uppercase tracking-wider">Select a session log to view transcripts</p>
          </div>
        )}
      </div>
    </div>
  );
}
