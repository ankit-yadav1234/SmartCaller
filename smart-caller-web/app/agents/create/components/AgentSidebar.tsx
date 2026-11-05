"use client";

import { User, Share2, Wrench, Mic, ClipboardList, AlertCircle, CheckCircle2, MessageSquare, Mail } from "lucide-react";

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  completedTabs: string[];
}

export function AgentSidebar({ activeTab, setActiveTab, completedTabs }: SidebarProps) {
  const tabs = [
    { id: "personal", label: "Persona &\nBehavior", icon: User, error: true },
    { id: "channels", label: "Channels & Phone\nMapping", icon: Share2 },
    { id: "tools", label: "Tools", icon: Wrench },
    { id: "voice", label: "Voice Integration", icon: Mic },
    { id: "chat", label: "Chat Integration", icon: MessageSquare },
    { id: "email", label: "Email Integration", icon: Mail },
    { id: "entity", label: "Entity Extraction", icon: ClipboardList },
  ];

  return (
    <div className="flex flex-col gap-2">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;
        const isCompleted = completedTabs.includes(tab.id);

        return (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-3 p-3.5 rounded-xl transition-all text-left w-full border ${
              isActive
                ? "bg-purple-100/70 dark:bg-purple-950/40 border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-300 font-medium"
                : "border-transparent hover:bg-muted text-muted-foreground hover:text-foreground"
            }`}
          >
            <Icon className={`h-5 w-5 shrink-0 ${isActive ? "text-purple-600 dark:text-purple-400" : "text-muted-foreground"}`} />
            <span className={`text-sm leading-snug whitespace-pre-line flex-1 ${isActive ? "font-semibold text-purple-900 dark:text-purple-100" : "text-muted-foreground font-medium"}`}>
              {tab.label}
            </span>
            {isCompleted ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
            ) : tab.error ? (
              <AlertCircle className="h-4 w-4 text-rose-500 shrink-0" />
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
