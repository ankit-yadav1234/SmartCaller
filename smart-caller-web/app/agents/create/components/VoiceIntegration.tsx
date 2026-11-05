"use client";

import { useState } from "react";
import { RefreshCcw, ChevronDown } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";

export function VoiceIntegration({
  onNext,
  onPrev,
  selectedVoice: parentSelectedVoice,
  setSelectedVoice: parentSetSelectedVoice
}: {
  onNext: () => void;
  onPrev: () => void;
  selectedVoice?: string;
  setSelectedVoice?: (val: string) => void;
}) {
  // Voice Selection
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [selectedVoice, setSelectedVoice] = useState(
    parentSelectedVoice || "Puck (Male) - Upbeat, energetic, and playful (Default)"
  );

  const handleSelectVoice = (voice: string) => {
    setSelectedVoice(voice);
    if (parentSetSelectedVoice) parentSetSelectedVoice(voice);
  };
  
  // Voice Activity Detection
  const [vadSectionEnabled, setVadSectionEnabled] = useState(true);
  const [vadMinSpeech, setVadMinSpeech] = useState("0.05");
  const [vadMinSilence, setVadMinSilence] = useState("0.55");
  const [vadPrefixPad, setVadPrefixPad] = useState("0.5");
  const [vadMaxBuffered, setVadMaxBuffered] = useState("60");
  const [vadActThreshold, setVadActThreshold] = useState("0.5");
  const [sampleRate, setSampleRate] = useState("16 kHz");
  const [forceCpu, setForceCpu] = useState(true);

  // Turn Detectors
  const [turnDetectorsEnabled, setTurnDetectorsEnabled] = useState(true);
  const [turnMinEndDelay, setTurnMinEndDelay] = useState("0.5");
  const [turnMaxEndDelay, setTurnMaxEndDelay] = useState("5");

  // Voicemail Detection
  const [voicemailSectionEnabled, setVoicemailSectionEnabled] = useState(true);
  const [enableVoicemailDet, setEnableVoicemailDet] = useState(true);
  const [voicemailAction, setVoicemailAction] = useState("End Call");

  // Session Configuration
  const [sessionConfigEnabled, setSessionConfigEnabled] = useState(true);
  const [allowInterruptions, setAllowInterruptions] = useState(true);
  const [minInterruptionDur, setMinInterruptionDur] = useState("0.5");
  const [minInterruptionWords, setMinInterruptionWords] = useState("0");
  const [sessMinEndDelay, setSessMinEndDelay] = useState("0.5");
  const [sessMaxEndDelay, setSessMaxEndDelay] = useState("5");
  const [falseInterruptTimeout, setFalseInterruptTimeout] = useState("2");
  const [resumeFalseInterrupt, setResumeFalseInterrupt] = useState(true);

  // Background Noise
  const [bgNoiseEnabled, setBgNoiseEnabled] = useState(false);

  // Agent Factory Settings
  const [silenceThreshold, setSilenceThreshold] = useState("2000");
  const [nudgePrompt, setNudgePrompt] = useState("Are you still there?");
  const [wadEnabled, setWadEnabled] = useState(true);
  const [callType, setCallType] = useState("Inbound");
  const [livekitTrackId, setLivekitTrackId] = useState("");

  const inputClass = "w-full min-h-[40px] px-3 py-2 bg-white border border-slate-800 rounded-md focus-visible:outline-none focus-visible:border-slate-900 shadow-none text-sm text-slate-900 placeholder:text-slate-400";
  const selectClass = "w-full h-10 px-3 py-2 bg-white border border-slate-800 rounded-md focus-visible:outline-none focus-visible:border-slate-900 shadow-none text-sm text-slate-900";

  const geminiVoices = [
    "Puck (Male) - Upbeat, energetic, and playful (Default)",
    "Kore (Female) - Firm, professional, and steady",
    "Charon (Male) - Informative, calm, and measured",
    "Zephyr (Female) - Bright, youthful, and energetic",
    "Fenrir (Male) - Excitable and animated",
    "Aoede (Female) - Breezy, light, and conversational",
    "Leda (Female) - Youthful, articulate, and clear",
    "Iapetus (Male) - Clear, balanced, and authoritative",
    "Achernar (Female) - Warm and engaging",
    "Achird (Male) - Deep and resonant",
    "Algenib (Male) - Versatile and friendly"
  ];

  const SliderRow = ({ label, description, value, setValue, min = 0, max = 1, step = 0.01 }: any) => (
    <div className="space-y-1.5">
      <label className="text-xs font-semibold text-slate-700">{label}</label>
      <div className="flex items-center gap-6">
        <Slider 
          value={[parseFloat(value) || 0]} 
          onValueChange={(vals) => setValue(vals[0].toString())} 
          min={min} 
          max={max} 
          step={step}
          className="flex-1"
        />
        <input 
          type="text" 
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="w-20 h-8 px-2 border border-slate-800 rounded-md text-sm text-center text-slate-900 shadow-none focus-visible:outline-none focus-visible:border-slate-900"
        />
      </div>
      {description && <p className="text-[10px] text-slate-500">{description}</p>}
    </div>
  );

  return (
    <div className="flex flex-col h-full relative">
      {/* Scrollable Content Area */}
      <div className="flex-1 overflow-y-auto p-8 space-y-8 pb-28">
        
        <h1 className="text-2xl font-bold text-[#001D3D] mb-6">AI Voice Settings</h1>

        {/* Gemini Voice Dropdown */}
        <div className="space-y-2 relative z-50">
          <label className="text-sm font-semibold text-[#001D3D]">Gemini Voice</label>
          <div className="relative">
            <div 
              onClick={() => setVoiceOpen(!voiceOpen)}
              className="w-full min-h-[40px] px-3 py-2 bg-white border border-slate-200 rounded-md text-sm text-slate-900 cursor-pointer flex justify-between items-center"
            >
              <span>{selectedVoice}</span>
              <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${voiceOpen ? 'rotate-180' : ''}`} />
            </div>
            
            {voiceOpen && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-md shadow-lg py-1 max-h-80 overflow-y-auto">
                {geminiVoices.map((voice, i) => (
                  <div 
                    key={i} 
                    onClick={() => { handleSelectVoice(voice); setVoiceOpen(false); }}
                    className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50 cursor-pointer text-sm text-slate-900"
                  >
                    <div className="w-4 h-4 flex items-center justify-center">
                      {selectedVoice === voice && (
                        <svg className="w-4 h-4 text-black" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                      )}
                    </div>
                    <span>{voice}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Voice Activity Detection */}
        <div className={`border border-slate-200 rounded-md bg-white p-5 ${vadSectionEnabled ? 'space-y-6' : 'flex justify-between items-center'}`}>
          {vadSectionEnabled ? (
            <>
              <div className="flex justify-between items-center pb-2 border-b border-slate-50">
                <div className="flex items-center gap-3">
                  <h2 className="font-bold text-slate-900">Voice Activity Detection</h2>
                  <button className="flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-700">
                    <RefreshCcw className="h-3 w-3" /> Reset
                  </button>
                </div>
                <Switch checked={vadSectionEnabled} onCheckedChange={setVadSectionEnabled} />
              </div>
              
              <SliderRow label="Minimum Speech Duration (sec)" description="Minimum speech required to start a chunk." value={vadMinSpeech} setValue={setVadMinSpeech} max={1} />
              <SliderRow label="Minimum Silence Duration (sec)" description="Silence duration to consider speech ended." value={vadMinSilence} setValue={setVadMinSilence} max={2} />
              <SliderRow label="Prefix Padding Duration (sec)" description="Padding added before speech chunk." value={vadPrefixPad} setValue={setVadPrefixPad} max={2} />
              <SliderRow label="Max Buffered Speech (sec)" description="Maximum speech buffer duration." value={vadMaxBuffered} setValue={setVadMaxBuffered} max={100} step={1} />
              <SliderRow label="Activation Threshold" description="Higher is more sensitive (may miss soft speech). Lower is defensive (may detect noise)." value={vadActThreshold} setValue={setVadActThreshold} max={1} />
              
              <div className="space-y-1.5 w-48">
                <label className="text-xs font-semibold text-slate-700">Sample Rate</label>
                <select value={sampleRate} onChange={(e) => setSampleRate(e.target.value)} className={selectClass}>
                  <option value="8 kHz">8 kHz</option>
                  <option value="16 kHz">16 kHz</option>
                  <option value="24 kHz">24 kHz</option>
                  <option value="48 kHz">48 kHz</option>
                </select>
                <p className="text-[10px] text-slate-500">Select between 8k, 16k, 24k, 48k</p>
              </div>

              <div className="flex justify-between items-center pt-2">
                <div>
                  <div className="text-xs font-semibold text-slate-700">Force CPU</div>
                  <p className="text-[10px] text-slate-500">Whether to force CPU for inference.</p>
                </div>
                <Switch checked={forceCpu} onCheckedChange={setForceCpu} />
              </div>
            </>
          ) : (
            <>
              <h2 className="font-bold text-slate-900">Voice Activity Detection</h2>
              <Switch checked={vadSectionEnabled} onCheckedChange={setVadSectionEnabled} />
            </>
          )}
        </div>

        {/* Turn Detectors */}
        <div className={`border border-slate-200 rounded-md bg-white p-5 ${turnDetectorsEnabled ? 'space-y-6' : 'flex justify-between items-center'}`}>
          {turnDetectorsEnabled ? (
            <>
              <div className="flex justify-between items-center pb-2 border-b border-slate-50">
                <div className="flex items-center gap-3">
                  <h2 className="font-bold text-slate-900">Turn Detectors</h2>
                  <button className="flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-700">
                    <RefreshCcw className="h-3 w-3" /> Reset
                  </button>
                </div>
                <Switch checked={turnDetectorsEnabled} onCheckedChange={setTurnDetectorsEnabled} />
              </div>
              
              <SliderRow label="Minimum Endpointing Delay (sec)" description="Seconds to wait before considering the turn complete." value={turnMinEndDelay} setValue={setTurnMinEndDelay} max={2} />
              <SliderRow label="Maximum Endpointing Delay (sec)" description="Maximum wait time if user is likely to continue speaking." value={turnMaxEndDelay} setValue={setTurnMaxEndDelay} max={10} />
            </>
          ) : (
            <>
              <h2 className="font-bold text-slate-900">Turn Detectors</h2>
              <Switch checked={turnDetectorsEnabled} onCheckedChange={setTurnDetectorsEnabled} />
            </>
          )}
        </div>

        {/* Voicemail Detection */}
        <div className={`border border-slate-200 rounded-md bg-white p-5 ${voicemailSectionEnabled ? 'space-y-4' : 'flex justify-between items-center'}`}>
          {voicemailSectionEnabled ? (
            <>
              <div className="flex justify-between items-center pb-2 border-b border-slate-50">
                <div className="flex items-center gap-3">
                  <h2 className="font-bold text-slate-900">Voicemail Detection</h2>
                  <button className="flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-700">
                    <RefreshCcw className="h-3 w-3" /> Reset
                  </button>
                </div>
                <Switch checked={voicemailSectionEnabled} onCheckedChange={setVoicemailSectionEnabled} />
              </div>
              
              <div className="flex justify-between items-center">
                <div>
                  <div className="text-xs font-semibold text-slate-700">Enable Voicemail Detection</div>
                  <p className="text-[10px] text-slate-500">Enables voicemail detection.</p>
                </div>
                <Switch checked={enableVoicemailDet} onCheckedChange={setEnableVoicemailDet} />
              </div>
              
              <div className="space-y-1.5 w-48">
                <label className="text-xs font-semibold text-slate-700">Voicemail Action</label>
                <select value={voicemailAction} onChange={(e) => setVoicemailAction(e.target.value)} className={selectClass}>
                  <option value="End Call">End Call</option>
                  <option value="Leave Message">Leave Message</option>
                </select>
                <p className="text-[10px] text-slate-500">Defines system behavior after voicemail detection.</p>
              </div>
            </>
          ) : (
            <>
              <h2 className="font-bold text-slate-900">Voicemail Detection</h2>
              <Switch checked={voicemailSectionEnabled} onCheckedChange={setVoicemailSectionEnabled} />
            </>
          )}
        </div>

        {/* Session Configuration */}
        <div className={`border border-slate-200 rounded-md bg-white p-5 ${sessionConfigEnabled ? 'space-y-6' : 'flex justify-between items-center'}`}>
          {sessionConfigEnabled ? (
            <>
              <div className="flex justify-between items-center pb-2 border-b border-slate-50">
                <div className="flex items-center gap-3">
                  <h2 className="font-bold text-slate-900">Session Configuration</h2>
                  <button className="flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-700">
                    <RefreshCcw className="h-3 w-3" /> Reset
                  </button>
                </div>
                <Switch checked={sessionConfigEnabled} onCheckedChange={setSessionConfigEnabled} />
              </div>
              
              <div className="flex justify-between items-center">
                <div>
                  <div className="text-xs font-semibold text-slate-700">Allow Interruptions</div>
                  <p className="text-[10px] text-slate-500">Allow users to interrupt the agent during speech.</p>
                </div>
                <Switch checked={allowInterruptions} onCheckedChange={setAllowInterruptions} />
              </div>

              <SliderRow label="Minimum Interruption Duration (sec)" description="Minimum duration of speech to be considered an interruption." value={minInterruptionDur} setValue={setMinInterruptionDur} max={2} />
              <SliderRow label="Minimum Interruption Words" description="Minimum number of words to be considered an interruption." value={minInterruptionWords} setValue={setMinInterruptionWords} max={10} step={1} />
              <SliderRow label="Minimum Endpointing Delay (sec)" description="Minimum delay before considering the turn complete." value={sessMinEndDelay} setValue={setSessMinEndDelay} max={2} />
              <SliderRow label="Maximum Endpointing Delay (sec)" description="Maximum wait time if user is likely to continue speaking." value={sessMaxEndDelay} setValue={setSessMaxEndDelay} max={10} />
              <SliderRow label="False Interruption Timeout (sec)" description="Timeout for false interruption detection." value={falseInterruptTimeout} setValue={setFalseInterruptTimeout} max={5} />

              <div className="flex justify-between items-center pt-2">
                <div>
                  <div className="text-xs font-semibold text-slate-700">Resume False Interruption</div>
                  <p className="text-[10px] text-slate-500">Resume agent speech after false interruption detection.</p>
                </div>
                <Switch checked={resumeFalseInterrupt} onCheckedChange={setResumeFalseInterrupt} />
              </div>
            </>
          ) : (
            <>
              <h2 className="font-bold text-slate-900">Session Configuration</h2>
              <Switch checked={sessionConfigEnabled} onCheckedChange={setSessionConfigEnabled} />
            </>
          )}
        </div>

        {/* Background Noise */}
        <div className="border border-slate-200 rounded-md bg-white p-5 flex justify-between items-center">
          <h2 className="font-bold text-slate-900">Background Noise</h2>
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-500">Enable background noise addition</span>
            <input 
              type="checkbox" 
              checked={bgNoiseEnabled}
              onChange={(e) => setBgNoiseEnabled(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 accent-purple-600"
            />
          </div>
        </div>

        {/* Agent Factory Settings */}
        <div className="border border-slate-200 rounded-md bg-white p-5 space-y-6">
          <h2 className="font-bold text-slate-900 text-lg border-b border-slate-50 pb-2">Agent Factory Settings</h2>
          
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold text-slate-700">Silence Threshold</label>
              <span className="text-xs font-bold text-purple-600">{silenceThreshold} ms</span>
            </div>
            <div className="flex items-center gap-6">
              <Slider 
                value={[parseFloat(silenceThreshold) || 0]} 
                onValueChange={(vals) => setSilenceThreshold(vals[0].toString())} 
                min={0} 
                max={5000} 
                step={100}
                className="flex-1"
              />
              <input 
                type="text" 
                value={silenceThreshold}
                onChange={(e) => setSilenceThreshold(e.target.value)}
                className="w-20 h-8 px-2 border border-slate-800 rounded-md text-sm text-center text-slate-900 shadow-none focus-visible:outline-none focus-visible:border-slate-900"
              />
            </div>
            <p className="text-[10px] text-slate-500">Duration of silence (ms) before the agent speaks a nudge prompt.</p>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">Nudge Prompt</label>
            <input 
              type="text"
              value={nudgePrompt}
              onChange={(e) => setNudgePrompt(e.target.value)}
              className={inputClass}
            />
            <p className="text-[10px] text-slate-500">Message spoken when the user is silent for too long.</p>
          </div>

          <div className="flex justify-between items-center">
            <div>
              <div className="text-xs font-semibold text-slate-700">VAD Enabled</div>
              <p className="text-[10px] text-slate-500">Enable voice activity detection for the agent.</p>
            </div>
            <Switch checked={wadEnabled} onCheckedChange={setWadEnabled} />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-700">Call Type <span className="text-red-500">*</span></label>
            <div className="flex items-center gap-6">
              <label className="flex items-center gap-2 cursor-pointer">
                <input 
                  type="radio" 
                  name="callTypeSettings" 
                  value="Inbound" 
                  checked={callType === "Inbound"}
                  onChange={() => setCallType("Inbound")}
                  className="h-4 w-4 accent-purple-600"
                />
                <span className={`text-sm font-semibold ${callType === "Inbound" ? "text-slate-900" : "text-slate-500"}`}>Inbound</span>
              </label>
              
              <label className="flex items-center gap-2 cursor-pointer">
                <input 
                  type="radio" 
                  name="callTypeSettings" 
                  value="Outbound" 
                  checked={callType === "Outbound"}
                  onChange={() => setCallType("Outbound")}
                  className="h-4 w-4 accent-purple-600"
                />
                <span className={`text-sm font-semibold ${callType === "Outbound" ? "text-slate-900" : "text-slate-500"}`}>Outbound</span>
              </label>
            </div>
            <p className="text-[10px] text-slate-500">Inbound - agent answers incoming calls. Outbound - agent dials numbers.</p>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">LiveKit Trunk ID</label>
            <input 
              type="text"
              value={livekitTrackId}
              onChange={(e) => setLivekitTrackId(e.target.value)}
              placeholder="e.g., TR_xxxxxxxxxxxxxx"
              className={inputClass}
            />
            <p className="text-[10px] text-slate-500">SIP trunk ID from LiveKit used to route inbound/outbound calls.</p>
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
          onClick={() => {
            if (parentSetSelectedVoice) parentSetSelectedVoice(selectedVoice);
            onNext();
          }}
          className="h-11 px-8 rounded-md bg-purple-600 hover:bg-purple-700 text-white font-semibold shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
        >
          Next →
        </Button>
      </div>
    </div>
  );
}
