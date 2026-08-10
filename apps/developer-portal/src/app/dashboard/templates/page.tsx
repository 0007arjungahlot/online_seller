"use client";

import { useState } from "react";
import { Plus, MessageSquareCode, CheckCircle2, Clock, XCircle, FileEdit, Search, RefreshCw } from "lucide-react";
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

const STATUS_CFG: Record<TemplateStatus, { label: string; icon: React.ElementType; cls: string }> = {
  approved: { label: "Approved", icon: CheckCircle2, cls: "bg-accent/10 text-accent border-accent/20" },
  pending:  { label: "Pending",  icon: Clock,        cls: "bg-warning/10 text-warning border-warning/20" },
  rejected: { label: "Rejected", icon: XCircle,      cls: "bg-destructive/10 text-destructive border-destructive/20" },
  draft:    { label: "Draft",    icon: FileEdit,     cls: "bg-muted text-muted-foreground border-border" },
};

const CAT_COLORS: Record<string, string> = {
  marketing:      "bg-violet-500/10 text-violet-400 border-violet-500/20",
  utility:        "bg-blue-500/10 text-blue-400 border-blue-500/20",
  authentication: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
};

export default function WhatsAppTemplatesPage() {
  const [templates, setTemplates] = useState<WhatsAppTemplate[]>(mockWhatsAppTemplates);
  const [activeTab, setActiveTab] = useState("all");
  const [search, setSearch] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [name, setName] = useState("");
  const [category, setCategory] = useState<"marketing"|"utility"|"authentication">("marketing");
  const [body, setBody] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const handleRefresh = () => { setRefreshing(true); setTimeout(() => setRefreshing(false), 1200); };

  const TABS = [
    { id: "all",      label: "All",      count: templates.length },
    { id: "approved", label: "Approved", count: templates.filter(t => t.status === "approved").length },
    { id: "pending",  label: "Pending",  count: templates.filter(t => t.status === "pending").length },
    { id: "rejected", label: "Rejected", count: templates.filter(t => t.status === "rejected").length },
  ];

  const filtered = templates.filter(t => {
    const matchTab = activeTab === "all" || t.status === activeTab;
    const matchSearch = !search || t.name.includes(search.toLowerCase()) || t.body.toLowerCase().includes(search.toLowerCase());
    return matchTab && matchSearch;
  });

  const handleCreate = () => {
    if (!name || !body) { toast.error("Template name and body required"); return; }
    const created: WhatsAppTemplate = {
      id: `tmpl-${Date.now()}`, name: name.toLowerCase().replace(/\s+/g, "_"),
      category, language: "English", status: "pending", body,
      createdAt: new Date().toISOString().split("T")[0],
    };
    setTemplates(prev => [created, ...prev]);
    toast.success(`Template "${created.name}" submitted for approval!`);
    setDrawerOpen(false); setName(""); setBody("");
  };

  return (
    <DevLayout>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 animate-fade-in-up">
        <div>
          <h1 className="text-[1.25rem] font-bold text-foreground font-display flex items-center gap-2">
            <MessageSquareCode size={20} className="text-primary" />
            WhatsApp Template Manager
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">Manage and approve Meta WhatsApp Cloud API templates.</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button onClick={handleRefresh} disabled={refreshing}
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground bg-card border border-border rounded-lg px-3 py-2 transition-all hover:border-primary/40 cursor-pointer disabled:opacity-50"
            aria-label="Refresh templates">
            <RefreshCw size={13} className={refreshing ? "animate-spin" : ""} />
            {refreshing ? "Refreshing…" : "Refresh"}
          </button>
          <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
            <SheetTrigger render={<Button className="bg-primary gap-1.5 font-semibold" />}>
              <Plus size={16} /> New Template
            </SheetTrigger>
          <SheetContent side="right" className="w-full sm:w-[30rem] bg-card border-border overflow-y-auto">
            <SheetHeader className="mb-5">
              <SheetTitle className="text-foreground font-display">Create WhatsApp Template</SheetTitle>
            </SheetHeader>
            <div className="space-y-4">
              <div>
                <Label className="text-xs text-muted-foreground mb-1.5 block">Template Name <span className="font-mono">(lowercase_snake_case)</span></Label>
                <Input placeholder="e.g. order_shipped_notification" value={name}
                  onChange={e => setName(e.target.value.toLowerCase().replace(/\s+/g, "_"))}
                  className="bg-background border-border font-mono text-xs" />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground mb-1.5 block">Category</Label>
                <Select value={category} onValueChange={v => setCategory(v as any)}>
                  <SelectTrigger className="bg-background border-border"><SelectValue /></SelectTrigger>
                  <SelectContent className="bg-card border-border">
                    <SelectItem value="marketing">📣 Marketing</SelectItem>
                    <SelectItem value="utility">🔧 Utility</SelectItem>
                    <SelectItem value="authentication">🔐 Authentication</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground mb-1.5 block">Message Body <span className="font-mono">(use {"{{1}}"}, {"{{2}}"} for variables)</span></Label>
                <Textarea placeholder={`Hi {{1}}, your order #{{2}} has been confirmed!\nTotal: ₹{{3}}. We'll notify you when it ships.`}
                  value={body} onChange={e => setBody(e.target.value)}
                  className="bg-background border-border h-28 resize-none text-xs font-mono" />
              </div>
              {/* Live WhatsApp Preview */}
              <div>
                <Label className="text-xs text-muted-foreground mb-1.5 block">Live WhatsApp Preview</Label>
                <div className="rounded-xl p-3" style={{ background: "#0b1418" }}>
                  <div className="rounded-xl rounded-tl-none p-3 max-w-[85%]" style={{ background: "#202c33" }}>
                    <p className="text-xs leading-relaxed" style={{ color: "#8696a0" }}>
                      {body ? body.replace("{{1}}", "Alex").replace("{{2}}", "1001").replace("{{3}}", "2,499") : "Your message preview will appear here..."}
                    </p>
                    <p className="text-right mt-1" style={{ fontSize: "0.5625rem", color: "#667781" }}>✓✓ 10:30 AM</p>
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
      </div>

      {/* Stats pills */}
      {refreshing ? (
        <div className="space-y-3">
          <div className="grid grid-cols-4 gap-2">
            {[...Array(4)].map((_,i) => <div key={i} className="h-14 bg-muted/50 animate-pulse rounded-xl" />)}
          </div>
          {[...Array(5)].map((_,i) => <div key={i} className="h-20 bg-muted/40 animate-pulse rounded-xl" />)}
        </div>
      ) : (<>
      <div className="grid grid-cols-4 gap-2 mb-5 animate-fade-in-up animate-delay-100">
        {TABS.slice(1).map(t => {
          const cfg = STATUS_CFG[t.id as TemplateStatus];
          return (
            <div key={t.id} className={cn("rounded-xl border p-3 text-center", cfg.cls)}>
              <p className="text-lg font-bold font-display">{t.count}</p>
              <p className="text-[0.625rem] font-medium mt-0.5">{t.label}</p>
            </div>
          );
        })}
        <div className="rounded-xl border border-border bg-card p-3 text-center">
          <p className="text-lg font-bold font-display text-foreground">{templates.length}</p>
          <p className="text-[0.625rem] font-medium text-muted-foreground mt-0.5">Total</p>
        </div>
      </div>

      {/* Tabs + Search */}
      <div className="flex flex-col sm:flex-row gap-3 mb-5 animate-fade-in-up animate-delay-150">
        <div className="flex gap-1 overflow-x-auto bg-card border border-border p-1 rounded-xl shrink-0">
          {TABS.map(t => (
            <button key={t.id} onClick={() => setActiveTab(t.id)}
              className={cn("px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5",
                activeTab === t.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
              {t.label}
              <span className={cn("text-[0.5625rem] rounded-full px-1.5 py-0.5 font-bold",
                activeTab === t.id ? "bg-primary-foreground/20" : "bg-muted")}>{t.count}</span>
            </button>
          ))}
        </div>
        <div className="relative flex-1">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search templates…" value={search} onChange={e => setSearch(e.target.value)}
            className="pl-9 bg-card border-border h-9" />
        </div>
      </div>

      {/* Template list */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center py-20 text-muted-foreground animate-fade-in-up">
            <MessageSquareCode size={36} className="mb-3 opacity-30" />
            <p className="font-semibold text-foreground">No templates found</p>
            <p className="text-xs mt-1">Try adjusting your search or filter</p>
          </div>
        ) : filtered.map((tmpl, i) => {
          const st = STATUS_CFG[tmpl.status];
          const Icon = st.icon;
          return (
            <div key={tmpl.id} className={cn("bg-card border border-border rounded-xl p-4 space-y-3 hover:border-primary/40 transition-all duration-150 animate-fade-in-up", `animate-delay-${Math.min(i * 50 + 150, 500)}`)}>
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono font-bold text-foreground text-sm">{tmpl.name}</span>
                  <span className={cn("text-[0.5625rem] font-semibold px-2 py-0.5 rounded-full border uppercase", CAT_COLORS[tmpl.category] ?? "bg-muted text-muted-foreground border-border")}>{tmpl.category}</span>
                  <span className="text-[0.5625rem] text-muted-foreground">English</span>
                </div>
                <Badge className={cn("text-xs gap-1.5 py-0.5 px-2.5 border", st.cls)}>
                  <Icon size={11} /> {st.label}
                </Badge>
              </div>

              <p className="text-xs text-muted-foreground font-mono bg-muted/40 p-3 rounded-lg border border-border/50 leading-relaxed">
                {tmpl.body}
              </p>

              {tmpl.header && (
                <p className="text-xs text-muted-foreground"><span className="font-medium text-foreground">Header:</span> {tmpl.header.content}</p>
              )}
              {tmpl.footer && (
                <p className="text-xs text-muted-foreground"><span className="font-medium text-foreground">Footer:</span> {tmpl.footer}</p>
              )}
              {tmpl.rejectionReason && (
                <div className="flex items-start gap-2 text-xs text-destructive bg-destructive/8 p-2.5 rounded-lg border border-destructive/15">
                  <XCircle size={13} className="shrink-0 mt-0.5" />
                  <span><span className="font-semibold">Rejection:</span> {tmpl.rejectionReason}</span>
                </div>
              )}
              <p className="text-[0.5625rem] text-muted-foreground/60 text-right">Created {tmpl.createdAt}</p>
            </div>
          );
        })}
      </div>
      </>)}
    </DevLayout>
  );
}
