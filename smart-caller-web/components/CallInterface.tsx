"use client";

import React, { useState, useEffect, useRef } from 'react';
import { 
  PhoneCall, 
  Search, 
  History, 
  Star, 
  UserPlus, 
  MoreVertical, 
  Loader2, 
  CheckCircle2, 
  AlertCircle,
  Delete,
  PhoneOff,
  User,
  Bot,
  Send,
  MessageSquare
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { io, Socket } from 'socket.io-client';
import { BACKEND_URL, getApiUrl } from '@/lib/api';

interface CallInterfaceProps {
  onCallStarted?: () => void;
}

export const CallInterface = ({ onCallStarted }: CallInterfaceProps) => {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [countryCode, setCountryCode] = useState('+91'); 
  const [callerId, setCallerId] = useState('+19714637821'); 
  const [status, setStatus] = useState<'idle' | 'loading' | 'calling' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');
  
  const audioCtxRef = useRef<AudioContext | null>(null);
  
  const [clients, setClients] = useState<any[]>([]);
  const [agents, setAgents] = useState<any[]>([]);
  const [selectedAgentId, setSelectedAgentId] = useState('');
  const [selectedClientId, setSelectedClientId] = useState('');

  const [liveTranscript, setLiveTranscript] = useState<{ id: string, role: string, text: string }[]>([]);
  const [whisperText, setWhisperText] = useState('');
  const socketRef = useRef<Socket | null>(null);
  const activeRoomIdRef = useRef<string | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    socketRef.current = io(BACKEND_URL);
    
    socketRef.current.on('live_transcript', (data: any) => {
      setLiveTranscript(prev => {
        if (data.roomId === activeRoomIdRef.current) {
           return [...prev, { id: Date.now().toString() + Math.random(), role: data.role, text: data.text }];
        }
        return prev;
      });
    });

    return () => {
      if (socketRef.current) socketRef.current.disconnect();
    };
  }, []);

  useEffect(() => {
    if (transcriptEndRef.current) {
      transcriptEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [liveTranscript]);

  useEffect(() => {
    fetchClients();
    fetchAgents();
  }, []);

  const fetchClients = async () => {
    try {
      const resp = await fetch(getApiUrl('/clients'));
      if (resp.ok) setClients(await resp.json());
    } catch (e) {}
  };

  const fetchAgents = async () => {
    try {
      const resp = await fetch(getApiUrl('/agents'));
      if (resp.ok) {
        const data = await resp.json();
        setAgents(data);
        if (data.length > 0) setSelectedAgentId(data[0].id);
      }
    } catch (e) {}
  };

  const playTone = () => {
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') ctx.resume();

      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.value = 800;
      
      osc.connect(gainNode);
      gainNode.connect(ctx.destination);

      gainNode.gain.setValueAtTime(0.1, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);

      osc.start();
      osc.stop(ctx.currentTime + 0.1);
    } catch (err) {
      // Ignore audio errors
    }
  };

  const dial = (num: string) => {
    playTone();
    if (phoneNumber.length < 15) {
      setPhoneNumber(prev => prev + num);
    }
  };

  const backspace = () => {
    setPhoneNumber(prev => prev.slice(0, -1));
  };

  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [activeCallId, setActiveCallId] = useState<string | null>(null);

  const handleStartCall = async (num?: string, clientId?: string) => {
    const targetNumber = num || phoneNumber;
    if (!targetNumber) return;

    const fullNumber = targetNumber.startsWith('+') 
      ? targetNumber 
      : `${countryCode}${targetNumber}`;

    setStatus('loading');
    try {
      const response = await fetch(getApiUrl('/calls/start'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          destinationNumber: fullNumber,
          callerId: callerId, 
          agentId: selectedAgentId,
          clientId: clientId || selectedClientId
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setStatus('calling');
        setActiveRoomId(data.roomId);
        activeRoomIdRef.current = data.roomId;
        setLiveTranscript([]);
        if (data.callStatus?.data?.id) {
          setActiveCallId(data.callStatus.data.id);
        }
        setMessage(`AI Agent is ringing ${targetNumber}...`);
        if (onCallStarted) onCallStarted();
      } else {
        throw new Error(data.details || data.error || 'Failed to connect agent');
      }
    } catch (err: any) {
      setStatus('error');
      setMessage(err.message);
    }
  };

  const handleEndCall = async () => {
    if (activeRoomId) {
      // Send backend request to forcefully end the ongoing call
      try {
        await fetch(getApiUrl('/calls/end'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ roomId: activeRoomId, callId: activeCallId })
        });
      } catch (e) {
        console.error("Failed to end call from backend", e);
      }
    }
    
    setStatus('idle');
    setPhoneNumber('');
    setMessage('');
    setActiveRoomId(null);
    activeRoomIdRef.current = null;
    setActiveCallId(null);
  };

  const handleWhisper = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!whisperText.trim() || !activeRoomId) return;
    
    socketRef.current?.emit('whisper_to_agent', { roomId: activeRoomId, message: whisperText });
    setLiveTranscript(prev => [...prev, { id: Date.now().toString(), role: 'Manager', text: `[Whisper] ${whisperText}` }]);
    setWhisperText('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 animate-in fade-in slide-in-from-bottom-6 duration-1000">
      
      {/* Dialer Panel */}
      <div className="lg:col-span-1 bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-2xl relative overflow-hidden group">
        <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 opacity-60" />
        
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-black text-white italic tracking-tight flex items-center gap-2">
            <PhoneCall className="h-5 w-5 text-indigo-400" />
            VIRTUAL DIALER
          </h3>
          <div className="flex items-center gap-2">
             <div className="h-2 w-2 rounded-full bg-indigo-500 animate-pulse" />
             <span className="text-[10px] text-indigo-400 font-black uppercase tracking-widest hidden sm:inline-block">Live</span>
          </div>
        </div>

        <div className="bg-slate-950/80 border border-slate-800/50 rounded-2xl pl-2 pr-4 py-3 mb-4 text-center flex flex-col items-center justify-center relative shadow-inner overflow-hidden">
          <div className="flex items-center gap-2 w-full pr-8">
            <select 
              value={countryCode} 
              onChange={(e) => setCountryCode(e.target.value)}
              className="shrink-0 bg-slate-800/80 text-white rounded-lg px-2 py-1.5 text-xs font-bold border-none focus:ring-2 focus:ring-indigo-500/30 cursor-pointer hover:bg-slate-700 transition-all outline-none"
            >
              <option value="+91">+91</option>
              <option value="+1">+1</option>
              <option value="+44">+44</option>
            </select>
            <input 
              type="text" 
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value.replace(/[^0-9*#]/g, ''))}
              placeholder="00000 00000"
              className="bg-transparent text-xl font-black text-white w-full focus:outline-none placeholder:text-slate-800 tracking-wide"
            />
          </div>
          
          {phoneNumber && (
            <button 
              onClick={backspace}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-rose-500 transition-colors active:scale-90 bg-slate-900/80 p-1 rounded-md"
            >
              <Delete className="h-5 w-5" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-3 gap-2 mb-4">
          {[
            { num: '1', letters: '' },
            { num: '2', letters: 'ABC' },
            { num: '3', letters: 'DEF' },
            { num: '4', letters: 'GHI' },
            { num: '5', letters: 'JKL' },
            { num: '6', letters: 'MNO' },
            { num: '7', letters: 'PQRS' },
            { num: '8', letters: 'TUV' },
            { num: '9', letters: 'WXYZ' },
            { num: '*', letters: '' },
            { num: '0', letters: '+' },
            { num: '#', letters: '' },
          ].map((btn) => (
            <button
              key={btn.num}
              onClick={() => dial(btn.num)}
              className="h-12 rounded-xl bg-slate-900/40 border border-slate-800/40 text-white hover:bg-indigo-500/10 hover:border-indigo-500/40 transition-all active:scale-90 active:bg-indigo-500/30 flex items-center justify-center gap-1 shadow-md"
            >
              <span className="text-xl font-black">{btn.num}</span>
              {btn.letters && <span className="text-[8px] text-slate-500 font-bold opacity-70 hidden sm:inline-block">{btn.letters}</span>}
            </button>
          ))}
        </div>

        <div className="space-y-3">
           <div className="flex flex-col gap-1">
             <label className="text-[9px] text-slate-500 font-black uppercase tracking-widest ml-1">AI Persona</label>
             <select 
               value={selectedAgentId} 
               onChange={(e) => setSelectedAgentId(e.target.value)}
               className="w-full bg-slate-950/50 border border-slate-800 rounded-xl px-3 h-10 text-white font-bold text-xs focus:ring-2 focus:ring-indigo-500/30 outline-none hover:bg-slate-900 transition-all"
             >
               <option value="">Default AI Workforce</option>
               {agents.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
             </select>
           </div>

           <div className="flex gap-2 relative">
             <Button 
               onClick={handleEndCall}
               variant="outline"
               className="w-14 h-12 rounded-xl bg-slate-900/50 border-slate-800 text-slate-500 hover:bg-rose-500/20 hover:text-rose-500 hover:border-rose-500/30 transition-all flex items-center justify-center shrink-0 active:scale-95"
               title="End Call / Clear"
             >
               <PhoneOff className="h-5 w-5" />
             </Button>

             {status === 'loading' ? (
               <Button disabled className="flex-1 h-12 rounded-xl bg-indigo-600/50 text-white text-sm font-black uppercase tracking-widest cursor-not-allowed">
                 <Loader2 className="h-4 w-4 animate-spin mr-2" />
                 Connecting...
               </Button>
             ) : status === 'calling' ? (
               <Button 
                 onClick={handleEndCall}
                 className="flex-1 h-12 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white text-sm font-black uppercase tracking-widest shadow-lg shadow-rose-500/20 active:scale-95 transition-all group animate-pulse"
               >
                 <span className="flex items-center gap-2">
                   <PhoneOff className="h-4 w-4" />
                   Cut Call
                 </span>
               </Button>
             ) : (
               <Button 
                 onClick={() => handleStartCall()}
                 className="flex-1 h-12 rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:from-indigo-500 hover:to-pink-500 text-white text-sm font-black uppercase tracking-widest shadow-lg shadow-indigo-500/20 active:scale-95 transition-all group"
               >
                 <span className="flex items-center gap-2">
                   <PhoneCall className="h-4 w-4 group-hover:rotate-12 transition-transform" />
                   Launch
                 </span>
               </Button>
             )}
           </div>
        </div>

        {status !== 'idle' && status !== 'loading' && (
          <div className={`mt-4 p-3 rounded-xl flex items-start gap-3 text-xs animate-in zoom-in duration-500 backdrop-blur-md ${
            status === 'success' ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400' :
            status === 'calling' ? 'bg-indigo-500/10 border border-indigo-500/20 text-indigo-400' :
            status === 'error' ? 'bg-rose-500/10 border border-rose-500/20 text-rose-400' : 'text-slate-400 shadow-xl'
          }`}>
            {status === 'success' ? <CheckCircle2 className="h-5 w-5 shrink-0" /> : 
             status === 'calling' ? <PhoneCall className="h-5 w-5 shrink-0 animate-pulse" /> : 
             <AlertCircle className="h-5 w-5 shrink-0" />}
            <div className="space-y-0.5">
               <p className="font-black uppercase tracking-widest text-[9px]">
                 {status === 'success' ? 'Success' : 
                  status === 'calling' ? 'In Progress' : 'Error'}
               </p>
               <p className="font-medium leading-tight">{message}</p>
            </div>
          </div>
        )}
      </div>

      {/* Contacts Hub or Live Call View */}
      <div className="lg:col-span-2 space-y-4 h-full flex flex-col">
        {status === 'calling' ? (
          <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-6 shadow-2xl h-full flex flex-col backdrop-blur-3xl relative">
            <div className="flex items-center justify-between mb-4">
               <div>
                  <h3 className="text-xl font-black text-white italic tracking-tighter uppercase flex items-center gap-2">
                     <MessageSquare className="h-5 w-5 text-indigo-500" /> Live Interception
                  </h3>
                  <p className="text-emerald-400 text-xs font-bold tracking-widest uppercase mt-1 animate-pulse flex items-center gap-2">
                     <div className="h-2 w-2 rounded-full bg-emerald-500" />
                     Secure Connection Established
                  </p>
               </div>
            </div>

            {/* WhatsApp-style Transcript Area */}
            <div className="flex-1 bg-slate-950/50 rounded-2xl border border-slate-800/80 p-4 overflow-y-auto space-y-4 mb-4 flex flex-col scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
               {liveTranscript.length === 0 ? (
                  <div className="m-auto text-center opacity-50">
                     <Loader2 className="h-8 w-8 text-indigo-500 animate-spin mx-auto mb-2" />
                     <p className="text-xs text-slate-400 font-bold tracking-widest uppercase">Awaiting Audio Stream...</p>
                  </div>
               ) : (
                  liveTranscript.map((msg, i) => {
                     const isAgent = msg.role === 'Agent';
                     const isManager = msg.role === 'Manager';
                     return (
                       <div key={msg.id} className={`flex w-full ${isAgent || isManager ? 'justify-end' : 'justify-start'}`}>
                          <div className={`max-w-[75%] rounded-2xl px-4 py-3 shadow-lg ${
                             isManager ? 'bg-amber-500/20 text-amber-100 border border-amber-500/30 rounded-br-sm' :
                             isAgent ? 'bg-indigo-600 text-white rounded-br-sm' : 
                             'bg-slate-800 text-slate-200 rounded-bl-sm'
                          }`}>
                             <p className={`text-[9px] uppercase font-black tracking-widest mb-1 ${
                                isManager ? 'text-amber-400' :
                                isAgent ? 'text-indigo-300' : 'text-slate-400'
                             }`}>{msg.role}</p>
                             <p className="text-sm font-medium leading-relaxed">{msg.text}</p>
                          </div>
                       </div>
                     );
                  })
               )}
               <div ref={transcriptEndRef} />
            </div>

            {/* Whisper Command Input */}
            <form onSubmit={handleWhisper} className="relative flex items-center gap-2 mt-auto">
               <div className="relative flex-1">
                 <input 
                   type="text" 
                   value={whisperText}
                   onChange={e => setWhisperText(e.target.value)}
                   placeholder="Enter Whisper Command (e.g. 'Discount offer crow')..." 
                   className="w-full bg-slate-950/80 border border-slate-800 rounded-2xl pl-4 pr-12 h-14 text-sm text-white font-medium focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500/50 transition-all placeholder:text-slate-600 outline-none"
                 />
                 <Button 
                   type="submit"
                   disabled={!whisperText.trim()}
                   className="absolute right-2 top-1/2 -translate-y-1/2 h-10 w-10 p-0 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-50"
                 >
                   <Send className="h-4 w-4" />
                 </Button>
               </div>
            </form>
          </div>
        ) : (
        <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-6 shadow-2xl h-full backdrop-blur-3xl overflow-hidden relative border-none">
          <div className="absolute -top-20 -right-20 h-64 w-64 bg-indigo-500/5 rounded-full blur-[100px]" />
          
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 relative z-10">
            <div>
               <h3 className="text-xl font-black text-white italic tracking-tighter uppercase">Communications Hub</h3>
               <p className="text-slate-500 text-xs font-bold tracking-tight">Syncing records from {clients.length} active nodes</p>
            </div>
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
              <input 
                placeholder="Find contact session..." 
                className="w-full bg-slate-950/80 border border-slate-800/80 rounded-2xl pl-12 pr-6 h-12 text-sm text-white font-medium focus:ring-2 focus:ring-indigo-500/30 focus:outline-none transition-all placeholder:text-slate-800"
              />
            </div>
          </div>

          <div className="space-y-3 relative z-10 max-h-[450px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
            {clients.length === 0 ? (
               <div className="p-12 text-center border-2 border-dashed border-slate-800 rounded-3xl">
                  <p className="text-slate-600 font-bold italic">No active nodes detected in CRM database.</p>
               </div>
            ) : clients.map((contact, i) => (
              <div key={i} className="flex items-center justify-between p-4 rounded-2xl bg-slate-950/40 border border-slate-800/40 hover:bg-slate-800/30 hover:border-indigo-500/20 transition-all group/card">
                <div className="flex items-center gap-4">
                  <div className="h-12 w-12 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-lg font-black text-indigo-500 group-hover/card:scale-110 transition-transform shadow-md">
                    <User className="h-5 w-5 text-indigo-600 opacity-50 absolute" />
                    <span className="relative z-10">{contact.name[0]}</span>
                  </div>
                  <div className="space-y-0.5">
                    <h4 className="font-black text-white text-base tracking-wide uppercase italic leading-none">{contact.name}</h4>
                    <p className="text-[10px] text-slate-500 font-mono tracking-widest">{contact.phone}</p>
                    {contact.email && (
                      <div className="flex items-center gap-2 mt-1">
                         <Badge variant="ghost" className="bg-white/5 border-none text-[8px] text-slate-500 font-black uppercase px-2 py-0 hover:bg-white/10">{contact.email?.slice(0, 15)}...</Badge>
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="hidden xl:flex flex-col items-end opacity-40 group-hover/card:opacity-100 transition-opacity">
                    <span className="text-[9px] text-slate-500 font-black uppercase tracking-[0.2em] mb-0.5">Last Node Update</span>
                    <span className="text-indigo-400 font-bold text-[10px] uppercase italic">Just Now</span>
                  </div>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    onClick={() => handleStartCall(contact.phone, contact.id)}
                    className="h-10 w-10 rounded-xl bg-white/5 border border-white/5 text-white hover:bg-indigo-600 hover:text-white group-hover/card:bg-indigo-600 group-hover/card:text-white transition-all shadow-md active:scale-95"
                  >
                    <PhoneCall className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
          
          <div className="mt-6 p-[1px] bg-gradient-to-r from-transparent via-slate-800 to-transparent">
             <Button className="w-full bg-transparent hover:bg-white/5 text-slate-500 hover:text-white font-black uppercase tracking-[0.2em] text-[9px] py-4 rounded-none flex items-center gap-3 transition-all border-none">
               <UserPlus className="h-4 w-4" />
               Manual CRM Entry Injection
             </Button>
          </div>
        </div>
        )}
      </div>
    </div>
  );
};
