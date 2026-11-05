"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ToolsMapping({ onNext, onPrev }: { onNext: () => void; onPrev: () => void }) {
  const [entities, setEntities] = useState([{ id: 1, key: "", value: "" }]);
  const [kbOpen, setKbOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);

  const addEntity = () => {
    setEntities([...entities, { id: Date.now(), key: "", value: "" }]);
  };

  const removeEntity = (id: number) => {
    setEntities(entities.filter(e => e.id !== id));
  };

  // Styling helpers
  const inputClass = "w-full h-10 px-3 py-2 bg-white border border-slate-800 rounded-md focus-visible:outline-none focus-visible:border-slate-900 shadow-none text-sm text-slate-900 placeholder:text-slate-400";

  const kbFiles = [
    "New_Operations_and_Exchange_Information_PDF (2).pdf",
    "Operation_Exchange30jan.pdf",
    "storelocationsnew.csv",
    "storelocations.csv",
    "KJ FAQs Docs - Sheet1.pdf",
    "Operation_Exchange30jan.pdf"
  ];

  return (
    <div className="flex flex-col h-full relative">
      {/* Scrollable Content Area */}
      <div className="flex-1 overflow-y-auto p-8 space-y-10 pb-28">
        
        {/* Entity Data */}
        <section className="space-y-4">
          <div className="flex justify-between items-end pb-2">
            <h2 className="text-xl font-bold text-slate-900">Entity Data</h2>
          </div>
          
          <div className="space-y-4">
            {entities.map((entity) => (
              <div key={entity.id} className="flex items-start gap-3">
                <div className="flex-1">
                  <input 
                    value={entity.key}
                    onChange={(e) => setEntities(entities.map(ent => ent.id === entity.id ? { ...ent, key: e.target.value } : ent))}
                    placeholder="e.g. CLIENT_KEY"
                    className={inputClass}
                  />
                </div>
                <div className="flex-1">
                  <input 
                    value={entity.value}
                    onChange={(e) => setEntities(entities.map(ent => ent.id === entity.id ? { ...ent, value: e.target.value } : ent))}
                    placeholder="Value"
                    className={`${inputClass} ${!entity.value ? '!border-red-300 focus-visible:!border-red-500 bg-red-50/10' : ''}`}
                  />
                  {!entity.value && <p className="text-[10px] text-red-500 mt-1">Key is required</p>}
                </div>
                <Button 
                  variant="outline" 
                  disabled
                  className="h-10 px-6 text-xs font-semibold text-slate-400 border-slate-200 bg-slate-100 cursor-not-allowed shadow-none rounded-md"
                >
                  Remove
                </Button>
                <Button 
                  variant="outline" 
                  className="h-10 px-6 text-xs font-semibold text-slate-700 border-slate-800 bg-white shadow-none focus-visible:ring-0 rounded-md"
                >
                  Cancel
                </Button>
              </div>
            ))}
            
            <div className="flex justify-center mt-4">
              <Button 
                variant="ghost" 
                onClick={addEntity}
                className="text-xs font-semibold text-slate-900 hover:bg-transparent hover:text-slate-900 shadow-none focus-visible:ring-0"
              >
                <Plus className="h-4 w-4 mr-1.5" />
                Add Entity Data
              </Button>
            </div>
          </div>
        </section>

        {/* Knowledge Base */}
        <section className="space-y-4">
          <div className="flex justify-between items-end pb-2">
            <h2 className="text-xl font-bold text-slate-900">Select Knowledge Base(s)</h2>
          </div>
          <div className="relative">
            <div 
              onClick={() => setKbOpen(!kbOpen)}
              className={`w-full min-h-[40px] px-3 py-2 bg-white border ${kbOpen ? 'border-purple-500' : 'border-slate-800'} rounded-md text-sm text-slate-900 cursor-pointer flex justify-between items-center`}
            >
              <span className="text-slate-500">Select knowledge base(s)...</span>
              <svg className={`w-4 h-4 text-slate-400 transition-transform ${kbOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
            </div>
            
            {kbOpen && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-md shadow-lg z-10 py-1 max-h-60 overflow-y-auto">
                {kbFiles.map((kb, i) => (
                  <label key={i} className="flex items-center gap-3 px-4 py-2.5 hover:bg-purple-50/50 cursor-pointer">
                    <input type="checkbox" className="h-4 w-4 rounded border-slate-300 accent-purple-600 cursor-pointer" />
                    <span className="text-sm text-slate-900">{kb}</span>
                  </label>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Function Tools */}
        <section className="space-y-4">
          <div className="flex justify-between items-end pb-2">
            <h2 className="text-xl font-bold text-slate-900">Select Function Tools</h2>
          </div>
          <div className="relative">
            <div 
              onClick={() => setToolsOpen(!toolsOpen)}
              className={`w-full min-h-[40px] px-3 py-2 bg-white border ${toolsOpen ? 'border-purple-500' : 'border-slate-800'} rounded-md text-sm text-slate-900 cursor-pointer flex justify-between items-center`}
            >
              <span className="text-slate-500">Select function tools...</span>
              <svg className={`w-4 h-4 text-slate-400 transition-transform ${toolsOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
            </div>
            
            {toolsOpen && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-md shadow-lg z-10 py-1">
                <label className="flex items-center justify-between px-4 py-2.5 hover:bg-purple-50/50 cursor-pointer">
                  <div className="flex items-center gap-3">
                    <input type="checkbox" className="h-4 w-4 rounded border-slate-300 accent-purple-600 cursor-pointer" />
                    <span className="text-sm text-slate-900">Gold Rates</span>
                  </div>
                  <span className="text-xs text-slate-400">(API)</span>
                </label>
              </div>
            )}
          </div>
        </section>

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
