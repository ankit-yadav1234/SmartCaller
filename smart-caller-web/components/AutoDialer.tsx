"use client";

import React, { useState, useRef } from 'react';
import { Upload, FileSpreadsheet, Play, CheckCircle2, AlertCircle, Loader2, Layers } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getApiUrl } from '@/lib/api';

export const AutoDialer = () => {
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<'idle' | 'uploading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const [count, setCount] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
      setStatus('idle');
      setMessage('');
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    setStatus('uploading');
    try {
      const response = await fetch(getApiUrl('/dialer/upload'), {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (response.ok) {
        setStatus('success');
        setMessage('File uploaded and Auto-Dialer sequence started!');
        setCount(data.count || 0);
        setFile(null);
      } else {
        throw new Error(data.error || 'Failed to start auto-dialer');
      }
    } catch (err: any) {
      setStatus('error');
      setMessage(err.message || 'Error connecting to server');
    }
  };

  return (
    <div className="bg-card text-card-foreground border border-border rounded-xl p-5 shadow-sm relative overflow-hidden group h-full flex flex-col">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-base font-bold text-foreground flex items-center gap-2">
          <Layers className="h-4.5 w-4.5 text-indigo-500" />
          Batch Auto-Dialer
        </h3>
        <div className="flex items-center gap-2">
           <div className={`h-2 w-2 rounded-full ${status === 'success' ? 'bg-emerald-500 animate-pulse' : 'bg-muted-foreground/30'}`} />
           <span className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">
              {status === 'success' ? 'Active' : 'Standby'}
           </span>
        </div>
      </div>

      <div 
        className={`border-2 border-dashed flex-1 rounded-xl p-6 text-center transition-all cursor-pointer flex flex-col items-center justify-center min-h-[160px] ${
          file ? 'border-indigo-500/40 bg-indigo-500/5' : 'border-border hover:border-muted-foreground/30 bg-muted/20'
        }`}
        onClick={() => fileInputRef.current?.click()}
      >
        <input 
          type="file" 
          accept=".csv, .xlsx, .xls" 
          className="hidden" 
          ref={fileInputRef} 
          onChange={handleFileChange}
        />
        
        {file ? (
          <div className="flex flex-col items-center gap-4 animate-in zoom-in duration-200">
            <div className="h-14 w-14 rounded-lg bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20">
              <FileSpreadsheet className="h-7 w-7 text-indigo-500" />
            </div>
            <div>
              <p className="text-foreground font-semibold text-sm">{file.name}</p>
              <p className="text-muted-foreground text-xs mt-0.5">Ready for processing</p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center group-hover:scale-105 transition-transform duration-200">
              <Upload className="h-5 w-5 text-muted-foreground" />
            </div>
            <div>
              <p className="text-foreground text-sm font-semibold">Upload Data File</p>
              <p className="text-muted-foreground text-xs mt-1.5 max-w-[220px] mx-auto leading-relaxed">
                CSV or Excel sheets containing <span className="text-indigo-500 font-semibold">phone_number</span> and <span className="text-indigo-500 font-semibold">name</span> columns
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="mt-6">
        <Button 
          onClick={handleUpload}
          disabled={!file || status === 'uploading'}
          className="w-full h-11 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm cursor-pointer active:scale-98 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {status === 'uploading' ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <>
              <Play className="h-3.5 w-3.5 fill-current" />
              Initialize Sequence
            </>
          )}
        </Button>
      </div>

      {status !== 'idle' && status !== 'uploading' && (
        <div className={`mt-4 p-3 rounded-lg flex items-start gap-3 text-xs animate-in slide-in-from-bottom-2 duration-300 ${
          status === 'success' ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400' :
          status === 'error' ? 'bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400' : ''
        }`}>
          {status === 'success' ? <CheckCircle2 className="h-4.5 w-4.5 shrink-0" /> : <AlertCircle className="h-4.5 w-4.5 shrink-0" />}
          <div className="space-y-0.5">
             <p className="font-bold uppercase tracking-wider text-[9px]">
               {status === 'success' ? 'Campaign Triggered' : 'Upload Failed'}
             </p>
             <p className="font-medium leading-relaxed">{message}</p>
             {count > 0 && <p className="text-xs mt-1 text-emerald-600 dark:text-emerald-400 font-semibold">{count} contacts added to dialer queue.</p>}
          </div>
        </div>
      )}
    </div>
  );
};
