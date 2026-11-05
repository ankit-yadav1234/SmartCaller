"use client";

import { useEffect, useState, useRef } from "react";
import {
  Wrench,
  Plus,
  RefreshCw,
  Trash2,
  Play,
  Calendar,
  MessageSquare,
  PhoneForwarded,
  Globe,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Activity,
  Send,
  Zap,
  Sliders,
  Sparkles,
} from "lucide-react";
import { io, Socket } from "socket.io-client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

interface DynamicTool {
  id: string;
  name: string;
  description: string;
  actionType: "BOOK_APPOINTMENT" | "SEND_SMS" | "TRANSFER_CALL" | "API_WEBHOOK";
  parameters: any;
  endpointUrl: string | null;
  createdAt: string;
}

interface ToolExecutionLog {
  id: string;
  toolName: string;
  actionType: string;
  args: any;
  status: "SUCCESS" | "FAILED" | "WARNING";
  details: string;
  customerPhone?: string;
  timestamp: string;
}

export default function DynamicToolsPage() {
  const [tools, setTools] = useState<DynamicTool[]>([]);
  const [loading, setLoading] = useState(true);
  const [executionLogs, setExecutionLogs] = useState<ToolExecutionLog[]>([]);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"tools" | "history">("tools");

  // Form states for New Tool
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [actionType, setActionType] = useState<DynamicTool["actionType"]>("BOOK_APPOINTMENT");
  const [endpointUrl, setEndpointUrl] = useState("");
  const [parametersJson, setParametersJson] = useState('{\n  "date": "string",\n  "time": "string",\n  "customer_name": "string"\n}');

  // Test Runner Modal State
  const [testTool, setTestTool] = useState<DynamicTool | null>(null);
  const [testArgsJson, setTestArgsJson] = useState("");
  const [testPhone, setTestPhone] = useState("+919876543210");
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<any | null>(null);

  const socketRef = useRef<Socket | null>(null);

  // Quick Presets Handler
  const applyPreset = (type: DynamicTool["actionType"]) => {
    setActionType(type);
    switch (type) {
      case "BOOK_APPOINTMENT":
        setName("book_appointment");
        setDescription("Schedules an appointment slot in CRM calendar when caller requests a date and time");
        setEndpointUrl("https://api.crm.com/v1/appointments");
        setParametersJson('{\n  "date": "tomorrow",\n  "time": "10:30 AM",\n  "customer_name": "Rahul Verma"\n}');
        break;
      case "SEND_SMS":
        setName("send_sms_confirmation");
        setDescription("Sends an SMS or WhatsApp confirmation message with links or details directly to caller phone");
        setEndpointUrl("http://localhost:5000/webhooks/sms");
        setParametersJson('{\n  "message": "Thank you for contacting us. Your meeting has been confirmed.",\n  "phone": "+919876543210"\n}');
        break;
      case "TRANSFER_CALL":
        setName("transfer_to_human_agent");
        setDescription("Transfers the live phone call to a human supervisor or manager when caller requests human assistance");
        setEndpointUrl("+919876543210");
        setParametersJson('{\n  "department": "Senior Support",\n  "reason": "Caller requested manager escalation"\n}');
        break;
      case "API_WEBHOOK":
        setName("trigger_custom_webhook");
        setDescription("Pushes real-time call payload or customer request to external CRM or Webhook URL");
        setEndpointUrl("https://httpbin.org/post");
        setParametersJson('{\n  "event": "lead_qualified",\n  "details": "Customer interested in annual enterprise plan"\n}');
        break;
    }
  };

  const fetchTools = async () => {
    setLoading(true);
    try {
      const res = await fetch("http://localhost:5000/tools");
      if (res.ok) {
        const data = await res.json();
        setTools(data || []);
      }
    } catch (err) {
      console.error("Failed to load dynamic tools:", err);
      toast.error("Failed to connect to backend tools service");
    } finally {
      setLoading(false);
    }
  };

  const fetchHistory = async () => {
    try {
      const res = await fetch("http://localhost:5000/tools/history");
      if (res.ok) {
        const data = await res.json();
        setExecutionLogs(data.history || []);
      }
    } catch (err) {
      console.error("Failed to fetch tool history:", err);
    }
  };

  useEffect(() => {
    fetchTools();
    fetchHistory();

    // Connect real-time socket to listen for live call triggers
    const socket = io("http://localhost:5000");
    socketRef.current = socket;

    socket.on("tool_executed", (log: ToolExecutionLog) => {
      setExecutionLogs((prev) => [log, ...prev.slice(0, 49)]);
      toast.success(`Action Triggered: ${log.toolName}`, {
        description: log.details,
      });
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const handleCreateTool = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      let parsedParams = {};
      try {
        parsedParams = JSON.parse(parametersJson);
      } catch {
        toast.error("Invalid JSON format in parameters schema.");
        return;
      }

      const res = await fetch("http://localhost:5000/tools", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim().toLowerCase().replace(/\s+/g, "_"),
          description,
          actionType,
          endpointUrl,
          parameters: parsedParams,
        }),
      });

      if (res.ok) {
        setIsAddOpen(false);
        setName("");
        setDescription("");
        setEndpointUrl("");
        toast.success("New Dynamic Tool registered successfully!");
        fetchTools();
      } else {
        const err = await res.json();
        toast.error(err.error || "Failed to create tool");
      }
    } catch (err) {
      console.error(err);
      toast.error("Network error while saving dynamic tool");
    }
  };

  const openTestModal = (tool: DynamicTool) => {
    setTestTool(tool);
    setTestResult(null);

    // Populate realistic default arguments based on tool type
    if (tool.actionType === "BOOK_APPOINTMENT") {
      setTestArgsJson(JSON.stringify({ date: "Tomorrow", time: "11:00 AM", customer_name: "Amit Sharma" }, null, 2));
    } else if (tool.actionType === "SEND_SMS") {
      setTestArgsJson(JSON.stringify({ message: "Welcome to SmartCaller! Your details are confirmed.", phone: testPhone }, null, 2));
    } else if (tool.actionType === "TRANSFER_CALL") {
      setTestArgsJson(JSON.stringify({ department: "Customer Support", reason: "Billing inquiry escalation" }, null, 2));
    } else {
      setTestArgsJson(JSON.stringify({ event: "order_tracking_query", details: "Order ID #98213 status request" }, null, 2));
    }
  };

  const runExecutionTest = async () => {
    if (!testTool) return;
    setIsTesting(true);
    setTestResult(null);

    try {
      let parsedArgs = {};
      try {
        parsedArgs = JSON.parse(testArgsJson);
      } catch {
        toast.error("Test arguments must be valid JSON");
        setIsTesting(false);
        return;
      }

      const res = await fetch("http://localhost:5000/tools/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          toolName: testTool.name,
          args: parsedArgs,
          customerPhone: testPhone,
          roomId: "test-room-" + Date.now(),
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setTestResult(data.result);
        toast.success(`Executed ${testTool.name}`, {
          description: data.result?.details,
        });
        fetchHistory();
      } else {
        setTestResult({ status: "FAILED", error: data.error });
        toast.error(data.error || "Execution failed");
      }
    } catch (err: any) {
      setTestResult({ status: "FAILED", error: err.message });
      toast.error("Error executing dynamic tool");
    } finally {
      setIsTesting(false);
    }
  };

  const handleDeleteTool = async (id: string) => {
    if (!confirm("Are you sure you want to delete this tool definition?")) return;
    try {
      const res = await fetch(`http://localhost:5000/tools/${id}`, { method: "DELETE" });
      if (res.ok) {
        toast.success("Tool definition deleted");
        fetchTools();
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to delete tool");
    }
  };

  const renderToolIcon = (type: string) => {
    switch (type) {
      case "BOOK_APPOINTMENT":
        return <Calendar className="h-5 w-5 text-emerald-500" />;
      case "SEND_SMS":
        return <MessageSquare className="h-5 w-5 text-sky-500" />;
      case "TRANSFER_CALL":
        return <PhoneForwarded className="h-5 w-5 text-purple-500" />;
      default:
        return <Globe className="h-5 w-5 text-amber-500" />;
    }
  };

  const renderBadgeType = (type: string) => {
    switch (type) {
      case "BOOK_APPOINTMENT":
        return <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30">CALENDAR BOOKING</Badge>;
      case "SEND_SMS":
        return <Badge className="bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/30">SMS & WHATSAPP</Badge>;
      case "TRANSFER_CALL":
        return <Badge className="bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/30">CALL TRANSFER</Badge>;
      default:
        return <Badge className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30">REST WEBHOOK</Badge>;
    }
  };

  return (
    <div className="p-4 md:p-8 lg:p-10 max-w-7xl mx-auto space-y-8 pb-20 bg-background text-foreground transition-colors duration-300">
      {/* Top Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-border">
        <div className="space-y-1.5">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-500">
              <Wrench className="h-7 w-7" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
                Dynamic Actions & Function Calling
              </h1>
              <p className="text-muted-foreground text-xs md:text-sm font-medium">
                Tools that the AI Voice Agent invokes in real-time during phone calls (Twilio SMS, Calendar booking, Webhooks).
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            onClick={() => {
              fetchTools();
              fetchHistory();
              toast.info("Refreshed tools & execution logs");
            }}
            className="rounded-xl gap-2 font-semibold text-xs border-border"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </Button>

          <Button
            onClick={() => {
              applyPreset("BOOK_APPOINTMENT");
              setIsAddOpen(true);
            }}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold gap-2 rounded-xl shadow-sm cursor-pointer text-xs"
          >
            <Plus className="h-4 w-4" /> Add Dynamic Tool
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-border pb-3">
        <button
          onClick={() => setActiveTab("tools")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-xs transition-all ${
            activeTab === "tools"
              ? "bg-indigo-600 text-white shadow-sm"
              : "text-muted-foreground hover:bg-muted/50"
          }`}
        >
          <Sliders className="h-3.5 w-3.5" /> Registered Tools ({tools.length})
        </button>
        <button
          onClick={() => setActiveTab("history")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-xs transition-all ${
            activeTab === "history"
              ? "bg-indigo-600 text-white shadow-sm"
              : "text-muted-foreground hover:bg-muted/50"
          }`}
        >
          <Activity className="h-3.5 w-3.5" /> Live Execution Feed ({executionLogs.length})
        </button>
      </div>

      {/* VIEW: REGISTERED TOOLS */}
      {activeTab === "tools" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {loading ? (
            <div className="col-span-2 py-16 text-center text-muted-foreground text-xs font-medium">
              <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-indigo-500" />
              Loading dynamic tools...
            </div>
          ) : tools.length === 0 ? (
            <div className="col-span-2 py-16 text-center text-muted-foreground text-xs font-medium border border-dashed rounded-2xl">
              No dynamic tools registered. Click &quot;Add Dynamic Tool&quot; to register your first action.
            </div>
          ) : (
            tools.map((t) => (
              <Card
                key={t.id}
                className="border border-border/80 hover:border-indigo-500/40 transition-all shadow-sm hover:shadow-md rounded-2xl overflow-hidden bg-card"
              >
                <CardHeader className="pb-3 border-b border-border/40">
                  <div className="flex justify-between items-start gap-3">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 rounded-xl bg-muted/60 border border-border">
                        {renderToolIcon(t.actionType)}
                      </div>
                      <div>
                        <CardTitle className="text-base font-mono font-bold text-foreground flex items-center gap-2">
                          {t.name}
                        </CardTitle>
                        <CardDescription className="text-xs mt-0.5 line-clamp-2">
                          {t.description}
                        </CardDescription>
                      </div>
                    </div>
                    {renderBadgeType(t.actionType)}
                  </div>
                </CardHeader>

                <CardContent className="space-y-4 pt-4 text-xs">
                  <div className="p-3 bg-muted/30 rounded-xl border border-border/50 space-y-1 font-mono text-[11px]">
                    <div className="text-muted-foreground text-[10px] uppercase font-sans font-semibold">
                      Target Endpoint / Line
                    </div>
                    <div className="truncate text-indigo-500 font-semibold">
                      {t.endpointUrl || "Internal SmartCaller Engine"}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        onClick={() => openTestModal(t)}
                        className="h-8 text-xs font-bold gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg shadow-sm"
                      >
                        <Play className="h-3 w-3" /> Test Tool
                      </Button>
                    </div>

                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleDeleteTool(t.id)}
                      className="h-8 text-rose-500 hover:bg-rose-500/10 p-2 rounded-lg"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}

      {/* VIEW: LIVE EXECUTION FEED */}
      {activeTab === "history" && (
        <Card className="border border-border rounded-2xl shadow-sm bg-card overflow-hidden">
          <CardHeader className="border-b border-border pb-4">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <Zap className="h-4 w-4 text-amber-500" /> Real-time Tool Execution Logs
                </CardTitle>
                <CardDescription className="text-xs">
                  Live stream of actions executed by the Voice Agent or manual tests.
                </CardDescription>
              </div>
              <Badge variant="outline" className="text-xs font-mono font-bold">
                {executionLogs.length} events logged
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {executionLogs.length === 0 ? (
              <div className="py-16 text-center text-muted-foreground text-xs font-medium">
                No tool executions yet. Speak to the agent or click &quot;Test Tool&quot; to trigger an action.
              </div>
            ) : (
              <div className="divide-y divide-border">
                {executionLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-4 hover:bg-muted/30 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-start gap-3">
                      <div className="p-2 rounded-lg bg-muted border border-border mt-0.5">
                        {renderToolIcon(log.actionType)}
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono font-bold text-foreground">{log.toolName}</span>
                          <span className="text-muted-foreground text-[11px]">for</span>
                          <span className="font-mono text-indigo-500 font-semibold">
                            {log.customerPhone || "Active Caller"}
                          </span>
                          <Badge
                            variant="outline"
                            className={`text-[10px] font-bold ${
                              log.status === "SUCCESS"
                                ? "text-emerald-500 border-emerald-500/30 bg-emerald-500/10"
                                : log.status === "WARNING"
                                ? "text-amber-500 border-amber-500/30 bg-amber-500/10"
                                : "text-rose-500 border-rose-500/30 bg-rose-500/10"
                            }`}
                          >
                            {log.status}
                          </Badge>
                        </div>
                        <p className="text-muted-foreground text-[11px] leading-relaxed">
                          {log.details}
                        </p>
                      </div>
                    </div>

                    <div className="text-muted-foreground text-[11px] font-mono whitespace-nowrap md:text-right">
                      {new Date(log.timestamp).toLocaleTimeString()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* CREATE TOOL DIALOG */}
      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent className="max-w-lg bg-card text-card-foreground border border-border rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-indigo-500" /> Register Dynamic Action Tool
            </DialogTitle>
            <DialogDescription className="text-xs">
              Select an action preset or define custom parameter schemas for Gemini function calling.
            </DialogDescription>
          </DialogHeader>

          {/* Preset Buttons */}
          <div className="grid grid-cols-2 gap-2 pt-1 pb-2">
            <Button
              type="button"
              variant={actionType === "BOOK_APPOINTMENT" ? "default" : "outline"}
              size="sm"
              onClick={() => applyPreset("BOOK_APPOINTMENT")}
              className="text-xs justify-start gap-2 h-9"
            >
              <Calendar className="h-3.5 w-3.5 text-emerald-500" /> Calendar Booking
            </Button>
            <Button
              type="button"
              variant={actionType === "SEND_SMS" ? "default" : "outline"}
              size="sm"
              onClick={() => applyPreset("SEND_SMS")}
              className="text-xs justify-start gap-2 h-9"
            >
              <MessageSquare className="h-3.5 w-3.5 text-sky-500" /> Send SMS / Text
            </Button>
            <Button
              type="button"
              variant={actionType === "TRANSFER_CALL" ? "default" : "outline"}
              size="sm"
              onClick={() => applyPreset("TRANSFER_CALL")}
              className="text-xs justify-start gap-2 h-9"
            >
              <PhoneForwarded className="h-3.5 w-3.5 text-purple-500" /> Call Transfer
            </Button>
            <Button
              type="button"
              variant={actionType === "API_WEBHOOK" ? "default" : "outline"}
              size="sm"
              onClick={() => applyPreset("API_WEBHOOK")}
              className="text-xs justify-start gap-2 h-9"
            >
              <Globe className="h-3.5 w-3.5 text-amber-500" /> REST API Webhook
            </Button>
          </div>

          <form onSubmit={handleCreateTool} className="space-y-4 pt-1 text-xs">
            <div className="space-y-1.5">
              <label className="font-semibold text-muted-foreground">Function Name (snake_case)</label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="book_slot_crm"
                required
                className="bg-transparent border-input text-foreground h-9 rounded-lg font-mono text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-muted-foreground">Description (Instructs Gemini when to trigger)</label>
              <Input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Schedules an appointment in CRM calendar when caller requests"
                required
                className="bg-transparent border-input text-foreground h-9 rounded-lg text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-muted-foreground">Endpoint URL or Target Transfer Number</label>
              <Input
                value={endpointUrl}
                onChange={(e) => setEndpointUrl(e.target.value)}
                placeholder="https://api.yourcrm.com/v1/book or +919876543210"
                className="bg-transparent border-input text-foreground h-9 rounded-lg font-mono text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-muted-foreground">Parameters Schema (JSON Schema)</label>
              <textarea
                rows={4}
                value={parametersJson}
                onChange={(e) => setParametersJson(e.target.value)}
                className="w-full p-2.5 bg-muted/40 border border-input rounded-lg text-foreground font-mono text-[11px] focus:outline-none"
              />
            </div>

            <DialogFooter className="pt-3 border-t border-border">
              <Button type="button" variant="ghost" className="h-9 text-xs" onClick={() => setIsAddOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold h-9 px-4 text-xs">
                Save Dynamic Tool
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* INTERACTIVE TEST RUNNER MODAL */}
      <Dialog open={!!testTool} onOpenChange={(open) => !open && setTestTool(null)}>
        <DialogContent className="max-w-md bg-card text-card-foreground border border-border rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <Play className="h-4 w-4 text-emerald-500" /> Test Tool: {testTool?.name}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Simulate dynamic execution as if the caller spoke the request on a live phone call.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 pt-1 text-xs">
            <div className="space-y-1.5">
              <label className="font-semibold text-muted-foreground">Caller Phone Number (Context)</label>
              <Input
                value={testPhone}
                onChange={(e) => setTestPhone(e.target.value)}
                placeholder="+919876543210"
                className="bg-transparent border-input text-foreground h-9 rounded-lg font-mono text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-muted-foreground">Execution Arguments (JSON)</label>
              <textarea
                rows={4}
                value={testArgsJson}
                onChange={(e) => setTestArgsJson(e.target.value)}
                className="w-full p-2.5 bg-muted/40 border border-input rounded-lg text-foreground font-mono text-[11px] focus:outline-none"
              />
            </div>

            {testResult && (
              <div
                className={`p-3 rounded-xl border space-y-1.5 font-mono text-[11px] ${
                  testResult.status === "SUCCESS"
                    ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400"
                    : testResult.status === "WARNING"
                    ? "bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400"
                    : "bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400"
                }`}
              >
                <div className="font-sans font-bold flex items-center gap-1.5 text-xs">
                  {testResult.status === "SUCCESS" ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : testResult.status === "WARNING" ? (
                    <AlertTriangle className="h-4 w-4" />
                  ) : (
                    <XCircle className="h-4 w-4" />
                  )}
                  Execution Result: {testResult.status}
                </div>
                <div className="text-[11px]">{testResult.details || testResult.error}</div>
              </div>
            )}

            <DialogFooter className="pt-2 border-t border-border">
              <Button type="button" variant="ghost" className="h-9 text-xs" onClick={() => setTestTool(null)}>
                Close
              </Button>
              <Button
                type="button"
                onClick={runExecutionTest}
                disabled={isTesting}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-9 px-4 text-xs gap-1.5"
              >
                {isTesting ? <RefreshCw className="h-3 w-3 animate-spin" /> : <Send className="h-3 w-3" />}
                {isTesting ? "Executing..." : "Execute Test"}
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
