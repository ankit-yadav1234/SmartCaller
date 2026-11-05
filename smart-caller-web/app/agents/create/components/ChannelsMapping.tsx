"use client";

import { useState } from "react";
import { MessageSquare, Mail, Users } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";

export function ChannelsMapping({
  onNext,
  onPrev,
  channelsData,
  setChannelsData
}: {
  onNext: () => void;
  onPrev: () => void;
  channelsData?: any;
  setChannelsData?: (data: any) => void;
}) {
  const [liveChat, setLiveChat] = useState(channelsData?.liveChat ?? true);
  const [liveChatInstructions, setLiveChatInstructions] = useState(channelsData?.liveChatInstructions || "");
  const [firstMessage, setFirstMessage] = useState(channelsData?.firstMessage || "");
  const [firstMessageMode, setFirstMessageMode] = useState(channelsData?.firstMessageMode || "AI_SPEAKS_FIRST");

  const [emailSupport, setEmailSupport] = useState(channelsData?.emailSupport ?? true);
  const [emailInstructions, setEmailInstructions] = useState(channelsData?.emailInstructions || "");

  const [handoffEnabled, setHandoffEnabled] = useState(channelsData?.handoffEnabled ?? true);
  const [handoffPhone, setHandoffPhone] = useState(channelsData?.handoffPhone || "");
  const [warmTransfer, setWarmTransfer] = useState(channelsData?.warmTransfer ?? false);

  const [callType, setCallType] = useState(channelsData?.callType || "Inbound");
  const [assignedPhone, setAssignedPhone] = useState(channelsData?.assignedPhone || "");

  const [duration, setDuration] = useState(channelsData?.duration || "7");
  const [endBehavior, setEndBehavior] = useState("Unspecified");
  const [timeoutMessage, setTimeoutMessage] = useState("Are you still there? Please let me know if you need assistance.");

  const [summaryPrompt, setSummaryPrompt] = useState("");
  const [successPrompt, setSuccessPrompt] = useState("");
  const [failurePrompt, setFailurePrompt] = useState("");
  const [entityPrompt, setEntityPrompt] = useState("");

  // Styling helpers
  const inputClass = "w-full min-h-[40px] px-3 py-2 bg-white border border-slate-800 rounded-md focus-visible:outline-none focus-visible:border-slate-900 shadow-none text-sm text-slate-900 placeholder:text-slate-400";
  const textareaClass = "w-full min-h-[100px] px-3 py-2 bg-white border border-slate-800 rounded-md focus-visible:outline-none focus-visible:border-slate-900 shadow-none text-sm text-slate-900 placeholder:text-slate-400 resize-y";
  const selectClass = "w-full h-10 px-3 py-2 bg-white border border-slate-800 rounded-md focus-visible:outline-none focus-visible:border-slate-900 shadow-none text-sm text-slate-900";

  return (
    <div className="flex flex-col h-full relative">
      <div className="flex-1 overflow-y-auto p-8 space-y-10 pb-28">
        
        {/* Channel Configuration */}
        <section className="space-y-4">
          <div className="flex justify-between items-end pb-2">
            <h2 className="text-xl font-bold text-slate-900">Channel Configuration</h2>
            <p className="text-xs text-slate-500 font-medium">Enable/disable communication channels</p>
          </div>
          
          <div className="space-y-4">
            {/* Live Chat Card */}
            <div className="border border-slate-200 rounded-md overflow-hidden bg-white">
              <div className="flex items-center justify-between p-5 border-b border-transparent">
                <div className="flex items-center gap-4">
                  <div className="bg-blue-50 p-3 rounded-md flex items-center justify-center">
                    <MessageSquare className="h-5 w-5 text-blue-500" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">Live Chat</h3>
                    <p className="text-xs text-slate-500 font-medium">Website chat widget</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-sm font-semibold ${liveChat ? "text-emerald-600" : "text-slate-400"}`}>
                    {liveChat ? "Active" : "Inactive"}
                  </span>
                  <Switch checked={liveChat} onCheckedChange={setLiveChat} />
                </div>
              </div>
              
              {liveChat && (
                <div className="p-5 pt-0 space-y-4 border-t border-slate-100">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700">Live Chat Instructions <span className="text-red-500">*</span></label>
                    <textarea 
                      value={liveChatInstructions}
                      onChange={(e) => setLiveChatInstructions(e.target.value)}
                      placeholder="Enter voice-specific instructions for phone calls..."
                      className={textareaClass}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700">First Message <span className="text-red-500">*</span></label>
                    <input 
                      type="text"
                      value={firstMessage}
                      onChange={(e) => setFirstMessage(e.target.value)}
                      placeholder="First Message..."
                      className={inputClass}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700">First Message Mode</label>
                    <select 
                      value={firstMessageMode}
                      onChange={(e) => setFirstMessageMode(e.target.value)}
                      className={selectClass}
                    >
                      <option value="AI_SPEAKS_FIRST">AI_SPEAKS_FIRST</option>
                      <option value="USER_SPEAKS_FIRST">USER_SPEAKS_FIRST</option>
                    </select>
                    <p className="text-[10px] text-slate-500">Choose who starts the conversation first.</p>
                  </div>
                </div>
              )}
            </div>

            {/* Email Support Card */}
            <div className="border border-slate-200 rounded-md overflow-hidden bg-white">
              <div className="flex items-center justify-between p-5 border-b border-transparent">
                <div className="flex items-center gap-4">
                  <div className="bg-emerald-50 p-3 rounded-md flex items-center justify-center">
                    <Mail className="h-5 w-5 text-emerald-500" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">Email Support</h3>
                    <p className="text-xs text-slate-500 font-medium">Email ticketing system</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-sm font-semibold ${emailSupport ? "text-emerald-600" : "text-slate-400"}`}>
                    {emailSupport ? "Active" : "Inactive"}
                  </span>
                  <Switch checked={emailSupport} onCheckedChange={setEmailSupport} />
                </div>
              </div>

              {emailSupport && (
                <div className="p-5 pt-0 space-y-4 border-t border-slate-100">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700">Email Support Instructions <span className="text-red-500">*</span></label>
                    <textarea 
                      value={emailInstructions}
                      onChange={(e) => setEmailInstructions(e.target.value)}
                      placeholder="Enter voice-specific instructions for phone calls..."
                      className={textareaClass}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Extra Prompts Section */}
        <section className="space-y-4">
          <div className="flex justify-between items-end pb-2">
            <h2 className="text-xl font-bold text-slate-900">Extra Prompts</h2>
            <p className="text-xs text-slate-500 font-medium">Optional prompts for enhanced agent behavior</p>
          </div>
          
          <div className="space-y-5">
            {/* Summary Prompt */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Summary Prompt</label>
              <div className="text-[10px] text-slate-400 font-medium mb-1">Current value: ""</div>
              <textarea 
                value={summaryPrompt}
                onChange={(e) => setSummaryPrompt(e.target.value)}
                placeholder="Enter summary prompt (optional)"
                className={textareaClass}
              />
            </div>

            {/* Success Evaluation Prompt */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Success Evaluation Prompt</label>
              <div className="text-[10px] text-slate-400 font-medium mb-1">Current value: ""</div>
              <textarea 
                value={successPrompt}
                onChange={(e) => setSuccessPrompt(e.target.value)}
                placeholder="Enter Success Evaluation Prompt (optional)"
                className={textareaClass}
              />
            </div>

            {/* Failure Evaluation Prompt */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Failure Evaluation Prompt</label>
              <div className="text-[10px] text-slate-400 font-medium mb-1">Current value: ""</div>
              <textarea 
                value={failurePrompt}
                onChange={(e) => setFailurePrompt(e.target.value)}
                placeholder="Failure Evaluation Prompt (optional)"
                className={textareaClass}
              />
            </div>

            {/* Entity Prompt */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Entity Prompt</label>
              <div className="text-[10px] text-slate-400 font-medium mb-1">Current value: ""</div>
              <textarea 
                value={entityPrompt}
                onChange={(e) => setEntityPrompt(e.target.value)}
                placeholder="Entity Prompt (optional)"
                className={textareaClass}
              />
            </div>
          </div>
        </section>

        {/* Inactivity Messages Section */}
        <section className="space-y-4">
          <div className="flex justify-between items-start pb-2">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Inactivity Messages</h2>
              <p className="text-xs text-slate-500 font-medium">Messages to play when the user is inactive for a specified duration.</p>
            </div>
            <Button variant="outline" className="h-9 px-4 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border-slate-200 shadow-none">
              + Add Message
            </Button>
          </div>
          
          <div className="border border-slate-200 rounded-md bg-white p-5 space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-slate-900 text-sm">Message 1</h3>
              <Button variant="outline" size="sm" className="h-8 px-3 text-xs font-medium text-red-500 border-red-200 hover:bg-red-50 hover:text-red-600 bg-red-50/50 shadow-none">
                Remove
              </Button>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Duration (s)</label>
                <input 
                  type="number"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">End Behavior</label>
                <select 
                  value={endBehavior}
                  onChange={(e) => setEndBehavior(e.target.value)}
                  className={selectClass}
                >
                  <option value="Unspecified">Unspecified</option>
                  <option value="Hangup">Hangup</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Message</label>
              <textarea 
                value={timeoutMessage}
                onChange={(e) => setTimeoutMessage(e.target.value)}
                className={`${textareaClass} min-h-[60px]`}
              />
            </div>
          </div>
        </section>

        {/* Handoff Configuration */}
        <section className="space-y-4">
          <div className="flex justify-between items-end pb-2">
            <h2 className="text-xl font-bold text-slate-900">Handoff Configuration</h2>
            <p className="text-xs text-slate-500 font-medium">Configure call handoff to human agent</p>
          </div>

          <div className="border border-slate-200 rounded-md bg-white p-5 space-y-5">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-4">
                <div className="bg-orange-50 p-3 rounded-md flex items-center justify-center">
                  <Users className="h-5 w-5 text-orange-500" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Human Handoff</h3>
                  <p className="text-xs text-slate-500">Enable handoff to human agent when AI cannot handle the call</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input 
                  type="checkbox" 
                  checked={handoffEnabled}
                  onChange={(e) => setHandoffEnabled(e.target.checked)}
                  className="h-4 w-4 accent-purple-600 rounded cursor-pointer border-slate-300"
                  id="enable-handoff"
                />
                <label htmlFor="enable-handoff" className="text-sm font-semibold text-slate-900 cursor-pointer">Enable Handoff</label>
              </div>
            </div>

            {handoffEnabled && (
              <div className="space-y-3 pt-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Handoff Phone Number</label>
                  <input 
                    type="text"
                    value={handoffPhone}
                    onChange={(e) => setHandoffPhone(e.target.value)}
                    placeholder="Enter handoff phone number (e.g., +91xxxxxxxx77)"
                    className={`${inputClass} !border-red-300 focus-visible:!border-red-500 bg-red-50/10 text-red-900 placeholder:text-slate-400`}
                  />
                  <p className="text-[10px] text-red-500">Phone number is required when handoff is enabled</p>
                </div>
                
                <div className="flex items-center gap-2 pt-1">
                  <input 
                    type="checkbox" 
                    checked={warmTransfer}
                    onChange={(e) => setWarmTransfer(e.target.checked)}
                    className="h-4 w-4 accent-purple-600 rounded cursor-pointer border-slate-300"
                    id="warm-transfer"
                  />
                  <label htmlFor="warm-transfer" className="text-xs font-medium text-slate-700 cursor-pointer">Enable Warm Transfer</label>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Phone Number Mapping */}
        <section className="space-y-4">
          <div className="flex justify-between items-end pb-2">
            <h2 className="text-xl font-bold text-slate-900">Phone Number Mapping</h2>
          </div>

          <div className="space-y-6">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-700">Call Type <span className="text-red-500">*</span></label>
              <div className="flex items-center gap-6 mt-1">
                <div className="flex items-center gap-2 cursor-pointer">
                  <input 
                    type="radio" 
                    id="inbound"
                    name="callType"
                    value="Inbound"
                    checked={callType === "Inbound"}
                    onChange={(e) => setCallType(e.target.value)}
                    className="h-4 w-4 accent-purple-600 cursor-pointer"
                  />
                  <label htmlFor="inbound" className="text-sm font-medium text-slate-900 cursor-pointer">Inbound</label>
                </div>
                <div className="flex items-center gap-2 cursor-pointer">
                  <input 
                    type="radio" 
                    id="outbound"
                    name="callType"
                    value="Outbound"
                    checked={callType === "Outbound"}
                    onChange={(e) => setCallType(e.target.value)}
                    className="h-4 w-4 accent-purple-600 cursor-pointer"
                  />
                  <label htmlFor="outbound" className="text-sm font-medium text-slate-900 cursor-pointer">Outbound</label>
                </div>
              </div>
              <p className="text-[10px] text-slate-500 mt-1">Inbound: Agent receives incoming calls. Outbound: Agent dials numbers.</p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Assign Phone Number</label>
              <p className="text-[10px] text-slate-500">Choose a phone number to assign.</p>
              <select 
                value={assignedPhone}
                onChange={(e) => setAssignedPhone(e.target.value)}
                className={selectClass}
              >
                <option value="">Select a phone number...</option>
                <option value="+1234567890">+1 (234) 567-890</option>
              </select>
              <p className="text-[10px] text-slate-500">Choose a phone number to assign to this agent.</p>
            </div>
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
          onClick={() => {
            if (setChannelsData) {
              setChannelsData({
                liveChat,
                liveChatInstructions,
                firstMessage,
                firstMessageMode,
                emailSupport,
                emailInstructions,
                handoffEnabled,
                handoffPhone,
                warmTransfer,
                callType,
                assignedPhone,
                duration,
                timeoutMessage,
                summaryPrompt,
                successPrompt,
                failurePrompt,
                entityPrompt
              });
            }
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
