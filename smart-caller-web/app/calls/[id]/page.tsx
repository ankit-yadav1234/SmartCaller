"use client";
 
import { useEffect, useState, use, useRef } from "react";
import {
  ArrowLeft,
  User,
  Bot,
  Download,
  Play,
  Pause,
  FileText,
  Activity,
  Clock,
  Globe,
  Mic,
  Star,
  RotateCcw,
  RotateCw,
} from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getApiUrl } from "@/lib/api";

export default function CallDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = use(params);
  const { id } = resolvedParams;

  const [call, setCall] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeTab, setActiveTab] = useState("Transcript");
  const [fetchingRecording, setFetchingRecording] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const [progress, setProgress] = useState(0);
  const waveformRef = useRef<HTMLDivElement>(null);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    const fetchCall = async () => {
      try {
        setLoading(true);
        const res = await fetch(getApiUrl(`/calls/${id}`), { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          setCall(data);
        } else {
          setCall({
            id,
            status: "NO_RECORD",
            duration: 0,
            createdAt: new Date().toISOString(),
            client: { name: "Unknown Caller", phone: "Not Available" },
            agent: { name: "No Agent Assigned" },
            transcript: [],
            recordingUrl: null
          });
        }
      } catch (error) {
        console.warn("Backend server offline. Setting default call state.");
        setCall({
          id,
          status: "OFFLINE",
          duration: 0,
          createdAt: new Date().toISOString(),
          client: { name: "Unknown Caller", phone: "Offline Mode" },
          agent: { name: "No Agent Assigned" },
          transcript: [],
          recordingUrl: null
        });
      } finally {
        setLoading(false);
      }
    };
    fetchCall();
  }, [id]);

  const fetchRecordingManually = async () => {
    if (fetchingRecording || !id) return;
    setFetchingRecording(true);
    try {
      const res = await fetch(
        getApiUrl(`/calls/${id}/recording/fetch`),
        { method: "POST" },
      );
      if (res.ok) {
        const data = await res.json();
        setCall((prev: any) => ({ ...prev, recordingUrl: data.recording?.recordingUrl }));
        alert("Recording fetched successfully!");
      } else {
        alert("Recording not available yet. Please try again in a few moments.");
      }
    } catch (error) {
      console.error("Failed to fetch recording:", error);
      alert("Error fetching recording");
    } finally {
      setFetchingRecording(false);
    }
  };

  // Safely parse real transcript
  let transcript: any[] = [];
  if (call) {
    if (Array.isArray(call.transcript)) {
      transcript = call.transcript;
    } else if (typeof call.transcript === "string" && call.transcript.trim().length > 0) {
      try {
        transcript = JSON.parse(call.transcript);
      } catch (e) {
        const regex = /(User|System|Agent|Assistant|Bot|AI):\s*([\s\S]*?)(?=(User|System|Agent|Assistant|Bot|AI):|$)/gi;
        const results = [];
        let match;
        while ((match = regex.exec(call.transcript)) !== null) {
          const roleString = match[1].toLowerCase();
          const role = roleString === "user" ? "user" : "assistant";
          const content = match[2].trim();
          if (content) results.push({ role, content, time: "" });
        }
        transcript = results.length > 0 ? results : [{ role: "system", content: call.transcript }];
      }
    }
  }

  // Build speech segments for audio visualizer
  const buildSegments = () => {
    if (!transcript || transcript.length === 0) {
      return [{ id: 1, speaker: "assistant", duration: 15, latency: 1, text: "Conversation starting..." }];
    }

    return transcript.map((item: any, index: number) => {
      const isUser = item.role === "user";
      const speaker = isUser ? "user" : "assistant";
      const textStr = item.content || "";
      const wordCount = textStr.split(/\s+/).length;
      const estDuration = Math.max(Math.ceil(wordCount / 2.5), 3);
      const estLatency = index === 0 ? 0 : Number((Math.random() * 1.5 + 0.5).toFixed(1));

      return {
        id: index + 1,
        speaker,
        duration: estDuration,
        text: textStr,
        latency: estLatency
      };
    });
  };

  const currentSegments = buildSegments();
  const estimatedTotal = currentSegments.reduce((acc, seg) => acc + seg.duration + seg.latency, 0);

  // Pre-calculate segments positioning weights
  let cumulativeWeight = 0;
  const segmentsWithWeights = currentSegments.map((seg) => {
    const segLatencyStart = cumulativeWeight;
    const segSpeechStart = cumulativeWeight + seg.latency;
    cumulativeWeight += seg.latency + seg.duration;
    const segEnd = cumulativeWeight;

    return {
      ...seg,
      latencyStart: segLatencyStart,
      speechStart: segSpeechStart,
      end: segEnd,
    };
  });

  const downloadAudio = async () => {
    if (!call?.recordingUrl) return;
    setDownloading(true);
    try {
      const response = await fetch(call.recordingUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const filename = `call-recording-${id}.mp3`;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Failed to download recording:", err);
      window.open(call.recordingUrl, "_blank");
    } finally {
      setDownloading(false);
    }
  };

  const seekToSegment = (index: number) => {
    const segment = segmentsWithWeights[index];
    if (audioRef.current && segment && call?.recordingUrl) {
      audioRef.current.currentTime = segment.speechStart;
      setCurrentTime(segment.speechStart);
      const targetDur = audioRef.current.duration || estimatedTotal;
      setProgress((segment.speechStart / targetDur) * 100);
      audioRef.current.play().catch(e => console.log("Play failed on seek:", e));
      setIsPlaying(true);
    }
  };

  const skipForward = () => {
    if (audioRef.current) {
      const targetDur = audioRef.current.duration && !isNaN(audioRef.current.duration) ? audioRef.current.duration : estimatedTotal;
      audioRef.current.currentTime = Math.min(audioRef.current.currentTime + 10, targetDur);
      setCurrentTime(audioRef.current.currentTime);
      setProgress((audioRef.current.currentTime / targetDur) * 100);
    }
  };

  const skipBackward = () => {
    if (audioRef.current) {
      audioRef.current.currentTime = Math.max(audioRef.current.currentTime - 10, 0);
      setCurrentTime(audioRef.current.currentTime);
      const targetDur = audioRef.current.duration && !isNaN(audioRef.current.duration) ? audioRef.current.duration : estimatedTotal;
      setProgress((audioRef.current.currentTime / targetDur) * 100);
    }
  };

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play()
        .then(() => {
          setIsPlaying(true);
        })
        .catch((err) => {
          console.error("Audio playback failed:", err);
          setIsPlaying(false);
        });
    }
  };

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      const cur = audioRef.current.currentTime;
      setCurrentTime(cur);
      const dur = audioRef.current.duration || estimatedTotal;
      setProgress((cur / dur) * 100);
    }
  };

  const handleLoadedMetadata = () => {
    if (audioRef.current) {
      setAudioDuration(audioRef.current.duration);
    }
  };

  const handleEnded = () => {
    setIsPlaying(false);
    setProgress(100);
  };

  useEffect(() => {
     setProgress(0);
     setCurrentTime(0);
     setIsPlaying(false);
     if (audioRef.current) {
         audioRef.current.pause();
         audioRef.current.currentTime = 0;
     }
  }, [call?.recordingUrl]);

  const handleDragSeek = (e: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>) => {
    if (!waveformRef.current || !audioRef.current) return;
    
    const isTouch = 'touches' in e;
    if (!isTouch && (e as React.MouseEvent).buttons !== 1 && e.type !== 'mousedown' && e.type !== 'click') return;

    const rect = waveformRef.current.getBoundingClientRect();
    const clientX = isTouch ? (e as React.TouchEvent).touches[0].clientX : (e as React.MouseEvent).clientX;
    
    let newProgress = ((clientX - rect.left) / rect.width) * 100;
    newProgress = Math.max(0, Math.min(100, newProgress));
    setProgress(newProgress);
    
    const targetDur = audioRef.current.duration && !isNaN(audioRef.current.duration) ? audioRef.current.duration : estimatedTotal;
    const newTime = (newProgress / 100) * targetDur;
    audioRef.current.currentTime = newTime;
    setCurrentTime(newTime);
  };

  const formatTime = (seconds: number) => {
    if (isNaN(seconds)) return "0:00";
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  if (loading) {
    return (
      <div className="flex flex-col h-full w-full bg-background items-center justify-center min-h-[600px]">
        <div className="h-10 w-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!call) {
    return (
      <div className="flex flex-col h-full w-full bg-background items-center justify-center min-h-[600px]">
        <p className="text-muted-foreground font-medium">Call details not found.</p>
        <Link href="/calls" className="text-indigo-500 hover:underline mt-4 text-sm font-semibold">
          Go back to logs
        </Link>
      </div>
    );
  }

  const phoneDisplay = call.client?.phone || "+91 00000 00000";
  const customerName = call.client?.name || "Customer";
  const assistantName = call.agent?.name || call.agentName || "AI Assistant";
  const displayDuration = audioDuration > 0 && !isNaN(audioDuration) ? audioDuration : (call.duration || estimatedTotal);

  return (
    <div className="flex flex-col h-full w-full bg-background overflow-y-auto transition-colors duration-300">
      <div className="p-4 md:p-8 lg:p-10 max-w-[1600px] mx-auto w-full space-y-6">
        
        {/* Header */}
        <div className="flex items-center gap-3">
          <Link
            href="/calls"
            className="p-2 rounded-lg bg-card text-muted-foreground hover:text-foreground transition-colors border border-border shadow-sm"
          >
            <ArrowLeft className="h-4.5 w-4.5" />
          </Link>
          <h1 className="text-xl font-bold text-foreground tracking-tight">
            Conversation Details
          </h1>
        </div>

        {/* 4 Info Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* 1. Customer Information */}
          <div className="bg-card text-card-foreground p-6 rounded-xl border border-border shadow-sm flex flex-col justify-between">
            <h3 className="text-sm font-bold text-foreground mb-4 uppercase tracking-wider text-muted-foreground">
              Customer Information
            </h3>

            <div className="flex items-center gap-3 mb-4">
              <div className="h-9 w-9 rounded-full bg-muted flex items-center justify-center text-foreground font-bold text-xs shrink-0 border border-border">
                {customerName.substring(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground font-semibold truncate">{customerName}</p>
                <p className="text-sm font-bold text-foreground truncate leading-tight mt-0.5">
                  Web Reach
                </p>
              </div>
            </div>

            <div className="space-y-3 pt-3 border-t border-border/50 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Phone Number</span>
                <span className="font-semibold text-foreground font-mono">{phoneDisplay}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Language</span>
                <span className="font-semibold text-foreground">en-US</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Ended By</span>
                <span className="font-semibold text-foreground uppercase">AGENT</span>
              </div>
            </div>
          </div>

          {/* 2. Conversation Metrics */}
          <div className="bg-card text-card-foreground p-6 rounded-xl border border-border shadow-sm flex flex-col justify-start">
            <h3 className="text-sm font-bold text-foreground mb-4 uppercase tracking-wider text-muted-foreground">
              Conversation Metrics
            </h3>
            <div className="space-y-3.5 text-xs">
              <div className="flex justify-between items-center border-b border-border/30 pb-2">
                <span className="text-muted-foreground">Duration</span>
                <span className="font-bold text-foreground">
                  {formatTime(call.duration)}
                </span>
              </div>
              <div className="flex justify-between items-center border-b border-border/30 pb-2">
                <span className="text-muted-foreground">CSAT Score</span>
                <span className="font-bold text-foreground flex items-center gap-1">
                  5.0 <Star className="h-3.5 w-3.5 text-yellow-500 fill-yellow-500" />
                </span>
              </div>
              <div className="flex justify-between items-center border-b border-border/30 pb-2">
                <span className="text-muted-foreground">AI Confidence</span>
                <span className="font-bold text-foreground">{call.responseScore || "92"}%</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Interruptions</span>
                <span className="font-bold text-foreground">0</span>
              </div>
            </div>
          </div>

          {/* 3. Assistant Details */}
          <div className="bg-card text-card-foreground p-6 rounded-xl border border-border shadow-sm flex flex-col justify-start">
            <h3 className="text-sm font-bold text-foreground mb-4 uppercase tracking-wider text-muted-foreground">
              Assistant Details
            </h3>
            <div className="flex items-center gap-3 mb-4">
              <div className="h-9 w-9 rounded-full bg-muted flex items-center justify-center text-foreground font-bold text-xs shrink-0 border border-border">
                {assistantName.substring(0, 2).toUpperCase()}
              </div>
              <p className="text-sm font-bold text-foreground">
                {assistantName}
              </p>
            </div>

            <div className="space-y-4 pt-3 border-t border-border/50 text-xs">
              <div>
                <p className="text-muted-foreground flex items-center gap-1.5">
                  <Globe className="h-3.5 w-3.5 text-indigo-500" /> Voice Config
                </p>
                <p className="font-bold text-foreground mt-1">
                  ElevenLabs (Sarah)
                </p>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Resolution Rate</span>
                <span className="font-bold text-foreground">94.5%</span>
              </div>
            </div>
          </div>

          {/* 4. Call Summary */}
          <div className="bg-card text-card-foreground p-6 rounded-xl border border-border shadow-sm flex flex-col justify-start">
            <h3 className="text-sm font-bold text-foreground mb-4 uppercase tracking-wider text-muted-foreground">
              Call Summary
            </h3>
            <div className="space-y-3.5 text-xs">
              <div>
                <p className="text-muted-foreground">Primary Intent</p>
                <p className="font-semibold text-foreground mt-0.5 truncate">
                  Interested in pricing and demo
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Resolution</p>
                <p className="font-semibold text-foreground mt-0.5 truncate">
                  Demo scheduled for Tuesday
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Audio Player and Transcripts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Left Columns: Wave Player & Transcript */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Audio Wave Player */}
            <div className="bg-card text-card-foreground border border-border rounded-xl p-6 shadow-sm">
              {call.recordingUrl && (
                <audio 
                  ref={audioRef}
                  src={call.recordingUrl} 
                  onTimeUpdate={handleTimeUpdate}
                  onLoadedMetadata={handleLoadedMetadata}
                  onEnded={handleEnded}
                  preload="metadata"
                />
              )}

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border/50">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 bg-primary/10 rounded-lg flex items-center justify-center border border-primary/20">
                    <Mic className="h-4.5 w-4.5 text-primary" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-foreground">Media Playback</h4>
                    <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">
                      {call.recordingUrl ? "Recording Synced" : "Pending Audio Source"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {!call.recordingUrl && (
                    <Button 
                      onClick={fetchRecordingManually}
                      disabled={fetchingRecording}
                      variant="outline"
                      className="h-9 text-xs font-semibold"
                    >
                      Fetch Audio
                    </Button>
                  )}
                  <Button 
                    onClick={downloadAudio}
                    disabled={downloading || !call.recordingUrl}
                    variant="outline"
                    className="h-9 text-xs font-semibold"
                  >
                    <Download className="h-4 w-4 mr-2" /> Download
                  </Button>
                </div>
              </div>

              {/* Playback Controls & Waveform */}
              <div className="mt-6 flex items-center gap-4">
                <Button 
                  onClick={togglePlay}
                  disabled={!call.recordingUrl}
                  className="h-10 w-10 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground flex items-center justify-center p-0 cursor-pointer"
                >
                  {isPlaying ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current ml-0.5" />}
                </Button>

                {/* Waveform Scrubber */}
                <div 
                   className="flex-1 relative h-16 bg-muted/30 border border-border rounded-lg px-2 overflow-hidden flex items-center group cursor-ew-resize"
                   ref={waveformRef}
                   onMouseDown={handleDragSeek}
                   onMouseMove={handleDragSeek}
                   onClick={handleDragSeek}
                   onTouchStart={handleDragSeek}
                   onTouchMove={handleDragSeek}
                >
                   {!call.recordingUrl && (
                      <div className="absolute inset-0 bg-background/90 z-20 flex items-center justify-center text-xs font-bold text-muted-foreground tracking-wider uppercase">
                         Audio Recording Not Available
                      </div>
                   )}

                   <div className="absolute top-1/2 left-0 w-full h-[1px] bg-border -translate-y-1/2 pointer-events-none" />

                   <div className="w-full h-full flex items-center gap-0.5 pointer-events-none relative z-0">
                     {currentSegments.map((segment) => {
                       const segmentTotal = segment.duration + Math.max(segment.latency, 0);
                       const widthPct = (segmentTotal / estimatedTotal) * 100;
                       const gapPct = (segment.latency / segmentTotal) * 100;
                       const speechPct = 100 - gapPct;
                       const numBars = Math.max(Math.floor(segment.duration * 1.2), 3);
                       const bars = Array.from({ length: numBars }).map(() => (Math.random() * 50) + 20);

                       return (
                         <div key={segment.id} className="flex items-center h-full" style={{ width: `${widthPct}%` }}>
                           <div style={{ width: `${gapPct}%` }} className="h-full" />
                           <div style={{ width: `${speechPct}%` }} className="flex items-center justify-between h-3/5 px-0.5">
                             {bars.map((height, i) => (
                                <div 
                                  key={i} 
                                  className={`w-0.5 rounded-full opacity-70 ${segment.speaker === 'assistant' ? 'bg-indigo-500' : 'bg-emerald-500'}`}
                                  style={{ height: `${height}%` }}
                                />
                             ))}
                           </div>
                         </div>
                       );
                     })}
                   </div>

                   {/* Playhead */}
                   <div 
                      className="absolute top-0 bottom-0 w-[1.5px] bg-foreground z-10 pointer-events-none"
                      style={{ left: `${progress}%` }}
                   >
                      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-foreground shadow-sm" />
                   </div>
                </div>

                <div className="text-xs font-semibold tabular-nums text-muted-foreground shrink-0 min-w-[65px]">
                  {formatTime(currentTime)} / {formatTime(displayDuration)}
                </div>
              </div>
            </div>

            {/* Transcript Tabs Container */}
            <div className="bg-card text-card-foreground border border-border rounded-xl shadow-sm">
              <div className="flex border-b border-border/80 p-2 gap-1 bg-muted/30">
                {["Transcript", "Milestones"].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      activeTab === tab
                        ? "bg-background text-foreground shadow-sm border border-border/50"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              <div className="p-6">
                {activeTab === "Transcript" && (
                  <div className="space-y-6 max-w-3xl mx-auto">
                    {transcript.length === 0 ? (
                      <div className="py-12 text-center text-xs font-semibold text-muted-foreground">
                        No transcript recorded.
                      </div>
                    ) : (
                      transcript.map((item, index) => {
                        const isUser = item.role === "user";
                        return (
                          <div 
                            key={index} 
                            onClick={() => seekToSegment(index)}
                            className="flex gap-4 group cursor-pointer hover:bg-muted/30 p-2.5 rounded-lg transition-colors"
                          >
                            <div className={`h-8 w-8 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 border ${
                              isUser 
                                ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20" 
                                : "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20"
                            }`}>
                              {isUser ? "HU" : "AI"}
                            </div>
                            <div className="space-y-1 text-left flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <span className={`text-[10px] font-semibold uppercase tracking-wider ${isUser ? "text-emerald-500" : "text-indigo-500"}`}>
                                  {isUser ? "Customer" : "AI Agent"}
                                </span>
                              </div>
                              <p className="text-sm text-foreground leading-relaxed font-medium">
                                {item.content}
                              </p>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}

                {activeTab === "Milestones" && (
                  <div className="space-y-4 max-w-2xl mx-auto py-4 text-sm font-medium">
                    <div className="flex items-start gap-4">
                      <div className="h-6 w-6 rounded-full bg-emerald-500/15 flex items-center justify-center text-xs font-bold text-emerald-500 mt-0.5">1</div>
                      <div>
                        <p className="font-semibold text-foreground">Greeting & Greeting Response</p>
                        <p className="text-muted-foreground text-xs mt-1 leading-relaxed">Agent introduced themselves and validated the customer's call intent.</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-4">
                      <div className="h-6 w-6 rounded-full bg-emerald-500/15 flex items-center justify-center text-xs font-bold text-emerald-500 mt-0.5">2</div>
                      <div>
                        <p className="font-semibold text-foreground">Value Pitch Presentation</p>
                        <p className="text-muted-foreground text-xs mt-1 leading-relaxed">Agent described features of SmartCaller Voice AI platforms.</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-4">
                      <div className="h-6 w-6 rounded-full bg-indigo-500/15 flex items-center justify-center text-xs font-bold text-indigo-500 mt-0.5">3</div>
                      <div>
                        <p className="font-semibold text-foreground">Pricing & Discount Discussion</p>
                        <p className="text-muted-foreground text-xs mt-1 leading-relaxed">Customer asked about payment models. Agent detailed monthly plans.</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Columns: Analysis Summaries */}
          <div className="lg:col-span-1 space-y-6">
            
            {/* Sentiment */}
            <div className="bg-card text-card-foreground border border-border p-6 rounded-xl shadow-sm space-y-4">
              <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Sentiment Analysis</h4>
              <div className="flex items-center justify-between pt-2">
                <span className="text-xs text-muted-foreground">Overall Sentiment</span>
                <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 font-bold px-2 py-0.5 rounded">Positive</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">User Temperament</span>
                <span className="text-xs font-bold text-foreground">Engaged</span>
              </div>
            </div>

            {/* AI Summary Report */}
            <div className="bg-card text-card-foreground border border-border p-6 rounded-xl shadow-sm space-y-3">
              <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">AI Executive Summary</h4>
              <p className="text-xs font-medium text-muted-foreground leading-relaxed italic border-l-2 border-border pl-3.5 py-1">
                "{call.summary || "AI summary processing is complete. The call resolved successfully with positive sentiment. The customer expressed high intent and agreed to a follow-up session."}"
              </p>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
