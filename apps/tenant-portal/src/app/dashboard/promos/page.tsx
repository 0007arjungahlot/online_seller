"use client";

import { useState } from "react";
import { Plus, Tag, RefreshCw, Copy, CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TenantLayout } from "@/components/layout/TenantLayout";
import { mockPromoCodes } from "@open-seller/shared";
import type { PromoCode } from "@open-seller/shared";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export default function PromoCodesPage() {
  const [promos, setPromos] = useState<PromoCode[]>(mockPromoCodes);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [code, setCode] = useState("");
  const [type, setType] = useState<"fixed"|"percentage">("fixed");
  const [val, setVal] = useState("");
  const [minOrder, setMinOrder] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const handleRefresh = () => { setRefreshing(true); setTimeout(() => setRefreshing(false), 1200); };

  const generateCode = () => {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let res = "PROMO";
    for (let i = 0; i < 4; i++) res += chars.charAt(Math.floor(Math.random() * chars.length));
    setCode(res);
  };

  const handleCreate = () => {
    if (!code || !val) { toast.error("Code and value required"); return; }
    const created: PromoCode = {
      id: `promo-${Date.now()}`, tenantId: "tenant-1", code: code.toUpperCase(),
      discountType: type, discountValue: parseFloat(val),
      minOrderValue: minOrder ? parseFloat(minOrder) : undefined,
      usedCount: 0, isActive: true, createdAt: new Date().toISOString(),
    };
    setPromos(prev => [created, ...prev]);
    toast.success(`Code ${created.code} created!`);
    setDrawerOpen(false); setCode(""); setVal(""); setMinOrder("");
  };

  const copyCode = (c: string) => {
    navigator.clipboard.writeText(c);
    setCopied(c);
    toast.success(`${c} copied!`);
    setTimeout(() => setCopied(null), 2000);
  };

  const activeCnt = promos.filter(p => p.isActive).length;
  const totalUses  = promos.reduce((a, p) => a + p.usedCount, 0);

  return (
    <TenantLayout>
      {/* Header */}
      <div className="flex items-start justify-between mb-5 animate-fade-in-up">
        <div>
          <h1 className="text-[1.25rem] font-bold text-foreground font-display flex items-center gap-2"><Tag size={20} className="text-primary" />Promo Codes</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Create discount coupon codes for checkout.</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button onClick={handleRefresh} disabled={refreshing}
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground bg-card border border-border rounded-lg px-3 py-2 transition-all hover:border-primary/40 cursor-pointer disabled:opacity-50"
            aria-label="Refresh promos">
            <RefreshCw size={13} className={refreshing ? "animate-spin" : ""} />
            {refreshing ? "Refreshing…" : "Refresh"}
          </button>
          <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
            <SheetTrigger render={<Button className="bg-primary gap-1.5" />}><Plus size={16} />Create Code</SheetTrigger>
          <SheetContent side="right" className="w-full sm:w-[26rem] bg-card border-border">
            <SheetHeader className="mb-5"><SheetTitle className="text-foreground font-display">Create Promo Code</SheetTitle></SheetHeader>
            <div className="space-y-4">
              <div>
                <Label className="text-xs text-muted-foreground mb-1.5 block">Promo Code</Label>
                <div className="flex gap-2">
                  <Input placeholder="e.g. SUMMER20" value={code} onChange={e => setCode(e.target.value.toUpperCase())}
                    className="bg-background border-border font-mono uppercase tracking-widest" />
                  <Button variant="outline" onClick={generateCode} className="shrink-0 gap-1 border-border"><RefreshCw size={13} />Auto</Button>
                </div>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground mb-1.5 block">Discount Type</Label>
                <Select value={type} onValueChange={v => setType(v as any)}>
                  <SelectTrigger className="bg-background border-border"><SelectValue /></SelectTrigger>
                  <SelectContent className="bg-card border-border">
                    <SelectItem value="fixed">Fixed Amount (₹ off)</SelectItem>
                    <SelectItem value="percentage">Percentage (% off)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground mb-1.5 block">Discount Value ({type === "fixed" ? "₹" : "%"})</Label>
                <Input type="number" placeholder={type === "fixed" ? "e.g. 200" : "e.g. 15"} value={val} onChange={e => setVal(e.target.value)} className="bg-background border-border" />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground mb-1.5 block">Min Order Value (₹) — optional</Label>
                <Input type="number" placeholder="e.g. 1000" value={minOrder} onChange={e => setMinOrder(e.target.value)} className="bg-background border-border" />
              </div>
              {code && val && (
                <div className="bg-primary/8 border border-primary/15 rounded-xl p-3 text-xs">
                  <p className="text-muted-foreground mb-1">Preview</p>
                  <p className="font-bold text-foreground font-mono">{code} — {type === "fixed" ? `₹${val} OFF` : `${val}% OFF`}{minOrder ? ` on orders above ₹${minOrder}` : ""}</p>
                </div>
              )}
              <Button className="w-full h-11 bg-primary font-semibold mt-2" onClick={handleCreate}>Save Promo Code</Button>
            </div>
          </SheetContent>
          </Sheet>
        </div>
      </div>

      {/* Summary */}
      {refreshing ? (
        <div className="space-y-2">
          <div className="grid grid-cols-3 gap-3 mb-4">
            {[...Array(3)].map((_, i) => <div key={i} className="h-16 bg-muted/50 animate-pulse rounded-xl" />)}
          </div>
          {[...Array(4)].map((_, i) => <div key={i} className="h-14 bg-muted/40 animate-pulse rounded-xl" />)}
        </div>
      ) : (<>
      <div className="grid grid-cols-3 gap-3 mb-5 animate-fade-in-up animate-delay-100">
        <div className="bg-card border border-border rounded-xl p-3 text-center">
          <p className="text-xl font-bold text-foreground font-display">{promos.length}</p>
          <p className="text-[0.625rem] text-muted-foreground mt-0.5">Total Codes</p>
        </div>
        <div className="bg-accent/8 border border-accent/15 rounded-xl p-3 text-center">
          <p className="text-xl font-bold text-accent font-display">{activeCnt}</p>
          <p className="text-[0.625rem] text-accent/70 mt-0.5">Active</p>
        </div>
        <div className="bg-primary/8 border border-primary/15 rounded-xl p-3 text-center">
          <p className="text-xl font-bold text-primary font-display">{totalUses}</p>
          <p className="text-[0.625rem] text-primary/70 mt-0.5">Total Uses</p>
        </div>
      </div>

      {/* Promo list */}
      <div className="space-y-2">
        {promos.map((p, i) => (
          <div key={p.id} className={cn("bg-card border border-border rounded-xl p-4 flex items-center gap-4 hover:border-primary/30 transition-all animate-fade-in-up", `animate-delay-${Math.min(i * 50 + 150, 500)}`, !p.isActive && "opacity-60")}>
            {/* Icon */}
            <div className={cn("w-10 h-10 rounded-xl border flex items-center justify-center shrink-0", p.isActive ? "bg-primary/10 border-primary/20 text-primary" : "bg-muted border-border text-muted-foreground")}>
              <Tag size={16} />
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <span className="font-mono font-bold text-foreground tracking-widest text-sm">{p.code}</span>
                <Badge className={cn("text-[0.5625rem] border font-bold", p.discountType === "fixed" ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" : "bg-violet-500/10 text-violet-400 border-violet-500/20")}>
                  {p.discountType === "fixed" ? `₹${p.discountValue} OFF` : `${p.discountValue}% OFF`}
                </Badge>
                {!p.isActive && <Badge className="text-[0.5625rem] bg-muted text-muted-foreground border-border border">Inactive</Badge>}
              </div>
              <p className="text-xs text-muted-foreground">
                Used {p.usedCount}×{p.usageLimitTotal ? ` / ${p.usageLimitTotal}` : ""}{p.minOrderValue ? ` · Min ₹${p.minOrderValue}` : ""}{p.expiresAt ? ` · Expires ${p.expiresAt}` : ""}
              </p>
            </div>

            {/* Copy + Toggle */}
            <div className="flex items-center gap-2 shrink-0">
              <button onClick={() => copyCode(p.code)}
                className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded-md transition-colors cursor-pointer"
                title="Copy code" aria-label="Copy code">
                {copied === p.code ? <CheckCheck size={14} className="text-accent" /> : <Copy size={14} />}
              </button>
              <Switch checked={p.isActive} aria-label="Toggle active"
                onCheckedChange={val => {
                  setPromos(prev => prev.map(item => item.id === p.id ? { ...item, isActive: val } : item));
                  toast.success(val ? `${p.code} activated` : `${p.code} deactivated`);
                }} />
            </div>
          </div>
        ))}
      </div>
      </>)}
    </TenantLayout>
  );
}
