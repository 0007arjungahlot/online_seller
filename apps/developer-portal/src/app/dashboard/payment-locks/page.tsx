"use client";

import { useState } from "react";
import { Lock, Unlock, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { DevLayout } from "@/components/layout/DevLayout";
import { mockTenants } from "@open-seller/shared";
import type { Tenant } from "@open-seller/shared";
import { toast } from "sonner";

export default function PaymentLocksPage() {
  const [tenants, setTenants] = useState<Tenant[]>(mockTenants);
  const [unlockTarget, setUnlockTarget] = useState<Tenant | null>(null);
  const [reason, setReason] = useState("");

  const lockedList = tenants.filter((t) => t.status === "locked" || t.paymentStatus === "failed");

  const handleUnlockSubmit = () => {
    if (!reason.trim()) { toast.error("Reason required for manual unlock override"); return; }
    if (!unlockTarget) return;

    setTenants((prev) =>
      prev.map((t) => (t.id === unlockTarget.id ? { ...t, status: "active", paymentStatus: "paid" } : t))
    );
    toast.success(`Unlocked ${unlockTarget.businessName}!`, { description: `Override reason: ${reason}` });
    setUnlockTarget(null);
    setReason("");
  };

  return (
    <DevLayout>
      <div className="mb-5">
        <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
          <Lock size={20} className="text-destructive" />
          Payment Fail Lock List
        </h1>
        <p className="text-sm text-muted-foreground">
          Tenants automatically locked due to failed subscription payments. Requires explicit reason for override.
        </p>
      </div>

      <div className="space-y-3">
        {lockedList.length === 0 ? (
          <Card className="bg-card border-border p-12 text-center text-muted-foreground">
            <Unlock size={32} className="mx-auto mb-2 opacity-50" />
            <p className="font-semibold text-foreground">No locked tenants</p>
            <p className="text-xs mt-1">All merchants are in good payment standing.</p>
          </Card>
        ) : (
          lockedList.map((tenant) => (
            <Card key={tenant.id} className="bg-card border-destructive/30 border p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-destructive/10 text-destructive flex items-center justify-center shrink-0">
                  <AlertTriangle size={18} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-foreground text-sm">{tenant.businessName}</span>
                    <span className="text-xs font-mono text-muted-foreground">({tenant.storeSlug})</span>
                  </div>
                  <p className="text-xs text-destructive font-medium mt-0.5">
                    Payment Status: {tenant.paymentStatus.toUpperCase()} • Last paid: {tenant.lastPaidDate || "N/A"}
                  </p>
                </div>
              </div>

              <Button
                size="sm"
                className="bg-accent hover:bg-accent/90 text-accent-foreground gap-1.5 shrink-0"
                onClick={() => setUnlockTarget(tenant)}
              >
                <Unlock size={14} />
                Override Unlock
              </Button>
            </Card>
          ))
        )}
      </div>

      {/* Unlock Dialog requiring reason */}
      <Dialog open={!!unlockTarget} onOpenChange={() => setUnlockTarget(null)}>
        <DialogContent className="bg-card border-border">
          <DialogHeader>
            <DialogTitle className="text-foreground">Manual Unlock Override</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <p className="text-xs text-muted-foreground">
              You are manually unlocking <strong className="text-foreground">{unlockTarget?.businessName}</strong>. You must enter an audit reason.
            </p>
            <div>
              <Label className="text-xs text-muted-foreground mb-1.5 block">Override Reason (Required)</Label>
              <Input
                placeholder="e.g. Offline bank transfer received / Granted grace period"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="bg-background border-border"
              />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setUnlockTarget(null)}>Cancel</Button>
            <Button className="bg-accent text-accent-foreground font-semibold" onClick={handleUnlockSubmit}>
              Confirm Unlock
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DevLayout>
  );
}
