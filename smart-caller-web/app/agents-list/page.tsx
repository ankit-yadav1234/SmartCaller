"use client";

import { useEffect, useState } from "react";
import { Search, MoreVertical, Edit, Copy, Trash2, Activity } from "lucide-react";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ClientDialog } from "@/components/ClientDialog";
import { getApiUrl } from "@/lib/api";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function ClientsPage() {
  const [clients, setClients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  const fetchClients = async () => {
    setLoading(true);
    try {
      const response = await fetch(getApiUrl("/clients"), { cache: "no-store" });
      if (response.ok) {
        const data = await response.json();
        setClients(Array.isArray(data) ? data : []);
      } else {
        setClients([]);
      }
    } catch (error) {
      console.warn("Backend server offline. Setting empty contact list.");
      setClients([]);
    } finally {
      setLoading(false);
    }
  };

  const deleteClient = async (id: string) => {
    if (!confirm("Are you sure you want to delete this contact?")) return;
    try {
      const response = await fetch(getApiUrl(`/clients/${id}`), {
        method: "DELETE",
      });
      if (response.ok) {
        fetchClients();
      }
    } catch (error) {
      console.error("Failed to delete client:", error);
    }
  };

  useEffect(() => {
    fetchClients();
  }, []);

  const filteredClients = clients.filter(client => 
    client.name?.toLowerCase()?.includes(searchTerm.toLowerCase()) ||
    client.phone?.includes(searchTerm) ||
    (client.email && client.email.toLowerCase()?.includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="p-4 md:p-8 lg:p-10 max-w-7xl mx-auto space-y-8 min-h-screen animate-in fade-in duration-500">
      {/* Header Area */}
      <div className="flex justify-between items-center bg-card p-6 rounded-xl border border-border shadow-sm">
        <div className="flex items-center gap-4">
          <h1 className="text-2xl font-bold text-foreground tracking-tight">Contacts Directory</h1>
          <div className="bg-primary/10 text-primary border border-primary/20 px-2.5 py-0.5 rounded-full text-xs font-semibold">
            {clients.length} Total
          </div>
        </div>
        <div className="flex items-center gap-3">
          <ClientDialog 
            onClientSaved={fetchClients} 
            trigger={
              <Button className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg px-4 font-semibold text-sm">
                + Create Contact
              </Button>
            }
          />
        </div>
      </div>

      <div className="bg-card p-1 rounded-xl border border-border shadow-sm">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search contacts by name, phone or email..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-11 h-12 bg-transparent border-none text-foreground font-medium text-sm focus-visible:ring-0 placeholder:text-muted-foreground/60" 
          />
        </div>
      </div>

      {loading ? (
         <div className="flex justify-center py-20">
            <div className="h-8 w-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
         </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredClients.map((client) => {
             const calls = client.calls || [];
             const totalDurationSeconds = calls.reduce((acc: number, c: any) => acc + (c.duration || 0), 0);
             const minutes = Math.floor(totalDurationSeconds / 60);
             const completedCalls = calls.filter((c: any) => c.status === 'COMPLETED').length;
             const successRate = calls.length > 0 ? Math.round((completedCalls / calls.length) * 100) : 0;
             const failedCalls = calls.length - completedCalls;

             return (
              <div key={client.id} className="bg-card text-card-foreground rounded-xl p-6 border border-border hover:border-indigo-500/30 transition-all group relative">
                {/* Top Row: Initials, Name, Dropdown */}
                <div className="flex justify-between items-start mb-2">
                  <Link href={`/agents-list/${client.id}`} className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center text-foreground font-bold text-base shrink-0 border border-border/80">
                      {client.name?.[0]?.toUpperCase() || '?'}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-semibold text-foreground text-base truncate group-hover:text-indigo-500 transition-colors">
                        {client.name || 'Unknown Contact'}
                      </h3>
                      <p className="text-xs text-muted-foreground mt-0.5 truncate">
                        {client.phone}
                      </p>
                    </div>
                  </Link>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8 p-0 rounded-lg hover:bg-muted text-muted-foreground cursor-pointer">
                        <MoreVertical className="h-4.5 w-4.5" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48">
                      <Link href={`/agents-list/${client.id}`}>
                        <DropdownMenuItem className="cursor-pointer">
                          <Activity className="mr-2 h-4 w-4 text-emerald-500" />
                          <span>View Logs</span>
                        </DropdownMenuItem>
                      </Link>
                      
                      <ClientDialog 
                        onClientSaved={fetchClients} 
                        client={client}
                        trigger={
                          <div className="w-full flex items-center cursor-pointer rounded-sm px-2 py-1.5 text-sm hover:bg-muted">
                            <Edit className="mr-2 h-4 w-4 text-purple-500" />
                            <span>Edit Profile</span>
                          </div>
                        }
                      />
                      
                      <DropdownMenuItem className="cursor-pointer" onClick={() => {
                        navigator.clipboard.writeText(`Name: ${client.name}\nPhone: ${client.phone}\nNotes: ${client.query}`);
                        alert("Contact details copied to clipboard!");
                      }}>
                        <Copy className="mr-2 h-4 w-4 text-indigo-500" />
                        <span>Copy Profile</span>
                      </DropdownMenuItem>

                      <DropdownMenuSeparator />
                      
                      <DropdownMenuItem 
                        onClick={() => deleteClient(client.id)}
                        className="text-rose-500 focus:text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        <span>Delete Contact</span>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                <div className="flex justify-end mt-1 mb-4">
                  {client.email ? (
                    <span className="text-xs text-muted-foreground truncate">{client.email}</span>
                  ) : (
                    <span className="text-xs text-muted-foreground/40 italic">No Email Added</span>
                  )}
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-2 gap-y-4 pt-4 border-t border-border/50">
                  <div className="flex flex-col">
                    <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Conversations</span>
                    <span className="text-base font-bold text-foreground mt-0.5">{calls.length}</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Total Duration</span>
                    <span className="text-base font-bold text-foreground mt-0.5">{minutes} mins</span>
                  </div>
                  
                  <div className="flex flex-col">
                    <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Success Rate</span>
                    <span className={`text-base font-bold mt-0.5 ${successRate >= 80 ? 'text-emerald-500' : successRate > 30 ? 'text-amber-500' : 'text-rose-500'}`}>
                      {successRate}%
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Failed Calls</span>
                    <span className="text-base font-bold text-foreground mt-0.5">{failedCalls}</span>
                  </div>
                </div>

              </div>
             );
          })}
        </div>
      )}
    </div>
  );
}
