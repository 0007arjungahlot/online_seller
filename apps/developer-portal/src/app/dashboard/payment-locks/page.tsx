"use client";

import { useState } from "react";
import { Lock, Unlock, AlertTriangle, ShieldAlert, CheckCircle2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { DevLayout } from "@/components/layout/DevLayout";
import { mockTenants } from "@open-seller/shared";
import type { Tenant } from "@open-seller/shared";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export default function PaymentLocksPage() {
  const [tenants, setTenants] = useState<Tenant[]>(mockTenants);
  const [unlockTarget, setUnlockTarget] = useState<Tenant | null>(null);
  const [reason, setReason] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const handleRefresh = () => { setRefreshing(true); setTimeout(() => setRefreshing(false), 1200); };

  const lockedList = tenants.filter(t => t.status === "locked" || t.paymentStatus === "failed");
  const healthyCount = tenants.length - lockedList.length;

  const handleUnlock = () => {
    if (!reason.trim()) { toast.error("Override reason required"); return; }
    if (!unlockTarget) return;
    setTenants(prev => prev.map(t => t.id === unlockTarget.id ? { ...t, status: "active", paymentStatus: "paid" } : t));
    toast.success(`Unlocked ${unlockTarget.businessName}`, { description: `Reason: ${reason}` });
    setUnlockTarget(null); setReason("");
  };

  return (
    <DevLayout>
      {/* Header */}
      <div className="mb-6 animate-fade-in-up flex items-start justify-between gap-4">
        <div>
          <h1 className="text-[1.25rem] font-bold text-foreground font-display flex items-center gap-2">
            <ShieldAlert size={20} className="text-destructive" />Payment Fail Lock List
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">Tenants locked due to failed subscription payments. Override requires an audit reason.</p>
        </div>
        <button onClick={handleRefresh} disabled={refreshing}
          className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground bg-card border border-border rounded-lg px-3 py-2 transition-all hover:border-primary/40 cursor-pointer disabled:opacity-50 shrink-0"
          aria-label="Refresh locks">
          <RefreshCw size={13} className={refreshing ? "animate-spin" : ""} />
          {refreshing ? "Refreshing…" : "Refresh"}
        </button>
      </div>

      {/* Summary */}
      {refreshing ? (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-3">
            {[...Array(3)].map((_,i) => <div key={i} className="h-16 bg-muted/50 animate-pulse rounded-xl" />)}
          </div>
          {[...Array(3)].map((_,i) => <div key={i} className="h-16 bg-muted/40 animate-pulse rounded-xl" />)}
        </div>
      ) : (<>
      <div className="grid grid-cols-3 gap-3 mb-6 animate-fade-in-up animate-delay-100">
        <div className="bg-destructive/8 border border-destructive/15 rounded-xl p-3 text-center">
          <p className="text-xl font-bold text-destructive font-display">{lockedList.length}</p>
          <p className="text-[0.625rem] text-destructive/70 mt-0.5">Payment Locks</p>
        </div>
        <div className="bg-accent/8 border border-accent/15 rounded-xl p-3 text-center">
          <p className="text-xl font-bold text-accent font-display">{healthyCount}</p>
          <p className="text-[0.625rem] text-accent/70 mt-0.5">Good Standing</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-3 text-center">
          <p className="text-xl font-bold text-foreground font-display">{tenants.length}</p>
          <p className="text-[0.625rem] text-muted-foreground mt-0.5">Total Tenants</p>
        </div>
      </div>

      {/* List */}
      <div className="space-y-3">
        {lockedList.length === 0 ? (
          <Card className="bg-card border-border p-14 rounded-xl text-center animate-fade-in-up">
            <CheckCircle2 size={36} className="mx-auto mb-3 text-accent" />
            <p className="font-semibold text-foreground font-display">All clear — no locked tenants</p>
            <p className="text-xs text-muted-foreground mt-1">All {tenants.length} merchants are in good payment standing.</p>
          </Card>
        ) : lockedList.map((tenant, i) => (
          <div key={tenant.id}
            className={cn("bg-card border border-destructive/20 rounded-xl p-4 flex items-center justify-between gap-4 hover:border-destructive/40 transition-all animate-fade-in-up", `animate-delay-${Math.min(i * 50 + 100, 400)}`)}>
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-destructive/10 border border-destructive/20 flex items-center justify-center shrink-0">
                <AlertTriangle size={18} className="text-destructive" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-bold text-foreground text-sm">{tenant.businessName}</span>
                  <span className="text-xs font-mono text-muted-foreground">/{tenant.storeSlug}</span>
                </div>
                <p className="text-xs text-destructive font-medium mt-0.5">
                  Payment: <span className="uppercase">{tenant.paymentStatus}</span> · Last paid: {tenant.lastPaidDate ?? "Never"}
                </p>
                <p className="text-xs text-muted-foreground">{tenant.ownerName} · {tenant.email}</p>
              </div>
            </div>
            <Button size="sm" className="bg-accent hover:bg-accent/90 text-accent-foreground gap-1.5 shrink-0"
              onClick={() => setUnlockTarget(tenant)}>
              <Unlock size={13} />Override Unlock
            </Button>
          </div>
        ))}
      </div>

      {/* Unlock Dialog */}
      <Dialog open={!!unlockTarget} onOpenChange={() => { setUnlockTarget(null); setReason(""); }}>
        <DialogContent className="bg-card border-border">
          <DialogHeader>
            <DialogTitle className="text-foreground font-display">Manual Unlock Override</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="bg-destructive/8 border border-destructive/15 rounded-lg p-3 text-xs text-destructive">
              <p><span className="font-semibold">⚠ This action is logged.</span> You are manually overriding the payment lock for <span className="font-bold">{unlockTarget?.businessName}</span>.</p>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground mb-1.5 block">Override Reason <span className="text-destructive">*</span></Label>
              <Input placeholder="e.g. Offline bank transfer received / Grace period granted"
                value={reason} onChange={e => setReason(e.target.value)}
                className="bg-background border-border" />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => { setUnlockTarget(null); setReason(""); }}>Cancel</Button>
            <Button className="bg-accent text-accent-foreground font-semibold gap-1.5" onClick={handleUnlock}>
              <Unlock size={14} />Confirm Unlock
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      </>)}
    </DevLayout>
  );
}
