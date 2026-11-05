"use client";

import { useState } from "react";
import { Clock, Lightbulb, FileText, Image as ImageIcon, Mic, Video, File } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function ChatIntegration({ onNext, onPrev }: { onNext: () => void; onPrev: () => void }) {
  const [exitIntent, setExitIntent] = useState(true);
  const [inactivityDuration, setInactivityDuration] = useState("30");
  const [followUpMsg, setFollowUpMsg] = useState("Still there? Need any help?");
  const [suggestionsEnabled, setSuggestionsEnabled] = useState(true);
  const [suggestionInput, setSuggestionInput] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  
  const [allowedInputs, setAllowedInputs] = useState({
    text: true,
    images: true,
    audio: true,
    video: false,
    files: true
  });

  const toggleInput = (key: keyof typeof allowedInputs) => {
    setAllowedInputs(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const addSuggestion = () => {
    if (suggestionInput.trim()) {
      setSuggestions([...suggestions, suggestionInput.trim()]);
      setSuggestionInput("");
    }
  };

  const inputTypes = [
    { id: "text", label: "Text", icon: FileText },
    { id: "images", label: "Images", icon: ImageIcon },
    { id: "audio", label: "Audio", icon: Mic },
    { id: "video", label: "Video", icon: Video },
    { id: "files", label: "Files", icon: File },
  ];

  const inputClass = "w-full min-h-[40px] px-3 py-2 bg-white border border-slate-800 rounded-md focus-visible:outline-none focus-visible:border-slate-900 shadow-none text-sm text-slate-900 placeholder:text-slate-400";

  return (
    <div className="flex flex-col h-full relative">
      {/* Scrollable Content Area */}
      <div className="flex-1 overflow-y-auto p-8 space-y-8 pb-28">
        
        <h1 className="text-2xl font-bold text-[#001D3D] mb-6">Chat Integration Settings</h1>

        {/* Trigger on Exit Intent */}
        <div className="border border-slate-200 rounded-md bg-white p-5 flex justify-between items-center">
          <div>
            <h2 className="font-bold text-slate-900">Trigger on Exit Intent</h2>
            <p className="text-[10px] text-slate-500">Engage users before they leave the page.</p>
          </div>
          <Switch checked={exitIntent} onCheckedChange={setExitIntent} />
        </div>

        {/* Inactivity Timeout */}
        <div className="border border-slate-200 rounded-md bg-white p-5 space-y-6">
          <div className="flex justify-between items-center pb-2 border-b border-slate-50">
            <h2 className="font-bold text-slate-900">Inactivity Timeout</h2>
          </div>
          
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Inactivity Duration (sec)</label>
              <div className="flex items-center gap-3">
                <input 
                  type="text"
                  value={inactivityDuration}
                  onChange={(e) => setInactivityDuration(e.target.value)}
                  className="w-24 h-10 px-3 bg-white border border-slate-800 rounded-md shadow-none focus-visible:outline-none focus-visible:border-slate-900 text-sm text-slate-900"
                />
              </div>
              <p className="text-[10px] text-slate-500">Re-engage users after period of inactivity.</p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Follow up Message</label>
              <input 
                type="text"
                value={followUpMsg}
                onChange={(e) => setFollowUpMsg(e.target.value)}
                className={inputClass}
              />
              <p className="text-[10px] text-slate-500">Chatbot will re-engage with this message after chosen inactivity period.</p>
            </div>
          </div>
        </div>

        {/* Follow-up Suggestions */}
        <div className={`border border-slate-200 rounded-md bg-white p-5 ${suggestionsEnabled ? 'space-y-6' : 'flex justify-between items-center'}`}>
          {suggestionsEnabled ? (
            <>
              <div className="flex justify-between items-center pb-2 border-b border-slate-50">
                <h2 className="font-bold text-slate-900">Follow-up Suggestions</h2>
                <Switch checked={suggestionsEnabled} onCheckedChange={setSuggestionsEnabled} />
              </div>
              
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Initial Suggestions</label>
                  <div className="flex gap-3">
                    <input 
                      type="text"
                      value={suggestionInput}
                      onChange={(e) => setSuggestionInput(e.target.value)}
                      placeholder="e.g. Check Order Status"
                      className={inputClass}
                      onKeyDown={(e) => e.key === 'Enter' && addSuggestion()}
                    />
                    <Button 
                      onClick={addSuggestion} 
                      className="h-10 px-6 bg-purple-600 hover:bg-purple-700 text-white font-semibold rounded-md shadow-none"
                    >
                      Add
                    </Button>
                  </div>
                  <p className="text-[10px] text-slate-500 mt-1">
                    These options appear immediately when the chat starts to provide quick action buttons for common queries.
                  </p>
                </div>

                <div className="bg-slate-50 border border-slate-200 border-dashed rounded-md p-6 flex flex-col items-center justify-center gap-3">
                  {suggestions.length > 0 ? (
                    <div className="flex flex-wrap gap-2 w-full">
                      {suggestions.map((sug, i) => (
                        <div key={i} className="px-4 py-2 bg-white border border-slate-800 rounded-md text-xs font-semibold text-slate-700 shadow-none flex items-center gap-2">
                          {sug}
                          <button onClick={() => setSuggestions(suggestions.filter((_, idx) => idx !== i))} className="text-slate-400 hover:text-red-500 font-bold">×</button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <>
                      <p className="text-xs font-medium text-slate-500">No suggestions added yet</p>
                      <Button variant="outline" className="h-9 text-xs font-semibold text-slate-700 border-slate-800 bg-white hover:bg-slate-50 shadow-none rounded-md">
                        Add Defaults
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </>
          ) : (
            <>
              <h2 className="font-bold text-slate-900">Follow-up Suggestions</h2>
              <Switch checked={suggestionsEnabled} onCheckedChange={setSuggestionsEnabled} />
            </>
          )}
        </div>

        {/* Allowed Input Types */}
        <div className="border border-slate-200 rounded-md bg-white p-5 space-y-6">
          <div className="flex justify-between items-center pb-2 border-b border-slate-50">
            <h2 className="font-bold text-slate-900">Allowed Input Types</h2>
          </div>
          <p className="text-[10px] text-slate-500 -mt-4">Select which input formats users can send to the chatbot.</p>
          
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {inputTypes.map((type) => {
              const Icon = type.icon;
              const isAllowed = allowedInputs[type.id as keyof typeof allowedInputs];
              
              return (
                <button
                  key={type.id}
                  onClick={() => toggleInput(type.id as keyof typeof allowedInputs)}
                  className={`flex flex-col items-center justify-center py-6 px-4 rounded-md border transition-all gap-3 shadow-none ${
                    isAllowed 
                      ? "border-purple-600 bg-purple-50/50" 
                      : "border-slate-300 bg-white hover:border-slate-400"
                  }`}
                >
                  <Icon className={`h-6 w-6 ${isAllowed ? "text-purple-600" : "text-slate-400"}`} />
                  <span className={`text-xs font-semibold ${isAllowed ? "text-purple-900" : "text-slate-500"}`}>
                    {type.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

      </div>

      {/* Fixed Bottom Footer */}
      <div className="absolute bottom-0 left-0 right-0 bg-white border-t border-slate-200 p-4 flex justify-between items-center px-8">
        <Button 
          variant="outline" 
          onClick={onPrev}
          className="h-11 px-6 rounded-md border border-slate-800 text-slate-700 shadow-none focus-visible:ring-0 focus-visible:ring-offset-0 bg-transparent"
        >
          ← Previous
        </Button>
        <Button 
          onClick={onNext}
          className="h-11 px-8 rounded-md bg-purple-600 hover:bg-purple-700 text-white font-semibold shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
        >
          Next →
        </Button>
      </div>
    </div>
  );
}
