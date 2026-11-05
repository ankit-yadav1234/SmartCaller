"use client";

import { useState, useEffect } from "react";
import { Plus, Bot, Mic, Languages, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { getApiUrl } from "@/lib/api";
import { Label } from "@/components/ui/label";
import { 
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue 
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

interface AgentDialogProps {
  onAgentSaved: () => void;
  agent?: any;
  trigger?: React.ReactNode;
}

export function AgentDialog({ onAgentSaved, agent, trigger }: AgentDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    voiceProvider: "ElevenLabs - Marcus",
    language: "en-US",
    script: ""
  });

  useEffect(() => {
    if (agent) {
      setFormData({
        name: agent.name || "",
        voiceProvider: agent.voiceProvider || "ElevenLabs - Marcus",
        language: agent.language || "en-US",
        script: agent.script || ""
      });
    }
  }, [agent]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const url = agent 
      ? getApiUrl(`/agents/${agent.id}`) 
      : getApiUrl("/agents");
    const method = agent ? "PUT" : "POST";

    try {
      const response = await fetch(url, {
        method: method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        setOpen(false);
        if (!agent) setFormData({ name: "", voiceProvider: "ElevenLabs - Marcus", language: "en-US", script: "" });
        onAgentSaved();
      }
    } catch (error) {
      console.error("Failed to save agent:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs h-10 px-4 rounded-lg cursor-pointer">
            <Plus className="mr-2 h-4 w-4" /> Create Voice Agent
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="w-[calc(100%-2rem)] sm:max-w-xl bg-card border border-border text-card-foreground max-h-[90vh] overflow-y-auto">
        <form onSubmit={handleSubmit} className="space-y-6 text-xs">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-foreground flex items-center gap-2">
              <Bot className="h-5 w-5 text-indigo-500" />
              {agent ? "Edit AI Agent" : "Design New Agent"}
            </DialogTitle>
            <DialogDescription className="text-muted-foreground text-xs font-medium">
              {agent ? "Fine-tune your agent's personality and instructions." : "Configure Your AI's Voice, Language, and Behavior."}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label className="font-semibold text-muted-foreground flex items-center gap-1.5">
                <Bot className="h-3.5 w-3.5 text-indigo-500" /> Agent Identity
              </Label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="bg-transparent border-input h-10 rounded-lg text-foreground"
                placeholder="e.g. Sales Specialist"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
               <div className="space-y-1.5">
                <Label className="font-semibold text-muted-foreground flex items-center gap-1.5">
                  <Mic className="h-3.5 w-3.5 text-indigo-500" /> Voice Engine
                </Label>
                <Select 
                  value={formData.voiceProvider} 
                  onValueChange={(val: string) => setFormData({ ...formData, voiceProvider: val })}
                >
                  <SelectTrigger className="bg-transparent border-input h-10 rounded-lg text-foreground">
                    <SelectValue placeholder="Select Voice" />
                  </SelectTrigger>
                  <SelectContent className="bg-popover text-popover-foreground border border-border">
                    <SelectItem value="ElevenLabs - Marcus">ElevenLabs (Marcus)</SelectItem>
                    <SelectItem value="ElevenLabs - Sarah">ElevenLabs (Sarah)</SelectItem>
                    <SelectItem value="Google - Journey">Google (Journey)</SelectItem>
                    <SelectItem value="OpenAI - Alloy">OpenAI (Alloy)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="font-semibold text-muted-foreground flex items-center gap-1.5">
                  <Languages className="h-3.5 w-3.5 text-indigo-500" /> Language
                </Label>
                <Select 
                  value={formData.language} 
                  onValueChange={(val: string) => setFormData({ ...formData, language: val })}
                >
                  <SelectTrigger className="bg-transparent border-input h-10 rounded-lg text-foreground">
                    <SelectValue placeholder="Select Language" />
                  </SelectTrigger>
                  <SelectContent className="bg-popover text-popover-foreground border border-border">
                    <SelectItem value="en-US">English (US)</SelectItem>
                    <SelectItem value="hi-IN">Hindi (India)</SelectItem>
                    <SelectItem value="en-GB">English (UK)</SelectItem>
                    <SelectItem value="es-ES">Spanish</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="font-semibold text-muted-foreground flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-indigo-500" /> Behavior Script
              </Label>
              <Textarea
                value={formData.script}
                onChange={(e) => setFormData({ ...formData, script: e.target.value })}
                className="bg-transparent border-input min-h-[140px] rounded-lg text-foreground leading-relaxed"
                placeholder="Instructions for the AI to follow during the conversation..."
                required
              />
              <p className="text-[10px] text-muted-foreground">Define explicit milestones for the AI agent to steer during the live call.</p>
            </div>
          </div>

          <DialogFooter className="pt-4 border-t border-border mt-6">
            <Button type="submit" disabled={loading} className="w-full h-11 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-lg cursor-pointer">
              {loading ? "Deploying Agent..." : (agent ? "Update Agent" : "Deploy AI Agent")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
