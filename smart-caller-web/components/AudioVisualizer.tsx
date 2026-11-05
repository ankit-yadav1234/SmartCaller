"use client";

import { useState, useEffect, useRef } from "react";
import { Play, Pause, Download, Mic, AlertCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function AudioVisualizer({ call = null }: { call?: any }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0); 
  const [audioDuration, setAudioDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);

  const [peaks, setPeaks] = useState<number[]>([]);
  const [decoding, setDecoding] = useState(false);

  const waveformRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  // Load and decode audio peaks using Web Audio API
  useEffect(() => {
    if (!call?.recordingUrl) {
      setPeaks([]);
      return;
    }

    const loadAndDecodeAudio = async () => {
      setDecoding(true);
      try {
        const response = await fetch(call.recordingUrl);
        const arrayBuffer = await response.arrayBuffer();
        
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        const tempCtx = new AudioContextClass();
        
        // Decode the entire audio data to extract real amplitude peaks
        const audioBuffer = await tempCtx.decodeAudioData(arrayBuffer);
        const channelData = audioBuffer.getChannelData(0); // Get mono channel
        
        const totalBars = 140; // Number of bars in visualizer
        const step = Math.ceil(channelData.length / totalBars);
        const extractedPeaks: number[] = [];
        
        for (let i = 0; i < totalBars; i++) {
          let max = 0;
          const start = i * step;
          const end = Math.min(start + step, channelData.length);
          for (let j = start; j < end; j++) {
            const val = Math.abs(channelData[j]);
            if (val > max) max = val;
          }
          extractedPeaks.push(max);
        }
        
        // Normalize peaks between 15% and 85% height
        const maxPeak = Math.max(...extractedPeaks) || 1;
        const normalized = extractedPeaks.map(p => (p / maxPeak) * 70 + 15);
        
        setPeaks(normalized);
        tempCtx.close();
      } catch (err) {
        console.warn("Could not decode actual audio peaks (CORS or network block). Using stable fallback waveform.");
        // Static fallback peaks so the wave stays static and doesn't move
        const fallbackPeaks = Array.from({ length: 140 }).map((_, idx) => {
          return Math.abs(Math.sin(idx * 0.1) * 35 + Math.cos(idx * 0.22) * 20) + 20;
        });
        setPeaks(fallbackPeaks);
      } finally {
        setDecoding(false);
      }
    };

    loadAndDecodeAudio();
  }, [call?.recordingUrl]);

  // Audio Playback Handlers
  const togglePlay = () => {
     if (!audioRef.current) return;

     if (isPlaying) {
          audioRef.current.pause();
          setIsPlaying(false);
     } else {
          audioRef.current.play().then(() => {
              setIsPlaying(true);
          }).catch(err => {
              console.error("Audio playback failed:", err);
              alert("Could not play the audio file. Make sure the recording URL is valid.");
              setIsPlaying(false);
          });
     }
  };

  const handleTimeUpdate = () => {
     if (!audioRef.current) return;
     const current = audioRef.current.currentTime;
     const dur = audioRef.current.duration || audioDuration || 1;
     setCurrentTime(current);
     setProgress((current / dur) * 100);
  };

  const handleLoadedMetadata = () => {
     if (audioRef.current) setAudioDuration(audioRef.current.duration);
  };

  const handleAudioEnded = () => {
     setIsPlaying(false);
     setProgress(100);
  };

  // Sync state if audio source changes
  useEffect(() => {
     setProgress(0);
     setCurrentTime(0);
     setIsPlaying(false);
     if (audioRef.current) {
          audioRef.current.pause();
          audioRef.current.currentTime = 0;
     }
  }, [call?.recordingUrl]);

  const formatTime = (seconds: number) => {
    if (isNaN(seconds)) return "0:00";
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const handleDragSeek = (e: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>) => {
    if (!waveformRef.current || !audioRef.current) return;
    
    const isTouch = 'touches' in e;
    if (!isTouch && (e as React.MouseEvent).buttons !== 1 && e.type !== 'mousedown' && e.type !== 'click') return;

    const rect = waveformRef.current.getBoundingClientRect();
    const clientX = isTouch ? (e as React.TouchEvent).touches[0].clientX : (e as React.MouseEvent).clientX;
    
    let newProgress = ((clientX - rect.left) / rect.width) * 100;
    newProgress = Math.max(0, Math.min(100, newProgress));
    setProgress(newProgress);
    
    const targetDur = audioRef.current.duration && !isNaN(audioRef.current.duration) ? audioRef.current.duration : 1;
    const newTime = (newProgress / 100) * targetDur;
    audioRef.current.currentTime = newTime;
    setCurrentTime(newTime);
  };

  const displayDuration = audioDuration > 0 && !isNaN(audioDuration) ? audioDuration : (call?.duration || 0);

  return (
    <div className="w-full bg-card text-card-foreground border border-border p-6 rounded-xl shadow-sm relative transition-colors duration-300 space-y-6">
      
      {/* Hidden Audio Element with crossOrigin enabled for Web Audio API access */}
      {call?.recordingUrl && (
          <audio 
             ref={audioRef}
             src={call.recordingUrl} 
             onTimeUpdate={handleTimeUpdate}
             onLoadedMetadata={handleLoadedMetadata}
             onEnded={handleAudioEnded}
             preload="metadata"
             crossOrigin="anonymous"
          />
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border/50">
        <div className="flex items-center gap-3">
           <div className="h-9 w-9 bg-indigo-500/10 rounded-lg flex items-center justify-center border border-indigo-500/20">
              <Mic className="h-4.5 w-4.5 text-indigo-500" />
           </div>
           <div>
              <h2 className="text-sm font-bold text-foreground tracking-tight">Audio Waveform Player</h2>
              <p className="text-[9px] uppercase font-bold tracking-wider text-muted-foreground flex items-center gap-1.5 mt-0.5">
                 {call?.recordingUrl ? <span className="text-emerald-500">Audio Synced</span> : <span className="text-rose-500">Audio Offline</span>} 
                 <span>/</span> 
                 <span className="truncate">{call?.client?.name || 'Contact'}</span>
              </p>
           </div>
        </div>
        <Button variant="outline" className="h-9 text-xs font-semibold flex items-center gap-2 border-border" disabled={!call?.recordingUrl}>
          <Download className="h-3.5 w-3.5" /> Export Media
        </Button>
      </div>

      {/* Main Scrubber / Player Area */}
      <div className="flex flex-col md:flex-row items-center gap-4">
        
        <Button 
          onClick={togglePlay}
          disabled={!call?.recordingUrl}
          className="h-11 px-6 rounded-lg font-bold flex items-center gap-2 transition-all flex-shrink-0 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer"
        >
          {isPlaying ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current ml-0.5" />} 
        </Button>

        {/* Scaled Waveform Container */}
        <div 
           className="flex-1 relative h-16 w-full flex items-center group cursor-ew-resize bg-muted/40 rounded-xl border border-border px-4 overflow-hidden"
           ref={waveformRef}
           onMouseDown={handleDragSeek}
           onMouseMove={handleDragSeek}
           onClick={handleDragSeek}
           onTouchStart={handleDragSeek}
           onTouchMove={handleDragSeek}
        >
           {/* If decoding or no audio, show overlay */}
           {decoding ? (
              <div className="absolute inset-0 z-20 bg-background/90 flex items-center justify-center text-xs font-semibold text-muted-foreground tracking-wider gap-2">
                 <Loader2 className="h-4 w-4 animate-spin text-primary" />
                 Decoding audio peaks...
              </div>
           ) : !call?.recordingUrl ? (
              <div className="absolute inset-0 z-20 bg-background/90 flex items-center justify-center text-xs font-bold text-muted-foreground tracking-wider uppercase">
                 <AlertCircle className="w-4 h-4 mr-2" /> Missing Recording URL
              </div>
           ) : null}

           {/* Center horizontal track line */}
           <div className="absolute top-1/2 left-0 w-full h-[1px] bg-border -translate-y-1/2 pointer-events-none" />

           {/* Static Waveform Peak Bars */}
           <div className="w-full h-4/5 flex items-center justify-between pointer-events-none relative z-0">
             {peaks.map((height, idx) => {
               const isPlayed = idx <= Math.floor((progress / 100) * peaks.length);
               const barColor = isPlayed 
                 ? "bg-indigo-600 dark:bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.4)]" 
                 : "bg-muted-foreground/30";

               return (
                 <div 
                   key={idx}
                   className={`w-[3px] rounded-full transition-all duration-100 ${barColor}`}
                   style={{ height: `${height}%` }}
                 />
               );
             })}
           </div>

           {/* Playhead Scrubber */}
           <div 
              className="absolute top-0 bottom-0 w-[1.5px] bg-indigo-600 dark:bg-indigo-500 z-10 pointer-events-none"
              style={{ left: `${progress}%` }}
           >
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-indigo-600 dark:bg-indigo-500 shadow-sm opacity-100 group-hover:scale-125 transition-transform" />
           </div>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between px-2 text-[10px] text-muted-foreground font-bold uppercase tracking-wider">
         <span>Time Elapsed</span>
         <span className="font-mono">{formatTime(currentTime)} / {formatTime(displayDuration)}</span>
         <span>Total Duration</span>
      </div>
    </div>
  );
}
