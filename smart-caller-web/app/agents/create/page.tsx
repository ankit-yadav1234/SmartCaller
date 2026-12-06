"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { TopNav } from "./components/TopNav";
import { AgentSidebar } from "./components/AgentSidebar";
import { PersonalBehavior } from "./components/PersonalBehavior";
import { ChannelsMapping } from "./components/ChannelsMapping";
import { ToolsMapping } from "./components/ToolsMapping";
import { VoiceIntegration } from "./components/VoiceIntegration";
import { ChatIntegration } from "./components/ChatIntegration";
import { EmailIntegration } from "./components/EmailIntegration";
import { EntityExtraction } from "./components/EntityExtraction";
import { getApiUrl } from "@/lib/api";

export default function CreateAgentPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("personal");
  const [completedTabs, setCompletedTabs] = useState<string[]>([]);
  
  // Unified Agent Workforce State
  const [agentName, setAgentName] = useState("My Custom Agent");
  const [goal, setGoal] = useState("");
  const [greeting, setGreeting] = useState("");
  const [systemPrompt, setSystemPrompt] = useState("");
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>(["English", "Hindi"]);
  const [memoryTurns, setMemoryTurns] = useState<number[]>([10]);
  const [selectedVoice, setSelectedVoice] = useState("Puck (Male) - Upbeat, energetic, and playful (Default)");
  const [channelsData, setChannelsData] = useState<any>({
    liveChat: true,
    emailSupport: true,
    whatsappSupport: true,
    handoffEnabled: true,
    handoffPhone: "",
    callType: "Inbound",
    assignedPhone: "",
    timeoutMessage: "Are you still there? Please let me know if you need assistance.",
    summaryPrompt: ""
  });
  const [entities, setEntities] = useState<any[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleCreateAgent = async (currentEntities?: any[]) => {
    setIsSubmitting(true);
    try {
      const finalEntities = currentEntities || entities;
      const resolvedInstructions = systemPrompt.trim() || (goal.trim() ? `You are ${agentName}. Your goal is to: ${goal.trim()}` : "You are a professional AI voice assistant.");
      const resolvedGreeting = greeting.trim() || undefined;

      const payload = {
        name: agentName || "New AI Agent",
        voiceProvider: selectedVoice || "Puck (Male)",
        language: selectedLanguages?.[0] === "Hindi" ? "hi-IN" : "en-US",
        script: resolvedInstructions,
        prompt: resolvedInstructions,
        greeting: resolvedGreeting,
        channels: {
          ...channelsData,
          channelsList: ["Voice", "Chat", "Email", "WhatsApp"]
        },
        tools: {
          enabledTools: ["book_appointment", "send_sms_confirmation", "transfer_to_human_agent", "trigger_custom_webhook"]
        },
        metadata: {
          goal: goal,
          selectedLanguages: selectedLanguages,
          memoryTurns: memoryTurns[0] || 10,
          entities: finalEntities
        }
      };

      const res = await fetch(getApiUrl("/agents"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        throw new Error(`Server returned status ${res.status}`);
      }

      const created = await res.json();
      toast.success("AI Agent successfully created!", {
        description: `Agent '${created.name}' has been deployed to AI Workforce with your custom instructions.`
      });

      setTimeout(() => {
        router.push("/agents");
      }, 1200);
    } catch (error: any) {
      toast.error("Failed to create agent: " + (error?.message || "Unknown error"));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col transition-colors duration-300">
      <TopNav />

      <div className="flex flex-col lg:flex-row flex-1 max-w-[1600px] w-full mx-auto p-6 gap-6">
        <div className="w-full lg:w-64 flex-shrink-0">
          <AgentSidebar activeTab={activeTab} setActiveTab={setActiveTab} completedTabs={completedTabs} />
        </div>

        <div className="flex-1 bg-card text-card-foreground rounded-xl shadow-sm border border-border overflow-hidden">
          {activeTab === "personal" && <PersonalBehavior 
            agentName={agentName}
            setAgentName={setAgentName}
            goal={goal}
            setGoal={setGoal}
            greeting={greeting}
            setGreeting={setGreeting}
            systemPrompt={systemPrompt}
            setSystemPrompt={setSystemPrompt}
            selectedLanguages={selectedLanguages}
            setSelectedLanguages={setSelectedLanguages}
            memoryTurns={memoryTurns}
            setMemoryTurns={setMemoryTurns}
            onNext={() => {
              setCompletedTabs(prev => !prev.includes("personal") ? [...prev, "personal"] : prev);
              setActiveTab("channels");
            }} 
          />}
          {activeTab === "channels" && <ChannelsMapping 
            channelsData={channelsData}
            setChannelsData={setChannelsData}
            onNext={() => {
              setCompletedTabs(prev => !prev.includes("channels") ? [...prev, "channels"] : prev);
              setActiveTab("tools");
            }} 
            onPrev={() => setActiveTab("personal")} 
          />}
          {activeTab === "tools" && <ToolsMapping 
            onNext={() => {
              setCompletedTabs(prev => !prev.includes("tools") ? [...prev, "tools"] : prev);
              setActiveTab("voice");
            }} 
            onPrev={() => setActiveTab("channels")} 
          />}
          {activeTab === "voice" && <VoiceIntegration 
            selectedVoice={selectedVoice}
            setSelectedVoice={setSelectedVoice}
            onNext={() => {
              setCompletedTabs(prev => !prev.includes("voice") ? [...prev, "voice"] : prev);
              setActiveTab("chat");
            }} 
            onPrev={() => setActiveTab("tools")} 
          />}
          {activeTab === "chat" && <ChatIntegration 
            onNext={() => {
              setCompletedTabs(prev => !prev.includes("chat") ? [...prev, "chat"] : prev);
              setActiveTab("email");
            }} 
            onPrev={() => setActiveTab("voice")} 
          />}
          {activeTab === "email" && <EmailIntegration 
            onNext={() => {
              setCompletedTabs(prev => !prev.includes("email") ? [...prev, "email"] : prev);
              setActiveTab("entity");
            }} 
            onPrev={() => setActiveTab("chat")} 
          />}
          {activeTab === "entity" && <EntityExtraction 
            entities={entities}
            setEntities={setEntities}
            onSubmit={(entitiesList) => handleCreateAgent(entitiesList)} 
            onPrev={() => setActiveTab("email")} 
          />}
          {activeTab !== "personal" && activeTab !== "channels" && activeTab !== "tools" && activeTab !== "voice" && activeTab !== "chat" && activeTab !== "email" && activeTab !== "entity" && (
            <div className="p-10 text-center text-muted-foreground">
              <h2 className="text-lg font-semibold mb-1">Coming Soon</h2>
              <p className="text-sm">This section is under development.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
