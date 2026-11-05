"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export function TopNav() {
  return (
    <div className="bg-card border-b border-border h-16 flex items-center px-6 gap-4 transition-colors duration-300">
      <Link href="/agents" className="flex items-center text-foreground hover:text-primary font-bold gap-3 text-lg transition-colors">
        <ArrowLeft className="h-5 w-5 text-muted-foreground hover:text-foreground transition-colors" />
        <span>Create Agent</span>
      </Link>
    </div>
  );
}
