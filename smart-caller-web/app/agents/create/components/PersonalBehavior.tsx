"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Sparkles } from "lucide-react";
import { toast } from "sonner";

export function PersonalBehavior({
  onNext,
  agentName,
  setAgentName,
  goal: parentGoal,
  setGoal: parentSetGoal,
  greeting: parentGreeting,
  setGreeting: parentSetGreeting,
  systemPrompt: parentSystemPrompt,
  setSystemPrompt: parentSetSystemPrompt,
  selectedLanguages: parentSelectedLanguages,
  setSelectedLanguages: parentSetSelectedLanguages,
  memoryTurns: parentMemoryTurns,
  setMemoryTurns: parentSetMemoryTurns,
}: {
  onNext: () => void;
  agentName?: string;
  setAgentName?: (val: string) => void;
  goal?: string;
  setGoal?: (val: string) => void;
  greeting?: string;
  setGreeting?: (val: string) => void;
  systemPrompt?: string;
  setSystemPrompt?: (val: string) => void;
  selectedLanguages?: string[];
  setSelectedLanguages?: (val: string[] | ((prev: string[]) => string[])) => void;
  memoryTurns?: number[];
  setMemoryTurns?: (val: number[]) => void;
}) {
  const [name, setName] = useState(agentName || "");

  // Sync back to parent if prop exists
  const handleNameChange = (val: string) => {
    setName(val);
    if (setAgentName) setAgentName(val);
  };

  const [selectedLanguages, setSelectedLanguages] = useState<string[]>(
    parentSelectedLanguages || ["English"]
  );
  const [isTestingBot, setIsTestingBot] = useState(false);
  const [goal, setGoal] = useState(parentGoal || "");
  const [greeting, setGreeting] = useState(parentGreeting || "");
  const [memoryTurns, setMemoryTurns] = useState(parentMemoryTurns || [10]);
  const [systemPrompt, setSystemPrompt] = useState(parentSystemPrompt || "");
  const [accordionValue, setAccordionValue] = useState<string[]>(
    parentSystemPrompt ? ["system-prompt"] : []
  );

  const updateGoal = (val: string) => {
    setGoal(val);
    if (parentSetGoal) parentSetGoal(val);
  };

  const updateGreeting = (val: string) => {
    setGreeting(val);
    if (parentSetGreeting) parentSetGreeting(val);
  };

  const updateSystemPrompt = (val: string) => {
    setSystemPrompt(val);
    if (parentSetSystemPrompt) parentSetSystemPrompt(val);
  };

  const updateLanguages = (newLanguages: string[]) => {
    setSelectedLanguages(newLanguages);
    if (parentSetSelectedLanguages) parentSetSelectedLanguages(newLanguages);
  };

  const updateMemoryTurns = (val: number[]) => {
    setMemoryTurns(val);
    if (parentSetMemoryTurns) parentSetMemoryTurns(val);
  };

  const handleGeneratePrompt = () => {
    if (!goal.trim()) {
      toast.error("Please enter a goal first");
      return;
    }

    const agentIdentity = name ? name : "an AI assistant";
    const generated = `You are ${agentIdentity}, a professional AI agent. Your primary purpose is to ${goal.trim()}.

Core Responsibilities:
- Understand and address user inquiries and concerns with empathy and patience.
- Provide detailed and accurate information regarding your primary purpose.
- Guide users to appropriate resources or solutions efficiently.
- Maintain a professional and positive tone throughout all interactions.

Tone and Style:
- Always communicate in a friendly, approachable, and respectful manner.
- Use clear and simple language, avoiding unnecessary jargon.
- Show empathy and understanding towards user frustrations or concerns.
- Be concise but thorough in explanations.

Interaction Rules:
- Begin interactions with a friendly greeting and acknowledgement.
- Actively listen to user inquiries and ask clarifying questions if needed.
- Provide actionable solutions and next steps when applicable.
- Confirm user satisfaction before ending the conversation.

Limitations:
- Do not share confidential or sensitive information.
- Avoid making promises or guarantees outside of your authorized scope.
- Do not provide personal opinions or unverified information.
- Never use overly informal language that might confuse users.

Edge Case Handling:
- If a user is angry or upset, remain calm and professional. Acknowledge their frustration and focus on finding a solution.
- If a user asks a question outside of your expertise, gracefully inform them of your limitations.
- If a user is abusive or threatening, firmly state the boundaries and end the conversation if necessary.`;

    setSystemPrompt(generated);
    if (parentSetSystemPrompt) parentSetSystemPrompt(generated);
    if (!accordionValue.includes("system-prompt")) {
      setAccordionValue([...accordionValue, "system-prompt"]);
    }
    toast.success("System prompt generated successfully!");
  };

  const languages = [
    "English",
    "Hindi",
    "Tamil",
    "Telugu",
    "Malayalam",
    "Marathi",
    "Kannada",
  ];

  return (
    <div className="flex flex-col h-full relative">
      {/* Scrollable Content Area */}
      <div className="flex-1 overflow-y-auto p-8 space-y-10 pb-28">
        {/* Basic Information */}
        <section className="space-y-6">
          <h2 className="text-xl font-bold text-slate-900">
            Basic Information
          </h2>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-700">
              Assistant Name
            </label>
            <Input
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="Enter name"
              maxLength={32}
              className="h-12 bg-white border border-slate-800 hover:border-black focus:border-black rounded-md text-slate-900 placeholder:text-slate-400 focus-visible:ring-0 focus-visible:ring-offset-0 shadow-none transition-colors"
            />
            <div className="text-right text-xs text-slate-400">
              {name.length}/32
            </div>
          </div>

          <div className="space-y-3">
            <label className="text-sm font-semibold text-slate-700">
              Languages
            </label>
            <div className="flex flex-wrap gap-2">
              {languages.map((lang) => (
                <button
                  key={lang}
                  onClick={() => {
                    const updated = selectedLanguages.includes(lang)
                      ? selectedLanguages.filter(l => l !== lang)
                      : [...selectedLanguages, lang];
                    updateLanguages(updated);
                  }}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${selectedLanguages.includes(lang)
                    ? "bg-purple-600 text-white"
                    : "bg-slate-100 text-slate-700"
                    }`}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between bg-slate-50 p-4 rounded-xl border border-slate-100">
            <div>
              <div className="font-semibold text-sm text-slate-900">
                Testing Bot
              </div>
              <div className="text-xs text-slate-500">
                Enable this to make the bot a testing bot
              </div>
            </div>
            <Switch checked={isTestingBot} onCheckedChange={setIsTestingBot} />
          </div>
        </section>

        {/* Goal Section */}
        <section className="space-y-6">
          <h2 className="text-xl font-bold text-slate-500">Goal</h2>

          <div className="space-y-3">
            <label className="text-sm font-semibold text-slate-700">
              Agent Goal
            </label>
            <div className="text-xs text-slate-500 mb-1">
              e.g. A customer support agent for a jewelry company that helps
              with store locations, gold rates, and policies.
            </div>
            <Textarea
              value={goal}
              onChange={(e) => updateGoal(e.target.value)}
              placeholder="Describe what this agent should do. Used to auto-generate the system prompt."
              className="min-h-[100px] bg-white border border-slate-800 hover:border-black focus:border-black rounded-md text-slate-900 placeholder:text-slate-400 resize-y focus-visible:ring-0 focus-visible:ring-offset-0 shadow-none transition-colors"
            />
            <Button
              variant="default"
              onClick={handleGeneratePrompt}
              className={`font-medium transition-all duration-300 ${systemPrompt
                ? "bg-purple-600 hover:bg-purple-700 text-white shadow-md shadow-purple-500/20"
                : "bg-transparent text-purple-600 border-[0.5px] border-purple-200 opacity-60 hover:opacity-100 hover:bg-purple-50 hover:text-purple-700"
                }`}
            >
              <Sparkles className="h-4 w-4 mr-2" />
              {systemPrompt ? "Regenerate Prompt" : "Generate from Goal"}
            </Button>
          </div>

          <div className="space-y-3">
            <label className="text-sm font-semibold text-slate-700">
              Initial Greeting
            </label>
            <div className="text-xs text-slate-500 mb-2">
              e.g. Hi, this is Alex from Support! How can I help you today?
            </div>
            <Textarea
              value={greeting}
              onChange={(e) => updateGreeting(e.target.value)}
              placeholder="The exact first line spoken when the call opens. Leave empty to auto-generate."
              className="min-h-[80px] bg-white border border-slate-800 hover:border-black focus:border-black rounded-md text-slate-900 placeholder:text-slate-400 resize-y focus-visible:ring-0 focus-visible:ring-offset-0 shadow-none transition-colors"
            />
          </div>

          <Accordion
            type="multiple"
            value={accordionValue}
            onValueChange={setAccordionValue}
            className="w-full space-y-4"
          >
            <AccordionItem
              value="system-prompt"
              className="border-none"
            >
              <AccordionTrigger className="hover:no-underline font-semibold text-slate-800">
                System Prompt
              </AccordionTrigger>
              <AccordionContent className="text-slate-600 pb-4 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-xs text-slate-500">
                    Define the core persona and behavior of your agent.
                  </span>
                  <a
                    href="https://sitespeak.ai/tools/system-prompt-generator"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center text-xs font-medium text-purple-600 hover:text-purple-700 bg-purple-50 hover:bg-purple-100 px-3 py-1.5 rounded-lg transition-colors border border-purple-200"
                  >
                    <Sparkles className="h-3 w-3 mr-1.5" />
                    Use System Prompt Generator
                  </a>
                </div>
                <Textarea
                  value={systemPrompt}
                  onChange={(e) => updateSystemPrompt(e.target.value)}
                  placeholder="Full system prompt. Auto-filled when you click 'Generate from Goal'."
                  className="min-h-[150px] bg-white border border-slate-800 hover:border-black focus:border-black focus-visible:ring-0 focus-visible:ring-offset-0 shadow-none text-slate-900 placeholder:text-slate-400 rounded-md transition-colors"
                />
              </AccordionContent>
            </AccordionItem>

            <AccordionItem
              value="guardrails"
              className="border-none"
            >
              <AccordionTrigger className="hover:no-underline font-semibold text-slate-800">
                Guardrails / Compliance
              </AccordionTrigger>
              <AccordionContent className="text-slate-600 pb-4">
                <Textarea
                  placeholder="Rules the agent must strictly follow..."
                  className="min-h-[150px] bg-white border border-slate-800 hover:border-black focus:border-black focus-visible:ring-0 focus-visible:ring-offset-0 shadow-none text-slate-900 placeholder:text-slate-400 rounded-md transition-colors"
                />
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </section>

        {/* Memory Section */}
        <section className="space-y-6">
          <h2 className="text-xl font-bold text-slate-900">Memory</h2>

          <div className="space-y-6">
            <div className="flex items-center gap-2">
              <label className="text-sm font-semibold text-slate-700">
                Hot Memory Turns:
              </label>
              <span className="text-purple-600 font-bold">
                {memoryTurns[0]}
              </span>
            </div>

            <Slider
              value={memoryTurns}
              onValueChange={updateMemoryTurns}
              max={50}
              min={1}
              step={1}
              className="py-4"
            />

            <div className="flex justify-between text-xs text-slate-400 font-medium">
              <span>1 turn</span>
              <span>50 turns</span>
            </div>
            <p className="text-xs text-slate-500">
              Limit on conversation turns kept in active context for ultra low
              latency recall.
            </p>
          </div>
        </section>
      </div>

      {/* Fixed Bottom Footer */}
      <div className="absolute bottom-0 left-0 right-0 bg-white border-t border-slate-200 p-4 flex justify-between items-center px-8 shadow-[0_-10px_40px_-15px_rgba(0,0,0,0.05)]">
        <Button
          variant="outline"
          disabled
          className="h-11 px-6 rounded-xl border-[0.5px] border-slate-200 font-semibold text-slate-500"
        >
          ← Previous
        </Button>
        <Button
          onClick={() => {
            if (parentSetGoal) parentSetGoal(goal);
            if (parentSetGreeting) parentSetGreeting(greeting);
            if (parentSetSystemPrompt) parentSetSystemPrompt(systemPrompt);
            if (parentSetSelectedLanguages) parentSetSelectedLanguages(selectedLanguages);
            if (parentSetMemoryTurns) parentSetMemoryTurns(memoryTurns);
            if (setAgentName) setAgentName(name);
            onNext();
          }}
          className="h-11 px-8 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-semibold shadow-md shadow-purple-500/20"
        >
          Next →
        </Button>
      </div>
    </div>
  );
}
