"use client";

import { useState } from "react";
import { MessageSquare, Users, Send, Calendar, ChevronDown, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { TenantLayout } from "@/components/layout/TenantLayout";
import { mockCustomers, mockWhatsAppTemplates } from "@open-seller/shared";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

// ============================================================
// SEND MESSAGE (Customer Churner)
// ============================================================
function SendMessageTab() {
  const [inactiveDays, setInactiveDays] = useState("30");
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - parseInt(inactiveDays));

  const audience = mockCustomers.filter((c) => {
    if (!c.lastOrderDate) return true;
    return new Date(c.lastOrderDate) < cutoffDate;
  });

  const approvedTemplates = mockWhatsAppTemplates.filter((t) => t.status === "approved");
  const selectedTmpl = approvedTemplates.find((t) => t.id === selectedTemplate);

  const handleSend = () => {
    toast.success("Message blast queued!", {
      description: `Sending to ${audience.length} customers via WhatsApp.`,
    });
    setConfirmOpen(false);
  };

  return (
    <div className="space-y-5">
      <Card className="bg-card border-border rounded-xl p-4">
        <h2 className="text-sm font-semibold text-foreground mb-3">Target Audience</h2>
        <div>
          <label className="text-xs text-muted-foreground mb-1 block">
            Customers inactive for more than:
          </label>
          <Select value={inactiveDays} onValueChange={(val) => setInactiveDays(val as string)}>
            <SelectTrigger className="bg-background border-border">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-card border-border">
              {["7", "14", "30", "60", "90"].map((d) => (
                <SelectItem key={d} value={d}>{d} days</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <Users size={16} className="text-primary" />
          <span className="text-sm font-bold text-foreground">{audience.length} customers</span>
          <span className="text-xs text-muted-foreground">will receive this message</span>
        </div>
      </Card>

      <Card className="bg-card border-border rounded-xl p-4">
        <h2 className="text-sm font-semibold text-foreground mb-3">Select Template</h2>
        <div className="space-y-2">
          {approvedTemplates.map((t) => (
            <button
              key={t.id}
              onClick={() => setSelectedTemplate(t.id === selectedTemplate ? null : t.id)}
              className={cn(
                "w-full text-left rounded-lg border-2 p-3 text-sm transition-all cursor-pointer",
                selectedTemplate === t.id
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-muted-foreground"
              )}
            >
              <div className="flex items-center justify-between">
                <span className="font-medium text-foreground">{t.name}</span>
                <Badge className="text-[10px] bg-accent/10 text-accent capitalize">{t.status}</Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{t.body}</p>
            </button>
          ))}
        </div>
      </Card>

      {/* WhatsApp Preview */}
      {selectedTmpl && (
        <Card className="bg-card border-border rounded-xl p-4">
          <h2 className="text-sm font-semibold text-foreground mb-3">Message Preview</h2>
          <div className="bg-[#0e1117] rounded-xl p-4">
            <div className="bg-[#202c33] rounded-xl rounded-tl-none px-3 py-2.5 max-w-[80%]">
              {selectedTmpl.header && (
                <p className="text-sm font-bold text-white mb-1">
                  {selectedTmpl.header.content.replace("{{1}}", "Priya")}
                </p>
              )}
              <p className="text-xs text-[#8696a0] leading-relaxed">
                {selectedTmpl.body
                  .replace("{{1}}", "Priya")
                  .replace("{{2}}", "Sharma Bazaar")
                  .replace("{{3}}", "15%")
                  .replace("{{4}}", "Aug 31")}
              </p>
              {selectedTmpl.footer && (
                <p className="text-[10px] text-[#667781] mt-1">{selectedTmpl.footer}</p>
              )}
              <p className="text-[9px] text-[#667781] text-right mt-1">✓✓</p>
            </div>
          </div>
          <p className="text-[10px] text-muted-foreground mt-2">
            🔗 <span className="font-medium">Backend:</span> Actual values replace placeholders during send.
          </p>
        </Card>
      )}

      <Button
        className="w-full h-12 bg-primary font-semibold gap-2"
        disabled={!selectedTemplate || audience.length === 0}
        onClick={() => setConfirmOpen(true)}
      >
        <Send size={16} />
        Send to {audience.length} Customers
      </Button>

      {/* Confirm dialog */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="bg-card border-border">
          <DialogHeader>
            <DialogTitle className="text-foreground">Confirm Send</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            This will send a WhatsApp message to <strong className="text-foreground">{audience.length} customers</strong> who haven't ordered in {inactiveDays} days.
          </p>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>Cancel</Button>
            <Button className="bg-primary" onClick={handleSend}>Confirm & Send</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ============================================================
// DISCOUNT BLAST
// ============================================================
const blastTypes = [
  {
    id: "birthday",
    label: "Birthday Offer",
    emoji: "🎂",
    desc: "Send birthday discounts to customers",
    template: "Happy Birthday {{1}}! Enjoy {{2}}% off on your next order. Code: {{3}}",
  },
  {
    id: "limited",
    label: "Limited Time",
    emoji: "⏰",
    desc: "Flash deals with urgency",
    template: "FLASH SALE at {{1}}! Get {{2}}% off today only. Shop now!",
  },
  {
    id: "ltns",
    label: "Long Time No See",
    emoji: "👋",
    desc: "Win back inactive customers",
    template: "Hey {{1}}, we miss you! Here's {{2}}% off to welcome you back.",
  },
  {
    id: "credits",
    label: "Credits Reminder",
    emoji: "🪙",
    desc: "Remind customers to use their credits",
    template: "Hi {{1}}, you have {{2}} credits worth ₹{{3}} at {{4}}! Don't let them expire.",
  },
];

function DiscountBlastTab() {
  const [selectedBlast, setSelectedBlast] = useState<string | null>(null);
  const selected = blastTypes.find((b) => b.id === selectedBlast);

  return (
    <div className="space-y-4">
      <p className="text-xs text-muted-foreground">
        Choose a blast type to configure and preview your message before sending.
      </p>

      {/* Blast type cards */}
      <div className="grid grid-cols-2 gap-3">
        {blastTypes.map((blast) => (
          <button
            key={blast.id}
            onClick={() => setSelectedBlast(blast.id === selectedBlast ? null : blast.id)}
            className={cn(
              "flex flex-col items-start gap-2 p-4 rounded-xl border-2 text-left transition-all cursor-pointer",
              selectedBlast === blast.id
                ? "border-primary bg-primary/5"
                : "border-border hover:border-muted-foreground bg-card"
            )}
          >
            <span className="text-2xl">{blast.emoji}</span>
            <div>
              <p className="text-sm font-semibold text-foreground">{blast.label}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{blast.desc}</p>
            </div>
          </button>
        ))}
      </div>

      {/* Config panel + preview */}
      {selected && (
        <Card className="bg-card border-border rounded-xl p-4 space-y-4">
          <h2 className="text-sm font-semibold text-foreground">
            {selected.emoji} {selected.label} — Preview
          </h2>
          <div className="bg-[#0e1117] rounded-xl p-4">
            <div className="bg-[#202c33] rounded-xl rounded-tl-none px-3 py-2.5 max-w-[85%]">
              <p className="text-xs text-[#8696a0] leading-relaxed">
                {selected.template
                  .replace("{{1}}", "Priya")
                  .replace("{{2}}", "20")
                  .replace("{{3}}", "BDAY20")
                  .replace("{{4}}", "Sharma Bazaar")}
              </p>
              <p className="text-[9px] text-[#667781] text-right mt-1">✓✓</p>
            </div>
          </div>

          <p className="text-[10px] text-muted-foreground">
            🔗 <span className="font-medium">Backend:</span> WhatsApp template approval + blast logic needed.
          </p>

          <Button className="w-full h-11 bg-primary font-semibold gap-2">
            <Send size={16} />
            Send {selected.label} Blast
          </Button>
        </Card>
      )}
    </div>
  );
}

// ============================================================
// Reach Customers Page
// ============================================================
export default function ReachCustomersPage() {
  const [refreshing, setRefreshing] = useState(false);
  const handleRefresh = () => { setRefreshing(true); setTimeout(() => setRefreshing(false), 1200); };
  return (
    <TenantLayout>
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-foreground">Reach Customers</h1>
          <p className="text-sm text-muted-foreground">Send WhatsApp messages to your customers.</p>
        </div>
        <button onClick={handleRefresh} disabled={refreshing}
          className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground bg-card border border-border rounded-lg px-3 py-2 transition-all hover:border-primary/40 cursor-pointer disabled:opacity-50 shrink-0"
          aria-label="Refresh">
          <RefreshCw size={13} className={refreshing ? "animate-spin" : ""} />
          {refreshing ? "Refreshing…" : "Refresh"}
        </button>
      </div>

      {refreshing ? (
        <div className="space-y-3">
          <div className="h-10 bg-muted/50 animate-pulse rounded-xl" />
          <div className="h-48 bg-muted/40 animate-pulse rounded-xl" />
          <div className="h-32 bg-muted/40 animate-pulse rounded-xl" />
        </div>
      ) : (<>

      <Tabs defaultValue="send" className="w-full">
        <TabsList className="bg-card border border-border w-full mb-5">
          <TabsTrigger value="send" className="flex-1 gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <MessageSquare size={14} />
            Send Message
          </TabsTrigger>
          <TabsTrigger value="blast" className="flex-1 gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <Send size={14} />
            Discount Blast
          </TabsTrigger>
        </TabsList>
        <TabsContent value="send">
          <SendMessageTab />
        </TabsContent>
        <TabsContent value="blast">
          <DiscountBlastTab />
        </TabsContent>
      </Tabs>
      </>)}
    </TenantLayout>
  );
}
