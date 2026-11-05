"use client";

import React, { useState } from 'react';
import { Phone, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getApiUrl } from '@/lib/api';

export const QuickCall = () => {
  const [countryCode, setCountryCode] = useState('+91');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [callerId, setCallerId] = useState(''); // VideoSDK Number
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const handleCall = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneNumber) return;

    let targetNum = phoneNumber.trim().replace(/[^\d+]/g, '');
    if (targetNum.startsWith('0')) targetNum = targetNum.substring(1);
    if (!targetNum.startsWith('+')) {
      targetNum = `${countryCode}${targetNum}`;
    }

    setStatus('loading');
    try {
      const response = await fetch(getApiUrl('/calls/start'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          // Add Clerk Auth token if required by backend middleware
        },
        body: JSON.stringify({
          destinationNumber: targetNum,
          callerId: callerId || "+19714637821",
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setStatus('success');
        setMessage(`Call initiated! Room: ${data.roomId}`);
        setPhoneNumber('');
      } else {
        throw new Error(data.details || data.error || 'Failed to start call');
      }
    } catch (err: any) {
      setStatus('error');
      setMessage(err.message);
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-indigo-500/10 rounded-lg">
          <Phone className="h-5 w-5 text-indigo-400" />
        </div>
        <h3 className="text-lg font-semibold text-white">Quick Call Agent</h3>
      </div>

      <form onSubmit={handleCall} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wider">
            Destination Number
          </label>
          <div className="flex gap-2">
            <select
              value={countryCode}
              onChange={(e) => setCountryCode(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-3 text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/50 shrink-0 cursor-pointer"
            >
              <option value="+91">🇮🇳 +91</option>
              <option value="+1">🇺🇸 +1</option>
              <option value="+44">🇬🇧 +44</option>
              <option value="+971">🇦🇪 +971</option>
            </select>
            <input
              type="tel"
              placeholder="7084483205"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wider">
            Caller ID (VideoSDK Number)
          </label>
          <input
            type="text"
            placeholder="Your Telephony SID or Number"
            value={callerId}
            onChange={(e) => setCallerId(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all"
          />
        </div>

        <Button 
          type="submit" 
          disabled={status === 'loading'}
          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-6 rounded-xl font-bold shadow-lg shadow-indigo-500/20 transition-all"
        >
          {status === 'loading' ? (
            <span className="flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" /> Starting...
            </span>
          ) : 'Connect AI Agent'}
        </Button>

        {status === 'success' && (
          <div className="mt-4 p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center gap-3 text-emerald-400 text-sm">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <p>{message}</p>
          </div>
        )}

        {status === 'error' && (
          <div className="mt-4 p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl flex items-center gap-3 text-rose-400 text-sm">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <p>{message}</p>
          </div>
        )}
      </form>
    </div>
  );
};
