"use client";

import { useState, useEffect } from "react";
import { Phone, Calendar, Clock, FileText, ChevronRight, ChevronLeft, Search, User, Bot, Play, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { io } from "socket.io-client";
import { BACKEND_URL, getApiUrl } from "@/lib/api";

export function CallHistory({ onPlayClick }: { onPlayClick?: (call: any) => void }) {
  const [calls, setCalls] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const itemsPerPage = 8;

  const fetchCalls = async () => {
    try {
      setLoading(true);
      const response = await fetch(getApiUrl("/calls"));
      if (response.ok) {
        const data = await response.json();
        setCalls(data);
      }
    } catch (error) {
      console.error("Failed to fetch calls:", error);
    } finally {
      setLoading(false);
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
        } else {
          return [updatedCall, ...prevCalls];
        }
      });
    });
    return () => { socket.disconnect(); };
  }, []);

  const filteredCalls = calls.filter((c) => {
    const q = searchQuery.toLowerCase();
    const name = (c.client?.name || "").toLowerCase();
    const phone = (c.client?.phone || "").toLowerCase();
    const status = (c.status || "").toLowerCase();
    const id = (c.id || "").toLowerCase();
    return name.includes(q) || phone.includes(q) || status.includes(q) || id.includes(q);
  });

  const totalPages = Math.max(1, Math.ceil(filteredCalls.length / itemsPerPage));
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentCalls = filteredCalls.slice(startIndex, startIndex + itemsPerPage);

  // Reset to page 1 if query changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-indigo-400 font-bold space-y-4">
        <div className="h-10 w-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="animate-pulse text-xs tracking-widest uppercase text-slate-400 font-black">Synchronizing Call Records...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <h2 className="text-2xl font-black text-white italic tracking-tight flex items-center gap-3">
          <span className="h-3 w-3 rounded-full bg-indigo-500 animate-pulse"></span>
          Recent Transmissions
        </h2>
        
        <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
            <input 
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, phone, status..."
              className="w-full bg-slate-900/90 border border-slate-800 rounded-2xl pl-10 pr-4 h-11 text-xs text-white font-medium focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500/50 outline-none transition-all placeholder:text-slate-600"
            />
          </div>
          <Button variant="outline" className="w-full sm:w-auto h-11 px-6 rounded-2xl bg-slate-900/50 border-slate-800 hover:bg-slate-800 text-slate-300 font-bold tracking-wider uppercase text-xs" onClick={fetchCalls}>
            Refresh History
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {currentCalls.length === 0 ? (
          <div className="bg-slate-900/30 border border-slate-800 rounded-3xl p-16 text-center space-y-4">
            <div className="h-16 w-16 bg-slate-800/20 rounded-full flex items-center justify-center mx-auto">
              <Phone className="h-8 w-8 text-slate-700" />
            </div>
            <p className="text-slate-500 font-medium text-sm">No archived call sessions match your filter criteria.</p>
          </div>
        ) : (
          currentCalls.map((call) => (
            <div key={call.id} className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-6 hover:bg-slate-800/30 transition-all group">
              <div className="flex flex-col lg:flex-row lg:items-center gap-6">
                <div className="flex items-center gap-4 flex-1">
                  <div className="h-12 w-12 rounded-xl bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20 shadow-md">
                    <Phone className="h-5 w-5 text-indigo-400" />
                  </div>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                      <span className="text-white font-bold text-lg">{call.client?.name || 'Unknown Client'}</span>
                      <Badge className={`font-black text-[10px] uppercase italic border-2 px-2 py-0.5 ${
                        ['CONNECTED', 'COMPLETED', 'ENDED'].includes(call.status?.toUpperCase()) ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 
                        ['REJECTED', 'FAILED'].includes(call.status?.toUpperCase()) ? 'bg-red-500/10 text-red-400 border-red-500/20' :
                        call.status?.toUpperCase() === 'MISSED' ? 'bg-orange-500/10 text-orange-400 border-orange-500/20' :
                        ['RINGING', 'IN_PROGRESS', 'INITIATED'].includes(call.status?.toUpperCase()) ? 'bg-blue-500/10 text-blue-400 border-blue-500/20 animate-pulse' :
                        'bg-slate-800 text-slate-400 border-slate-700'
                      }`}>
                        {call.status}
                      </Badge>
                      <Badge className={`font-black text-[10px] uppercase italic px-2 py-0.5 ${call.callType === 'INBOUND' ? 'bg-purple-500/10 text-purple-400 border-purple-500/20' : 'bg-blue-500/10 text-blue-400 border-blue-500/20'}`}>
                        {call.callType}
                      </Badge>
                      <Badge className={`font-black text-[10px] uppercase italic px-2 py-0.5 ${call.recordingUrl ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-slate-800 text-slate-400 border-slate-700'}`}>
                        {call.recordingUrl ? 'Recording' : 'No Rec'}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 font-bold uppercase tracking-widest mt-1">
                       <span className="flex items-center gap-1.5"><Calendar className="h-3 w-3 text-indigo-500/70" /> {new Date(call.createdAt).toLocaleDateString()}</span>
                       <span className="flex items-center gap-1.5"><Clock className="h-3 w-3 text-indigo-500/70" /> {call.duration || '0'}s</span>
                       <span className="flex items-center gap-1.5"><Bot className="h-3 w-3 text-indigo-500/70" /> {call.agent?.name || 'Standard AI'}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                   <div className="flex flex-col items-end pr-4 border-r border-slate-800">
                      <span className="text-[10px] text-slate-500 font-black uppercase tracking-widest">Session ID</span>
                      <span className="text-slate-300 font-mono text-xs font-semibold">{call.id.slice(-8)}</span>
                   </div>
                   <div className="flex items-center gap-2">
                      <Button variant="ghost" className="h-10 w-10 border border-slate-800 hover:bg-indigo-500/10 hover:text-indigo-400 transition-all rounded-xl shadow-sm" onClick={() => onPlayClick && onPlayClick(call)}>
                        <Play className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" className="px-4 h-10 border border-slate-800 hover:bg-white/5 text-slate-400 hover:text-white transition-all rounded-xl text-xs font-black uppercase tracking-widest shadow-sm" onClick={() => onPlayClick && onPlayClick(call)}>
                        Transcript
                      </Button>
                   </div>
                </div>
              </div>

              {typeof call.transcript === 'string' && call.transcript && (
                <div className="mt-6 p-4 bg-slate-950/60 rounded-xl border border-white/5 hidden group-hover:block animate-in slide-in-from-top-2">
                   <div className="flex items-center gap-2 mb-2">
                      <FileText className="h-3.5 w-3.5 text-indigo-400" />
                      <span className="text-[10px] text-slate-400 font-black uppercase tracking-widest">AI Summary / Transcript Preview</span>
                   </div>
                   <p className="text-xs text-slate-400 leading-relaxed italic line-clamp-3">{call.transcript}</p>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Pagination Bar */}
      {filteredCalls.length > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between border-t border-slate-800 pt-6 gap-4">
          <div className="text-xs text-slate-400 font-bold uppercase tracking-wider">
            Showing <span className="text-white font-black">{startIndex + 1}</span> to <span className="text-white font-black">{Math.min(startIndex + itemsPerPage, filteredCalls.length)}</span> of <span className="text-white font-black">{filteredCalls.length}</span> entries
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              className="h-10 px-4 rounded-xl bg-slate-900 border-slate-800 hover:bg-slate-800 text-slate-300 text-xs font-bold uppercase tracking-wider disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4 mr-1" /> Prev
            </Button>

            <div className="flex items-center gap-1.5">
              {Array.from({ length: totalPages }).map((_, idx) => {
                const pageNum = idx + 1;
                // Show a small window around current page
                if (
                  pageNum === 1 || 
                  pageNum === totalPages || 
                  (pageNum >= currentPage - 1 && pageNum <= currentPage + 1)
                ) {
                  return (
                    <button
                      key={pageNum}
                      onClick={() => setCurrentPage(pageNum)}
                      className={`h-10 w-10 rounded-xl text-xs font-black transition-all ${
                        currentPage === pageNum
                          ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/30 border border-indigo-500/30"
                          : "bg-slate-900/50 border border-slate-800 text-slate-400 hover:bg-slate-800 hover:text-white"
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                } else if (
                  pageNum === currentPage - 2 || 
                  pageNum === currentPage + 2
                ) {
                  return <span key={pageNum} className="text-slate-600 text-xs px-1">...</span>;
                }
                return null;
              })}
            </div>

            <Button
              variant="outline"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              className="h-10 px-4 rounded-xl bg-slate-900 border-slate-800 hover:bg-slate-800 text-slate-300 text-xs font-bold uppercase tracking-wider disabled:opacity-40"
            >
              Next <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
