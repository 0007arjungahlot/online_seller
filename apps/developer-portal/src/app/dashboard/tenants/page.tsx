"use client";

import { useState } from "react";
import { Search, Plus, UserCheck, ShieldAlert, Crown, Lock, Unlock } from "lucide-react";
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

export default function TenantsPage() {
  const router = useRouter();
  const [tenants, setTenants] = useState<Tenant[]>(mockTenants);
  const [search, setSearch] = useState("");
  const [selectedTenant, setSelectedTenant] = useState<Tenant | null>(null);

  const filtered = tenants.filter(
    (t) =>
      t.businessName.toLowerCase().includes(search.toLowerCase()) ||
      t.ownerName.toLowerCase().includes(search.toLowerCase()) ||
      t.storeSlug.toLowerCase().includes(search.toLowerCase())
  );

  const handleUpdatePlan = (tenantId: string, newPlan: PlanTier) => {
    setTenants((prev) => prev.map((t) => (t.id === tenantId ? { ...t, plan: newPlan } : t)));
    if (selectedTenant && selectedTenant.id === tenantId) {
      setSelectedTenant((prev) => (prev ? { ...prev, plan: newPlan } : null));
    }
    toast.success(`Plan updated to ${newPlan.toUpperCase()}`);
  };

  const handleToggleStatus = (tenantId: string, currentStatus: TenantStatus) => {
    const nextStatus: TenantStatus = currentStatus === "suspended" ? "active" : "suspended";
    setTenants((prev) => prev.map((t) => (t.id === tenantId ? { ...t, status: nextStatus } : t)));
    if (selectedTenant && selectedTenant.id === tenantId) {
      setSelectedTenant((prev) => (prev ? { ...prev, status: nextStatus } : null));
    }
    toast.success(`Tenant ${nextStatus === "suspended" ? "suspended" : "reactivated"}`);
  };

  return (
    <DevLayout>
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-xl font-bold text-foreground">Tenant Management</h1>
          <p className="text-sm text-muted-foreground">Manage merchants, subscription plans, and account status.</p>
        </div>

        <Button className="bg-primary gap-1.5 font-semibold" onClick={() => router.push("/dashboard/tenants/onboard")}>
          <Plus size={16} />
          Onboard Tenant
        </Button>
      </div>

      <div className="relative mb-5">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search by store name, owner, or slug…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9 bg-card border-border"
        />
      </div>

      {/* Tenant Table Cards */}
      <div className="space-y-3">
        {filtered.map((tenant) => (
          <div
            key={tenant.id}
            onClick={() => setSelectedTenant(tenant)}
            className="bg-card border border-border rounded-xl p-4 flex items-center justify-between hover:border-primary transition-colors cursor-pointer"
          >
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-foreground text-sm">{tenant.businessName}</span>
                <span className="text-xs text-muted-foreground font-mono">({tenant.storeSlug})</span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Owner: {tenant.ownerName} • {tenant.email}
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <Badge className="text-[10px] uppercase bg-primary/10 text-primary">
                <Crown size={10} className="mr-1" />
                {tenant.plan}
              </Badge>
              <Badge
                className={`text-[10px] capitalize ${
                  tenant.status === "active"
                    ? "bg-accent/10 text-accent"
                    : tenant.status === "locked"
                    ? "bg-destructive/10 text-destructive"
                    : "bg-warning/10 text-warning"
                }`}
              >
                {tenant.status}
              </Badge>
            </div>
          </div>
        ))}
      </div>

      {/* Slide-over Detail & Plan Manager */}
      <Sheet open={!!selectedTenant} onOpenChange={() => setSelectedTenant(null)}>
        <SheetContent side="right" className="w-full sm:w-[480px] bg-card border-border overflow-y-auto">
          {selectedTenant && (
            <div className="space-y-5">
              <SheetHeader>
                <SheetTitle className="text-foreground">{selectedTenant.businessName}</SheetTitle>
                <p className="text-xs text-muted-foreground font-mono">ID: {selectedTenant.id} • Slug: /{selectedTenant.storeSlug}</p>
              </SheetHeader>

              {/* Plan Assignment */}
              <div className="bg-background p-4 rounded-xl border border-border space-y-2">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
                  Subscription Plan
                </label>
                <Select
                  value={selectedTenant.plan}
                  onValueChange={(v) => handleUpdatePlan(selectedTenant.id, v as PlanTier)}
                >
                  <SelectTrigger className="bg-card border-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-card border-border">
                    <SelectItem value="free">Free Trial (Catalog & Orders only)</SelectItem>
                    <SelectItem value="pro">Pro Plan (Promos + Discounts)</SelectItem>
                    <SelectItem value="max">Max Plan (Full WhatsApp Blasts)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Account Controls */}
              <div className="bg-background p-4 rounded-xl border border-border space-y-3">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
                  Account Controls
                </label>
                <div className="flex gap-2">
                  <Button
                    variant={selectedTenant.status === "suspended" ? "default" : "outline"}
                    className="flex-1 text-xs"
                    onClick={() => handleToggleStatus(selectedTenant.id, selectedTenant.status)}
                  >
                    {selectedTenant.status === "suspended" ? "Reactivate Tenant" : "Suspend Access"}
                  </Button>
                </div>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </DevLayout>
  );
}
