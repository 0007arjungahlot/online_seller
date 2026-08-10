"use client";

import { useState } from "react";
import { Plus, Percent, Zap, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { TenantLayout } from "@/components/layout/TenantLayout";
import { mockDiscounts } from "@open-seller/shared";
import type { Discount } from "@open-seller/shared";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const APPLIES_LABEL: Record<string, string> = {
  all: "All Products",
  category: "Selected Category",
  product: "Specific Products",
};

export default function DiscountsPage() {
  const [discounts, setDiscounts] = useState<Discount[]>(mockDiscounts);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [name, setName] = useState("");
  const [val, setVal] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const handleRefresh = () => { setRefreshing(true); setTimeout(() => setRefreshing(false), 1200); };

  const handleCreate = () => {
    if (!name || !val) { toast.error("Name and discount value required"); return; }
    const created: Discount = {
      id: `disc-${Date.now()}`, tenantId: "tenant-1", name,
      type: "product_percentage", value: parseFloat(val),
      appliesTo: "all", isActive: true, createdAt: new Date().toISOString(),
    };
    setDiscounts(prev => [created, ...prev]);
    toast.success(`Discount "${created.name}" created!`);
    setDrawerOpen(false); setName(""); setVal("");
  };

  const activeCnt = discounts.filter(d => d.isActive).length;
  const maxDisc = discounts.reduce((a, d) => Math.max(a, d.value), 0);

  return (
    <TenantLayout>
      {/* Header */}
      <div className="flex items-start justify-between mb-5 animate-fade-in-up">
        <div>
          <h1 className="text-[1.25rem] font-bold text-foreground font-display flex items-center gap-2"><Percent size={20} className="text-primary" />Discounts & Sales</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Auto-apply percentage discounts store-wide or by category.</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button onClick={handleRefresh} disabled={refreshing}
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground bg-card border border-border rounded-lg px-3 py-2 transition-all hover:border-primary/40 cursor-pointer disabled:opacity-50"
            aria-label="Refresh discounts">
            <RefreshCw size={13} className={refreshing ? "animate-spin" : ""} />
            {refreshing ? "Refreshing…" : "Refresh"}
          </button>
          <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
            <SheetTrigger render={<Button className="bg-primary gap-1.5" />}><Plus size={16} />Create Discount</SheetTrigger>
          <SheetContent side="right" className="w-full sm:w-[26rem] bg-card border-border">
            <SheetHeader className="mb-5"><SheetTitle className="text-foreground font-display">Create Discount Rule</SheetTitle></SheetHeader>
            <div className="space-y-4">
              <div>
                <Label className="text-xs text-muted-foreground mb-1.5 block">Discount Name</Label>
                <Input placeholder="e.g. Festival Special 15%" value={name} onChange={e => setName(e.target.value)} className="bg-background border-border" />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground mb-1.5 block">Discount Percentage (%)</Label>
                <Input type="number" min="1" max="90" placeholder="e.g. 15" value={val} onChange={e => setVal(e.target.value)} className="bg-background border-border" />
              </div>
              {name && val && (
                <div className="bg-accent/8 border border-accent/15 rounded-xl p-3 text-xs">
                  <p className="text-muted-foreground mb-1">Preview</p>
                  <p className="font-bold text-foreground">{name} — {val}% OFF all products</p>
                </div>
              )}
              <Button className="w-full h-11 bg-primary font-semibold mt-2" onClick={handleCreate}>Save Discount</Button>
            </div>
          </SheetContent>
          </Sheet>
        </div>
      </div>

      {refreshing ? (
        <div className="space-y-2">
          <div className="grid grid-cols-3 gap-3 mb-4">
            {[...Array(3)].map((_, i) => <div key={i} className="h-16 bg-muted/50 animate-pulse rounded-xl" />)}
          </div>
          {[...Array(4)].map((_, i) => <div key={i} className="h-14 bg-muted/40 animate-pulse rounded-xl" />)}
        </div>
      ) : (<>
      {/* Summary */}
      <div className="grid grid-cols-3 gap-3 mb-5 animate-fade-in-up animate-delay-100">
        <div className="bg-card border border-border rounded-xl p-3 text-center">
          <p className="text-xl font-bold text-foreground font-display">{discounts.length}</p>
          <p className="text-[0.625rem] text-muted-foreground mt-0.5">Total Rules</p>
        </div>
        <div className="bg-accent/8 border border-accent/15 rounded-xl p-3 text-center">
          <p className="text-xl font-bold text-accent font-display">{activeCnt}</p>
          <p className="text-[0.625rem] text-accent/70 mt-0.5">Active</p>
        </div>
        <div className="bg-primary/8 border border-primary/15 rounded-xl p-3 text-center">
          <p className="text-xl font-bold text-primary font-display">{maxDisc}%</p>
          <p className="text-[0.625rem] text-primary/70 mt-0.5">Highest</p>
        </div>
      </div>

      {/* List */}
      <div className="space-y-2">
        {discounts.map((d, i) => (
          <div key={d.id}
            className={cn("bg-card border border-border rounded-xl p-4 flex items-center gap-4 hover:border-primary/30 transition-all animate-fade-in-up", `animate-delay-${Math.min(i * 50 + 150, 500)}`, !d.isActive && "opacity-60")}>
            {/* Icon */}
            <div className={cn("w-10 h-10 rounded-xl border flex items-center justify-center shrink-0", d.isActive ? "bg-accent/10 border-accent/20 text-accent" : "bg-muted border-border text-muted-foreground")}>
              <Percent size={16} />
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <span className="font-semibold text-foreground text-sm">{d.name}</span>
                <Badge className="text-[0.5625rem] bg-accent/10 text-accent border border-accent/20 font-bold">
                  <Zap size={9} className="mr-0.5" />{d.value}% OFF
                </Badge>
                {!d.isActive && <Badge className="text-[0.5625rem] bg-muted text-muted-foreground border-border border">Inactive</Badge>}
              </div>
              <p className="text-xs text-muted-foreground capitalize">
                Applies to: {APPLIES_LABEL[d.appliesTo] ?? d.appliesTo}{d.startDate ? ` · From ${d.startDate}` : ""}
              </p>
            </div>

            {/* Toggle */}
            <Switch checked={d.isActive} aria-label="Toggle active"
              onCheckedChange={val => {
                setDiscounts(prev => prev.map(item => item.id === d.id ? { ...item, isActive: val } : item));
                toast.success(val ? `"${d.name}" activated` : `"${d.name}" deactivated`);
              }} />
          </div>
        ))}
      </div>
      </>)}
    </TenantLayout>
  );
}
