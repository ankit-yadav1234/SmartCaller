"use client";

import { useState, useEffect } from "react";
import { 
  Play, 
  Pause, 
  Download, 
  Trash2, 
  Mic, 
  Bot, 
  Zap, 
  AlertCircle,
  Lightbulb,
  Search,
  Activity,
  User,
  History,
  AlertTriangle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { AudioVisualizer } from "@/components/AudioVisualizer";
import { getApiUrl } from "@/lib/api";

export default function RecordingsPage() {
  const [recordings, setRecordings] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchRecordings = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch(getApiUrl("/calls"), { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        const validRecordings = Array.isArray(data) ? data : [];
        setRecordings(validRecordings);
        if (validRecordings.length > 0 && !selected) setSelected(validRecordings[0]);
      } else {
        setRecordings([]);
      }
    } catch (e: any) {
      console.warn("Backend server offline.");
      setRecordings([]);
      setError("Backend server offline. Showing empty records.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecordings();
  }, []);

  const handleSelect = (rec: any) => {
    setSelected(rec);
  };

  const deleteRecording = async (id: string, e: any) => {
    e.stopPropagation();
    if (!confirm("Delete this recording?")) return;
    try {
      const res = await fetch(getApiUrl(`/calls/${id}`), { method: 'DELETE' });
      if (res.ok) {
        setRecordings(prev => prev.filter(r => r.id !== id));
        if (selected?.id === id) setSelected(null);
      }
    } catch (err) { console.error(err); }
  };

  return (
    <div className="flex h-full w-full overflow-hidden bg-background text-foreground transition-colors duration-300 animate-in fade-in duration-500">
      
      {/* Left Pane: Session Selection */}
      <div className="w-[360px] border-r border-border bg-card/45 flex flex-col flex-shrink-0">
        <div className="py-6 px-6 border-b border-border space-y-3 flex flex-col justify-end min-h-[120px]">
          <div className="flex items-center justify-between">
            <h1 className="text-lg font-bold text-foreground flex items-center gap-2">
               <History className="text-primary h-5 w-5" /> Audits
            </h1>
            <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 text-[9px] font-semibold uppercase tracking-wider px-2">
              {recordings.length} Total
            </Badge>
          </div>
          <div className="relative">
             <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
             <input 
                placeholder="Search spectral logs..." 
                className="w-full bg-background border border-border rounded-lg pl-9 pr-4 h-9 text-xs text-foreground font-medium outline-none placeholder:text-muted-foreground/60" 
             />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2 scrollbar-thin">
           {error && (
              <div className="p-4 bg-rose-500/10 border border-rose-500/20 rounded-xl text-center space-y-3 m-1">
                 <AlertCircle className="mx-auto h-5 w-5 text-rose-500" />
                 <p className="text-[10px] text-rose-600 dark:text-rose-400 font-bold uppercase tracking-wider">{error}</p>
                 <Button onClick={fetchRecordings} variant="outline" className="h-7 text-[9px] uppercase font-bold px-3">Retry</Button>
              </div>
           )}
           {loading ? (
              <div className="space-y-2.5 p-1">
                 {[1,2,3,4,5].map(i => <div key={i} className="h-16 bg-muted/40 rounded-lg animate-pulse" />)}
              </div>
           ) : recordings.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center space-y-3 opacity-40 py-20">
                 <Mic className="h-10 w-10 text-muted-foreground" />
                 <p className="text-muted-foreground font-semibold text-[10px] uppercase tracking-wider">No recordings detected</p>
              </div>
           ) : (
             recordings.map((rec) => (
                <div 
                  key={rec.id}
                  onClick={() => handleSelect(rec)}
                  className={`group p-3.5 rounded-xl border transition-all cursor-pointer relative overflow-hidden ${
                    selected?.id === rec.id 
                    ? "bg-primary/10 border-primary/20 shadow-sm" 
                    : "bg-background border-border hover:border-muted-foreground/30 hover:bg-muted/20"
                  }`}
                >
                  {selected?.id === rec.id && <div className="absolute inset-y-0 left-0 w-1 bg-primary" />}
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                       <div className={`h-8 w-8 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 border ${
                         selected?.id === rec.id ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground border-border"
                       }`}>
                          {rec.client?.name?.[0] || 'C'}
                       </div>
                       <div className="min-w-0">
                          <h4 className="font-semibold text-foreground text-xs truncate w-28 uppercase">{rec.client?.name || 'Contact'}</h4>
                          <p className="text-[9px] text-muted-foreground font-medium flex items-center gap-1 mt-0.5">
                             <History className="h-3 w-3" /> {new Date(rec.createdAt).toLocaleDateString()}
                          </p>
                       </div>
                    </div>
                    <Badge variant="outline" className={`text-[8px] uppercase font-bold px-1.5 h-4.5 ${
                      rec.status === 'COMPLETED' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20' : 'bg-muted text-muted-foreground border-border'
                    }`}>{rec.status}</Badge>
                  </div>
                  <div className="flex items-center justify-between pl-10.5">
                     <span className="text-[10px] text-muted-foreground font-mono font-semibold">{rec.client?.phone}</span>
                     <Button 
                       size="icon" 
                       variant="ghost" 
                       onClick={(e) => deleteRecording(rec.id, e)}
                       className="h-7 w-7 text-muted-foreground hover:text-rose-500 cursor-pointer"
                     >
                       <Trash2 className="h-3.5 w-3.5" />
                     </Button>
                  </div>
                </div>
             ))
           )}
        </div>
      </div>

      {/* Right Pane: Detail Panel */}
      <div className="flex-1 flex flex-col bg-background/50 relative overflow-hidden">
        {selected ? (
          <>
            <div className="py-6 px-8 border-b border-border flex items-end justify-between relative z-10 bg-card/30 gap-6 flex-shrink-0">
               <div className="flex items-center gap-4">
                  <div className="h-12 w-12 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shadow-sm">
                     <Activity className="text-primary h-5 w-5" />
                  </div>
                  <div className="space-y-0.5">
                     <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-[9px] text-indigo-600 dark:text-indigo-400 border-indigo-500/20 font-bold uppercase tracking-wider bg-indigo-500/5 px-1.5 h-4.5">Audited Connection</Badge>
                        <span className="text-[9px] text-muted-foreground font-mono font-medium opacity-70">ID: {selected.id.slice(0, 8)}</span>
                     </div>
                     <h2 className="text-xl font-bold text-foreground leading-none">{selected.client?.name || "Neural Node"}</h2>
                     <div className="flex items-center gap-3 pt-0.5 text-[10px] text-muted-foreground font-semibold">
                        <span className="flex items-center gap-1">
                           <User className="h-3 w-3 text-primary" /> {selected.client?.phone}
                        </span>
                        <div className="h-1 w-1 rounded-full bg-border" />
                        <span className="flex items-center gap-1">
                           <History className="h-3 w-3 text-primary" /> {new Date(selected.createdAt).toLocaleString()}
                        </span>
                     </div>
                  </div>
               </div>
               <div className="flex items-center gap-3">
                  <Button variant="outline" className="h-10 px-4 rounded-lg text-xs font-semibold flex items-center gap-2">
                     <Download className="h-3.5 w-3.5" /> Export Logs
                  </Button>
               </div>
            </div>

            <div className="flex-1 overflow-y-auto p-8 lg:p-12 space-y-12 scrollbar-thin">
               
               {/* Advanced Audio Visualizer */}
               <AudioVisualizer call={selected} />

               <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="bg-card text-card-foreground border border-border p-6 rounded-xl space-y-4 hover:border-primary/25 transition-all group">
                     <div className="flex items-center gap-2.5 text-foreground font-bold uppercase tracking-wider text-[10px] italic">
                        <Zap className="h-4.5 w-4.5 text-amber-500 group-hover:scale-105 transition-transform" /> Neural Insight
                     </div>
                     <Separator />
                     <p className="text-xs text-muted-foreground leading-relaxed italic border-l-2 border-border pl-4 py-1">
                        Spectral analysis detected high confidence in the agent's delivery. Voice modulation remained consistent throughout the transmission with minimal neural jitter.
                     </p>
                  </div>
                  <div className="bg-card text-card-foreground border border-border p-6 rounded-xl space-y-4 hover:border-primary/25 transition-all group">
                     <div className="flex items-center gap-2.5 text-foreground font-bold uppercase tracking-wider text-[10px] italic">
                        <Lightbulb className="h-4.5 w-4.5 text-indigo-500 group-hover:scale-105 transition-transform" /> Optimization Strategy
                     </div>
                     <Separator />
                     <p className="text-xs text-indigo-600 dark:text-indigo-400 leading-relaxed italic border-l-2 border-indigo-900/30 pl-4 py-1">
                        The client exhibited positive verbal markers during the pricing disclosure. Suggesting immediate lead escalation for this node via automated outreach.
                     </p>
                  </div>
                  <div className="bg-card text-card-foreground border border-border p-6 rounded-xl space-y-4 hover:border-primary/25 transition-all group">
                     <div className="flex items-center gap-2.5 text-foreground font-bold uppercase tracking-wider text-[10px] italic">
                        <AlertTriangle className="h-4.5 w-4.5 text-rose-500 group-hover:scale-105 transition-transform" /> Behavioral Alert
                     </div>
                     <Separator />
                     <p className="text-xs text-muted-foreground leading-relaxed italic border-l-2 border-border pl-4 py-1">
                        Frequent caller identified. Match found in existing CRM records. Tier-1 support assigned based on historical activity and intent analysis.
                     </p>
                  </div>
               </div>
            </div>
          </>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-center space-y-6 opacity-40">
            <Mic className="h-16 w-16 text-muted-foreground animate-pulse" />
            <p className="text-muted-foreground font-semibold text-xs uppercase tracking-wider">Select a transmission node to begin analysis</p>
          </div>
        )}
      </div>
    </div>
  );
}
