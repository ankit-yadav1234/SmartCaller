"use client";

import { useState } from "react";
import { Plus, X, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";

export function EntityExtraction({
  onPrev,
  onSubmit,
  entities: parentEntities,
  setEntities: parentSetEntities
}: {
  onPrev: () => void;
  onSubmit: (entitiesList?: any[]) => void;
  entities?: any[];
  setEntities?: (entities: any[]) => void;
}) {
  const [extractionEnabled, setExtractionEnabled] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // Modal state
  const [keyName, setKeyName] = useState("");
  const [description, setDescription] = useState("");
  const [dataType, setDataType] = useState("string");
  const [sampleInput, setSampleInput] = useState("");
  const [sampleValues, setSampleValues] = useState<string[]>([]);
  
  // List of entities
  const [entities, setEntities] = useState<any[]>(parentEntities || []);

  const addSample = () => {
    if (sampleInput.trim() && !sampleValues.includes(sampleInput.trim())) {
      setSampleValues([...sampleValues, sampleInput.trim()]);
      setSampleInput("");
    }
  };

  const handleSave = () => {
    if (!keyName) return;
    const updated = [...entities, { keyName, description, dataType, sampleValues }];
    setEntities(updated);
    if (parentSetEntities) parentSetEntities(updated);
    closeModal();
  };

  const closeModal = () => {
    setKeyName("");
    setDescription("");
    setDataType("string");
    setSampleValues([]);
    setSampleInput("");
    setIsModalOpen(false);
  };

  const inputClass = "w-full min-h-[40px] px-3 py-2 bg-white border border-slate-800 rounded-md focus-visible:outline-none focus-visible:border-slate-900 shadow-none text-sm text-slate-900 placeholder:text-slate-400";
  const selectClass = "w-full h-10 px-3 py-2 bg-white border border-slate-800 rounded-md focus-visible:outline-none focus-visible:border-slate-900 shadow-none text-sm text-slate-900 appearance-none";

  return (
    <div className="flex flex-col h-full relative">
      {/* Scrollable Content Area */}
      <div className="flex-1 overflow-y-auto p-8 space-y-6 pb-28">
        
        <div className={`border border-slate-200 rounded-md bg-white p-5 ${extractionEnabled ? 'space-y-6' : 'flex justify-between items-center'}`}>
          {extractionEnabled ? (
            <>
              <div className="flex justify-between items-center pb-2 border-b border-slate-50">
                <div>
                  <h2 className="font-bold text-slate-900 text-lg">Entity Extraction</h2>
                  <p className="text-[10px] text-slate-500 mt-1">Extract structured data from call transcripts after each call. Results are saved to Webhook.</p>
                </div>
                <Switch checked={extractionEnabled} onCheckedChange={setExtractionEnabled} />
              </div>
              
              {entities.length > 0 && (
                <div className="space-y-3">
                  {entities.map((ent, i) => (
                    <div key={i} className="flex justify-between items-center p-4 border border-slate-800 rounded-md">
                      <div>
                        <div className="font-semibold text-slate-900 text-sm">{ent.keyName} <span className="text-slate-400 font-normal ml-2">({ent.dataType})</span></div>
                        <div className="text-xs text-slate-500 mt-0.5">{ent.description}</div>
                        {ent.sampleValues.length > 0 && (
                          <div className="flex gap-1 mt-2">
                            {ent.sampleValues.map((val: string, v: number) => (
                              <span key={v} className="px-2 py-0.5 bg-slate-100 border border-slate-200 rounded text-[10px] text-slate-600">{val}</span>
                            ))}
                          </div>
                        )}
                      </div>
                      <button onClick={() => setEntities(entities.filter((_, idx) => idx !== i))} className="text-red-500 hover:text-red-700 p-2">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <button 
                onClick={() => setIsModalOpen(true)}
                className="w-full py-4 flex items-center justify-center gap-2 border border-slate-400 border-dashed rounded-md bg-slate-50 text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors shadow-none text-sm font-semibold"
              >
                <Plus className="w-4 h-4" />
                Add Entity
              </button>
            </>
          ) : (
            <>
              <div>
                <h2 className="font-bold text-slate-900 text-lg">Entity Extraction</h2>
                <p className="text-[10px] text-slate-500 mt-1">Extract structured data from call transcripts after each call. Results are saved to Webhook.</p>
              </div>
              <Switch checked={extractionEnabled} onCheckedChange={setExtractionEnabled} />
            </>
          )}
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
          onClick={() => {
            if (parentSetEntities) parentSetEntities(entities);
            onSubmit(entities);
          }}
          className="h-11 px-8 rounded-md bg-purple-600 hover:bg-purple-700 text-white font-semibold shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
        >
          Create Agent
        </Button>
      </div>

      {/* Add Entity Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-md w-[500px] max-w-full shadow-lg border border-slate-200 flex flex-col">
            <div className="flex justify-between items-center p-5 border-b border-slate-100">
              <h3 className="font-bold text-slate-900">Add Entity</h3>
              <button onClick={closeModal} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 space-y-5">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Key Name <span className="text-red-500">*</span></label>
                <input 
                  type="text" 
                  value={keyName}
                  onChange={(e) => setKeyName(e.target.value)}
                  placeholder="e.g. service_requested"
                  className={inputClass}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Description</label>
                <input 
                  type="text" 
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What should be extracted? e.g. The service the caller wants"
                  className={inputClass}
                />
              </div>

              <div className="space-y-1.5 relative">
                <label className="text-xs font-semibold text-slate-700">Data Type</label>
                <div className="relative">
                  <select 
                    value={dataType}
                    onChange={(e) => setDataType(e.target.value)}
                    className={selectClass}
                  >
                    <option value="string">string</option>
                    <option value="number">number</option>
                    <option value="boolean">boolean</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Sample Values</label>
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    value={sampleInput}
                    onChange={(e) => setSampleInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && addSample()}
                    placeholder="Type a sample and press Enter"
                    className={inputClass}
                  />
                  <Button 
                    onClick={addSample}
                    variant="outline"
                    className="h-10 px-6 rounded-md border border-slate-800 text-purple-600 font-semibold shadow-none hover:bg-slate-50"
                  >
                    Add
                  </Button>
                </div>
                {sampleValues.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-2">
                    {sampleValues.map((val, idx) => (
                      <div key={idx} className="px-3 py-1 bg-slate-100 border border-slate-800 rounded-md text-xs font-medium text-slate-700 flex items-center gap-2">
                        {val}
                        <button onClick={() => setSampleValues(sampleValues.filter((_, i) => i !== idx))} className="text-slate-400 hover:text-red-500 font-bold">×</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="p-5 flex justify-end items-center gap-4 bg-white rounded-b-md">
              <button 
                onClick={closeModal}
                className="text-sm font-semibold text-slate-700 hover:text-slate-900"
              >
                Cancel
              </button>
              <Button 
                onClick={handleSave}
                disabled={!keyName}
                className="h-10 px-6 rounded-md bg-purple-400 text-white font-semibold shadow-none hover:bg-purple-500 disabled:opacity-50"
              >
                Save Entity
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
