"use client";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function EmailIntegration({ onNext, onPrev }: { onNext: () => void; onPrev: () => void }) {
  return (
    <div className="flex flex-col h-full relative">
      {/* Scrollable Content Area */}
      <div className="flex-1 overflow-y-auto p-8 space-y-10 pb-28">
        
        {/* LLM Configuration */}
        <section className="bg-white border border-slate-200 p-6 rounded-xl shadow-sm">
          <div className="flex justify-between items-end border-b border-slate-100 pb-4 mb-6">
            <h2 className="text-xl font-bold text-slate-900">LLM</h2>
            <p className="text-xs text-slate-500 font-medium">Choose AI characteristics</p>
          </div>
          
          <div className="space-y-6">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">Provider</label>
              <Select>
                <SelectTrigger className="h-12 bg-white border-slate-200 text-slate-600">
                  <SelectValue placeholder="Select Provider..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="openai">OpenAI</SelectItem>
                  <SelectItem value="anthropic">Anthropic</SelectItem>
                  <SelectItem value="google">Google</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">Model</label>
              <Select>
                <SelectTrigger className="h-12 bg-white border-slate-200 text-slate-600">
                  <SelectValue placeholder="Select Model..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="gpt-4o">GPT-4o</SelectItem>
                  <SelectItem value="claude-3-5-sonnet">Claude 3.5 Sonnet</SelectItem>
                  <SelectItem value="gemini-1-5-pro">Gemini 1.5 Pro</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </section>

      </div>

      {/* Fixed Bottom Footer */}
      <div className="absolute bottom-0 left-0 right-0 bg-white border-t border-slate-200 p-4 flex justify-between items-center px-8 shadow-[0_-10px_40px_-15px_rgba(0,0,0,0.05)]">
        <Button 
          variant="outline" 
          onClick={onPrev}
          className="h-11 px-6 rounded-xl border-slate-200 font-semibold text-slate-600 hover:bg-slate-50"
        >
          ← Previous
        </Button>
        <Button 
          onClick={onNext}
          className="h-11 px-8 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-semibold shadow-md shadow-purple-500/20"
        >
          Next →
        </Button>
      </div>
    </div>
  );
}
