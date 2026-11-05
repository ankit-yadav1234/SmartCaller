"use client";

import { useState, useEffect } from "react";
import { Plus } from "lucide-react";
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

interface ClientDialogProps {
  onClientSaved: () => void;
  client?: any;
  trigger?: React.ReactNode;
}

export function ClientDialog({ onClientSaved, client, trigger }: ClientDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    query: ""
  });

  useEffect(() => {
    if (client) {
      setFormData({
        name: client.name || "",
        phone: client.phone || "",
        email: client.email || "",
        query: client.query || ""
      });
    }
  }, [client]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const url = client 
      ? getApiUrl(`/clients/${client.id}`) 
      : getApiUrl("/clients");
    const method = client ? "PUT" : "POST";

    try {
      const response = await fetch(url, {
        method: method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        setOpen(false);
        if (!client) setFormData({ name: "", phone: "", email: "", query: "" });
        onClientSaved();
      }
    } catch (error) {
      console.error("Failed to save client:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs h-10 px-4 rounded-lg cursor-pointer">
            <Plus className="mr-2 h-4 w-4" /> Add New Contact
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="w-[calc(100%-2rem)] sm:max-w-md bg-card border border-border text-card-foreground">
        <form onSubmit={handleSubmit} className="space-y-6 text-xs">
          <DialogHeader>
            <DialogTitle className="text-foreground text-lg font-bold">{client ? "Edit Contact" : "Add Contact"}</DialogTitle>
            <DialogDescription className="text-muted-foreground text-xs font-medium">
              {client ? "Update contact profile details." : "Enter contact details to register in dialer directory."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="name" className="font-semibold text-muted-foreground">Full Name</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="bg-transparent border-input text-foreground h-10 rounded-lg"
                placeholder="Ankit Kumar"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="phone" className="font-semibold text-muted-foreground">Phone Number</Label>
              <Input
                id="phone"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="bg-transparent border-input text-foreground h-10 rounded-lg"
                placeholder="+91..."
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="email" className="font-semibold text-muted-foreground">Email Address</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="bg-transparent border-input text-foreground h-10 rounded-lg"
                placeholder="ankit@example.com"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="query" className="font-semibold text-muted-foreground">Internal Notes / Queries</Label>
              <Input
                id="query"
                value={formData.query}
                onChange={(e) => setFormData({ ...formData, query: e.target.value })}
                className="bg-transparent border-input text-foreground h-10 rounded-lg"
                placeholder="Interested in products..."
              />
            </div>
          </div>

          <DialogFooter className="pt-4 border-t border-border mt-6">
            <Button type="submit" disabled={loading} className="w-full h-11 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-lg cursor-pointer">
              {loading ? "Saving Profile..." : "Save Contact Info"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
