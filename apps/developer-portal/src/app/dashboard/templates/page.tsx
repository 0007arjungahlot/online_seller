"use client";

import { useState } from "react";
import { Plus, MessageSquareCode, CheckCircle2, Clock, XCircle, FileEdit } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DevLayout } from "@/components/layout/DevLayout";
import { mockWhatsAppTemplates } from "@open-seller/shared";
import type { WhatsAppTemplate, TemplateStatus } from "@open-seller/shared";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const statusIcons: Record<TemplateStatus, { label: string; icon: any; color: string }> = {
  approved: { label: "Approved", icon: CheckCircle2, color: "text-accent bg-accent/10" },
  pending:  { label: "Pending",  icon: Clock,        color: "text-warning bg-warning/10" },
  rejected: { label: "Rejected", icon: XCircle,      color: "text-destructive bg-destructive/10" },
  draft:    { label: "Draft",    icon: FileEdit,     color: "text-muted-foreground bg-muted" },
};

export default function WhatsAppTemplatesPage() {
  const [templates, setTemplates] = useState<WhatsAppTemplate[]>(mockWhatsAppTemplates);
  const [activeTab, setActiveTab] = useState<string>("all");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [name, setName] = useState("");
  const [category, setCategory] = useState<"marketing" | "utility" | "authentication">("marketing");
  const [body, setBody] = useState("");

  const filtered = templates.filter((t) => activeTab === "all" || t.status === activeTab);

  const handleCreate = () => {
    if (!name || !body) { toast.error("Template name and body required"); return; }
    const created: WhatsAppTemplate = {
      id: `tmpl-${Date.now()}`,
      name: name.toLowerCase().replace(/\s+/g, "_"),
      category,
      language: "English",
      status: "pending",
      body,
      createdAt: new Date().toISOString().split("T")[0],
    };
    setTemplates((prev) => [created, ...prev]);
    toast.success(`Template "${created.name}" submitted for approval!`);
    setDrawerOpen(false);
    setName(""); setBody("");
  };

  return (
    <DevLayout>
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-xl font-bold text-foreground">WhatsApp Template Manager</h1>
          <p className="text-sm text-muted-foreground">Manage and approve Meta WhatsApp Cloud API templates.</p>
        </div>

        <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
          <SheetTrigger render={<Button className="bg-primary gap-1.5 font-semibold" />}>
            <Plus size={16} />
            New Template
          </SheetTrigger>
          <SheetContent side="right" className="w-full sm:w-[480px] bg-card border-border overflow-y-auto">
            <SheetHeader className="mb-5">
              <SheetTitle className="text-foreground">Create WhatsApp Template</SheetTitle>
            </SheetHeader>
            <div className="space-y-4">
              <div>
                <Label className="text-xs text-muted-foreground mb-1.5">Template Name (lowercase_snake_case)</Label>
                <Input
                  placeholder="e.g. order_shipped_notification"
                  value={name}
                  onChange={(e) => setName(e.target.value.toLowerCase().replace(/\s+/g, "_"))}
                  className="bg-background border-border font-mono text-xs"
                />
              </div>

              <div>
                <Label className="text-xs text-muted-foreground mb-1.5">Category</Label>
                <Select value={category} onValueChange={(v) => setCategory(v as any)}>
                  <SelectTrigger className="bg-background border-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-card border-border">
                    <SelectItem value="marketing">Marketing</SelectItem>
                    <SelectItem value="utility">Utility</SelectItem>
                    <SelectItem value="authentication">Authentication</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs text-muted-foreground mb-1.5">Message Body (use {"{{1}}"}, {"{{2}}"} variables)</Label>
                <Textarea
                  placeholder="Hi {{1}}, your order #{{2}} has been confirmed!"
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  className="bg-background border-border h-28 resize-none text-xs font-mono"
                />
              </div>

              {/* WhatsApp Live Preview */}
              <div>
                <Label className="text-xs text-muted-foreground mb-1.5">Live WhatsApp Preview</Label>
                <div className="bg-[#0e1117] rounded-xl p-3">
                  <div className="bg-[#202c33] rounded-xl rounded-tl-none p-3 max-w-[85%]">
                    <p className="text-xs text-[#8696a0] leading-relaxed font-sans">
                      {body ? body.replace("{{1}}", "Alex").replace("{{2}}", "1001") : "Your message preview will appear here..."}
                    </p>
                    <p className="text-[9px] text-[#667781] text-right mt-1">✓✓</p>
                  </div>
                </div>
              </div>

              <Button className="w-full h-11 bg-primary font-semibold mt-2" onClick={handleCreate}>
                Submit for Approval
              </Button>
            </div>
          </SheetContent>
        </Sheet>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 overflow-x-auto bg-card border border-border p-1 rounded-xl mb-5">
        {["all", "approved", "pending", "rejected"].map((t) => (
          <button
            key={t}
            onClick={() => setActiveTab(t)}
            className={cn(
              "px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors cursor-pointer",
              activeTab === t ? "bg-primary text-primary-foreground font-semibold" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Template list */}
      <div className="space-y-3">
        {filtered.map((tmpl) => {
          const status = statusIcons[tmpl.status];
          const Icon = status.icon;
          return (
            <div key={tmpl.id} className="bg-card border border-border rounded-xl p-4 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-foreground text-sm">{tmpl.name}</span>
                  <Badge variant="outline" className="text-[10px] uppercase font-mono">{tmpl.category}</Badge>
                </div>
                <Badge className={cn("text-xs gap-1.5 py-0.5 px-2", status.color)}>
                  <Icon size={12} />
                  {status.label}
                </Badge>
              </div>

              <p className="text-xs text-muted-foreground font-mono bg-background p-2.5 rounded-lg border border-border/50">
                {tmpl.body}
              </p>

              {tmpl.rejectionReason && (
                <p className="text-xs text-destructive bg-destructive/10 p-2 rounded-md font-medium">
                  Rejection Reason: {tmpl.rejectionReason}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </DevLayout>
  );
}
