"use client";

import { useState } from "react";
import { Crown, Check, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TenantLayout } from "@/components/layout/TenantLayout";
import { toast } from "sonner";

export default function UpgradePage() {
  const [refreshing, setRefreshing] = useState(false);
  const handleRefresh = () => { setRefreshing(true); setTimeout(() => setRefreshing(false), 1200); };
  return (
    <TenantLayout>
      <div className="flex items-start justify-between gap-4 mb-6">
        <div className="flex flex-col items-center text-center max-w-2xl mx-auto py-2">
          <div className="w-14 h-14 rounded-2xl bg-warning/10 text-warning flex items-center justify-center mb-4">
            <Crown size={28} />
          </div>
          <h1 className="text-2xl font-bold text-foreground">Upgrade Your Plan</h1>
          <p className="text-sm text-muted-foreground mt-1 mb-0 max-w-md">
            Unlock Pro and Max features like custom promo codes, automated discounts, and WhatsApp blasts.
          </p>
        </div>
        <button onClick={handleRefresh} disabled={refreshing}
          className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground bg-card border border-border rounded-lg px-3 py-2 transition-all hover:border-primary/40 cursor-pointer disabled:opacity-50 shrink-0"
          aria-label="Refresh">
          <RefreshCw size={13} className={refreshing ? "animate-spin" : ""} />
          {refreshing ? "Refreshing…" : "Refresh"}
        </button>
      </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full text-left">
          {/* Pro Plan */}
          <Card className="bg-card border-primary/40 border-2 p-5 rounded-2xl flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-start mb-2">
                <h2 className="text-lg font-bold text-foreground">Pro Plan</h2>
                <Badge className="bg-primary text-primary-foreground">Popular</Badge>
              </div>
              <p className="text-2xl font-bold text-foreground mb-4">₹999 <span className="text-xs font-normal text-muted-foreground">/ month</span></p>
              <ul className="space-y-2 text-xs text-muted-foreground">
                <li className="flex items-center gap-2"><Check size={14} className="text-primary" /> Full Catalog & Order Management</li>
                <li className="flex items-center gap-2"><Check size={14} className="text-primary" /> Custom Promo Codes & Discounts</li>
                <li className="flex items-center gap-2"><Check size={14} className="text-primary" /> Advanced Analytics</li>
              </ul>
            </div>
            <Button className="w-full bg-primary font-semibold mt-6" onClick={() => toast.success("Requested upgrade to Pro!")}>
              Upgrade to Pro
            </Button>
          </Card>

          {/* Max Plan */}
          <Card className="bg-card border-warning/40 border-2 p-5 rounded-2xl flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-start mb-2">
                <h2 className="text-lg font-bold text-foreground">Max Plan</h2>
                <Badge className="bg-warning/20 text-warning">All Inclusive</Badge>
              </div>
              <p className="text-2xl font-bold text-foreground mb-4">₹2,499 <span className="text-xs font-normal text-muted-foreground">/ month</span></p>
              <ul className="space-y-2 text-xs text-muted-foreground">
                <li className="flex items-center gap-2"><Check size={14} className="text-warning" /> Everything in Pro</li>
                <li className="flex items-center gap-2"><Check size={14} className="text-warning" /> Customer Churner Messaging</li>
                <li className="flex items-center gap-2"><Check size={14} className="text-warning" /> 4 Types of WhatsApp Blasts</li>
              </ul>
            </div>
            <Button className="w-full bg-warning hover:bg-warning/90 text-warning-foreground font-semibold mt-6" onClick={() => toast.success("Requested upgrade to Max!")}>
              Upgrade to Max
            </Button>
          </Card>
        </div>
    </TenantLayout>
  );
}
