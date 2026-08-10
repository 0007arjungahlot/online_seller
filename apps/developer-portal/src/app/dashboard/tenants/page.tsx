"use client";

import { useState } from "react";
import { Search, Plus, UserCheck, Crown, Lock, Unlock, Users, TrendingUp, AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { DevLayout } from "@/components/layout/DevLayout";
import { mockTenants } from "@open-seller/shared";
import type { Tenant, PlanTier, TenantStatus } from "@open-seller/shared";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

const PLAN_CFG: Record<string, { cls: string; mrrVal: number }> = {
  free: { cls: "bg-muted text-muted-foreground border-border",    mrrVal: 0 },
  pro:  { cls: "bg-primary/10 text-primary border-primary/20",    mrrVal: 999 },
  max:  { cls: "bg-warning/10 text-warning border-warning/20",    mrrVal: 1499 },
};
const STATUS_CFG: Record<string, { cls: string; dot: string }> = {
  active:    { cls: "bg-accent/10 text-accent border-accent/20",           dot: "bg-accent" },
  trial:     { cls: "bg-warning/10 text-warning border-warning/20",         dot: "bg-warning animate-pulse" },
  locked:    { cls: "bg-destructive/10 text-destructive border-destructive/20", dot: "bg-destructive" },
  suspended: { cls: "bg-muted text-muted-foreground border-border",          dot: "bg-muted-foreground" },
};

export default function TenantsPage() {
  const router = useRouter();
  const [tenants, setTenants] = useState<Tenant[]>(mockTenants);
  const [search, setSearch] = useState("");
  const [selectedTenant, setSelectedTenant] = useState<Tenant | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const handleRefresh = () => { setRefreshing(true); setTimeout(() => setRefreshing(false), 1200); };

  const filtered = tenants.filter(t =>
    !search || t.businessName.toLowerCase().includes(search.toLowerCase()) ||
    t.ownerName.toLowerCase().includes(search.toLowerCase()) ||
    t.storeSlug.toLowerCase().includes(search.toLowerCase())
  );

  const totalMRR = tenants.reduce((a, t) => a + (PLAN_CFG[t.plan]?.mrrVal ?? 0), 0);
  const activeCnt = tenants.filter(t => t.status === "active").length;
  const lockedCnt = tenants.filter(t => t.status === "locked").length;

  const handleUpdatePlan = (id: string, plan: PlanTier) => {
    setTenants(prev => prev.map(t => t.id === id ? { ...t, plan } : t));
    setSelectedTenant(prev => prev?.id === id ? { ...prev, plan } : prev);
    toast.success(`Plan updated to ${plan.toUpperCase()}`);
  };
  const handleToggleStatus = (id: string, current: TenantStatus) => {
    const next: TenantStatus = current === "suspended" ? "active" : "suspended";
    setTenants(prev => prev.map(t => t.id === id ? { ...t, status: next } : t));
    setSelectedTenant(prev => prev?.id === id ? { ...prev, status: next } : prev);
    toast.success(next === "suspended" ? "Tenant suspended" : "Tenant reactivated");
  };

  return (
    <DevLayout>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 animate-fade-in-up">
        <div>
          <h1 className="text-[1.25rem] font-bold text-foreground font-display flex items-center gap-2">
            <Users size={20} className="text-primary" />Tenant Management
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">Manage merchants, subscription plans, and account status.</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button onClick={handleRefresh} disabled={refreshing}
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground bg-card border border-border rounded-lg px-3 py-2 transition-all hover:border-primary/40 cursor-pointer disabled:opacity-50"
            aria-label="Refresh tenants">
            <RefreshCw size={13} className={refreshing ? "animate-spin" : ""} />
            {refreshing ? "Refreshing…" : "Refresh"}
          </button>
          <Button className="bg-primary gap-1.5 font-semibold" onClick={() => router.push("/dashboard/tenants/onboard")}>
            <Plus size={16} />Onboard Tenant
          </Button>
        </div>
      </div>

      {/* Summary strip */}
      {refreshing ? (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-3">
            {[...Array(3)].map((_,i) => <div key={i} className="h-16 bg-muted/50 animate-pulse rounded-xl" />)}
          </div>
          {[...Array(5)].map((_,i) => <div key={i} className="h-14 bg-muted/40 animate-pulse rounded-xl" />)}
        </div>
      ) : (<>
      <div className="grid grid-cols-3 gap-3 mb-5 animate-fade-in-up animate-delay-100">
        <div className="bg-card border border-border rounded-xl p-3 text-center">
          <p className="text-xl font-bold text-foreground font-display">{tenants.length}</p>
          <p className="text-[0.625rem] text-muted-foreground mt-0.5">Total Tenants</p>
        </div>
        <div className="bg-primary/8 border border-primary/15 rounded-xl p-3 text-center">
          <p className="text-base font-bold text-primary font-display">₹{totalMRR.toLocaleString("en-IN")}</p>
          <p className="text-[0.625rem] text-primary/70 mt-0.5">Monthly MRR</p>
        </div>
        <div className={cn("rounded-xl p-3 text-center border", lockedCnt > 0 ? "bg-destructive/8 border-destructive/15" : "bg-accent/8 border-accent/15")}>
          <p className={cn("text-xl font-bold font-display", lockedCnt > 0 ? "text-destructive" : "text-accent")}>{lockedCnt > 0 ? lockedCnt : activeCnt}</p>
          <p className={cn("text-[0.625rem] mt-0.5", lockedCnt > 0 ? "text-destructive/70" : "text-accent/70")}>{lockedCnt > 0 ? "Locked" : "Active"}</p>
        </div>
      </div>

      {/* Search */}
      <div className="relative mb-5 animate-fade-in-up animate-delay-150">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder="Search by store name, owner, or slug…" value={search} onChange={e => setSearch(e.target.value)}
          className="pl-9 bg-card border-border" />
      </div>

      {/* Tenant list */}
      <div className="space-y-2">
        {filtered.map((tenant, i) => {
          const plan = PLAN_CFG[tenant.plan] ?? PLAN_CFG.free;
          const status = STATUS_CFG[tenant.status] ?? STATUS_CFG.suspended;
          const mrr = PLAN_CFG[tenant.plan]?.mrrVal ?? 0;
          return (
            <div key={tenant.id} onClick={() => setSelectedTenant(tenant)}
              className={cn("bg-card border border-border rounded-xl p-4 hover:border-primary/40 hover:shadow-sm transition-all duration-150 cursor-pointer animate-fade-in-up", `animate-delay-${Math.min(i * 50 + 150, 500)}`)}>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/15 flex items-center justify-center shrink-0 text-primary font-bold font-display">
                  {tenant.businessName.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-foreground text-sm">{tenant.businessName}</span>
                    <span className="text-xs text-muted-foreground font-mono">/{tenant.storeSlug}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5 truncate">{tenant.ownerName} · {tenant.email}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {mrr > 0 && <span className="text-xs font-bold text-primary font-mono hidden sm:block">₹{mrr}/mo</span>}
                  <Badge className={cn("text-[0.5625rem] border capitalize", plan.cls)}><Crown size={9} className="mr-1" />{tenant.plan}</Badge>
                  <Badge className={cn("text-[0.5625rem] border capitalize", status.cls)}>
                    <span className={cn("w-1.5 h-1.5 rounded-full mr-1", status.dot)} />{tenant.status}
                  </Badge>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Tenant detail sheet */}
      <Sheet open={!!selectedTenant} onOpenChange={() => setSelectedTenant(null)}>
        <SheetContent side="right" className="w-full sm:w-[30rem] bg-card border-border overflow-y-auto">
          {selectedTenant && (
            <div className="space-y-5">
              <SheetHeader>
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 border border-primary/15 flex items-center justify-center text-primary text-lg font-bold font-display">
                    {selectedTenant.businessName.charAt(0)}
                  </div>
                  <div>
                    <SheetTitle className="text-foreground font-display">{selectedTenant.businessName}</SheetTitle>
                    <p className="text-xs text-muted-foreground font-mono">/{selectedTenant.storeSlug}</p>
                  </div>
                </div>
              </SheetHeader>

              {/* Info grid */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                {[
                  { label: "Owner", value: selectedTenant.ownerName },
                  { label: "Email", value: selectedTenant.email },
                  { label: "Phone", value: selectedTenant.phone },
                  { label: "Billing", value: selectedTenant.billingCycle },
                  { label: "Payment", value: selectedTenant.paymentStatus },
                  { label: "Next Bill", value: selectedTenant.nextBillingDate ?? "—" },
                ].map(({ label, value }) => (
                  <div key={label} className="bg-background rounded-lg border border-border p-2.5">
                    <p className="text-muted-foreground mb-0.5">{label}</p>
                    <p className="font-semibold text-foreground capitalize">{value}</p>
                  </div>
                ))}
              </div>

              {/* Plan */}
              <div className="bg-background p-4 rounded-xl border border-border space-y-2">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Subscription Plan</p>
                <Select value={selectedTenant.plan} onValueChange={v => handleUpdatePlan(selectedTenant.id, v as PlanTier)}>
                  <SelectTrigger className="bg-card border-border"><SelectValue /></SelectTrigger>
                  <SelectContent className="bg-card border-border">
                    <SelectItem value="free">Free Trial (Catalog & Orders only)</SelectItem>
                    <SelectItem value="pro">Pro Plan — ₹999/mo (Promos + Discounts)</SelectItem>
                    <SelectItem value="max">Max Plan — ₹1,499/mo (Full WhatsApp Blasts)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Account control */}
              <div className="bg-background p-4 rounded-xl border border-border space-y-3">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Account Controls</p>
                <Button variant={selectedTenant.status === "suspended" ? "default" : "outline"}
                  className={cn("w-full text-xs gap-2", selectedTenant.status !== "suspended" && "border-destructive/30 text-destructive hover:bg-destructive/8")}
                  onClick={() => handleToggleStatus(selectedTenant.id, selectedTenant.status)}>
                  {selectedTenant.status === "suspended"
                    ? <><Unlock size={14} />Reactivate Tenant</>
                    : <><Lock size={14} />Suspend Access</>}
                </Button>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
      </>)}
    </DevLayout>
  );
}
