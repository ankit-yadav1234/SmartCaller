"use client";

import {
  LucideIcon,
  LayoutDashboard,
  Users,
  PhoneCall,
  PieChart,
  Bot,
  Settings,
  History as HistoryIcon,
  MessageSquare,
  Mic,
  Layers,
  Hash,
  Mail,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

interface NavItem {
  name: string;
  href: string;
  icon: LucideIcon;
}

const navigation: NavItem[] = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Agents", href: "/agents-list", icon: Users },
  { name: "Calls", href: "/calls", icon: PhoneCall },
  { name: "Auto Dialer", href: "/auto-dialer", icon: Layers },
  { name: "AI Email & Bulk", href: "/emails", icon: Mail },
  { name: "AI Chatbot", href: "/chatbot", icon: Bot },
  { name: "Dynamic Tools", href: "/tools", icon: Settings },
  { name: "AI Workforce", href: "/agents", icon: Bot },
  { name: "Phone Numbers", href: "/phone-numbers", icon: Hash },
  { name: "Implementation Tracker", href: "/implementation-dashboard", icon: Layers },
  // { name: "Recordings", href: "/recordings", icon: Mic },
  // { name: "Transcripts", href: "/transcripts", icon: MessageSquare },
  // { name: "Mission Logs", href: "/logs", icon: HistoryIcon },
  { name: "Analytics", href: "/analytics", icon: PieChart },
  { name: "Settings", href: "/settings", icon: Settings },
];

import { UserButton, useUser, SignInButton } from "@clerk/nextjs";
import { useTheme } from "next-themes";
import { Sun, Moon, Laptop } from "lucide-react";
import { useEffect, useState } from "react";

export default function Sidebar() {
  const pathname = usePathname();
  const { user, isSignedIn, isLoaded } = useUser();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // Avoid hydration mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <div className="flex h-full w-full flex-col bg-card text-card-foreground border-r border-border transition-colors duration-300">
      <div className="flex h-16 items-center px-6 border-b border-border">
        <span className="text-base font-bold tracking-tight text-foreground flex items-center gap-2">
          <div className="h-6 w-6 rounded bg-indigo-500 shrink-0" />
          SmartCaller
        </span>
      </div>
      <nav className="flex-1 overflow-y-auto space-y-1 px-3 py-4 scrollbar-thin">
        {navigation.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.name}
              href={item.href}
              className={`group flex items-center rounded-lg px-3 py-2 text-sm font-medium transition-all ${
                isActive
                  ? "bg-primary/10 text-primary border border-primary/20"
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              }`}
            >
              <item.icon
                className={`mr-3 h-4 w-4 shrink-0 transition-colors ${
                  isActive ? "text-primary" : "text-muted-foreground group-hover:text-accent-foreground"
                }`}
              />
              {item.name}
            </Link>
          );
        })}
      </nav>
      <div className="p-4 border-t border-border space-y-3">
        {/* User profile */}
        <div className="flex items-center gap-3 px-2 py-2 rounded-xl bg-muted/50 border border-border/50">
          {!isLoaded ? (
            <div className="h-8 w-8 rounded-full bg-muted animate-pulse" />
          ) : isSignedIn ? (
            <>
              <UserButton />
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-semibold truncate text-foreground">
                  {user?.fullName || user?.primaryEmailAddress?.emailAddress || "User Account"}
                </span>
                <span className="text-[10px] text-muted-foreground font-medium">Pro Plan</span>
              </div>
            </>
          ) : (
            <SignInButton mode="modal">
              <button className="w-full py-1.5 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors cursor-pointer">
                Sign In with Clerk
              </button>
            </SignInButton>
          )}
        </div>

        {/* Theme select switch */}
        {mounted && (
          <div className="flex items-center justify-between gap-1 p-1 bg-muted rounded-xl border border-border/30">
            <button
              onClick={() => setTheme("light")}
              className={`flex-1 flex items-center justify-center py-1.5 rounded-lg text-xs font-medium transition-all ${
                theme === "light"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              title="Light Mode"
            >
              <Sun className="h-4 w-4" />
            </button>
            <button
              onClick={() => setTheme("dark")}
              className={`flex-1 flex items-center justify-center py-1.5 rounded-lg text-xs font-medium transition-all ${
                theme === "dark"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              title="Dark Mode"
            >
              <Moon className="h-4 w-4" />
            </button>
            <button
              onClick={() => setTheme("system")}
              className={`flex-1 flex items-center justify-center py-1.5 rounded-lg text-xs font-medium transition-all ${
                theme === "system"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              title="System Default"
            >
              <Laptop className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

