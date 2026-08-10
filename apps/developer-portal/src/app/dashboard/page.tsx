"use client";

import { Users, DollarSign, Activity, AlertOctagon, ArrowUpRight, ArrowDownRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DevLayout } from "@/components/layout/DevLayout";
import { mockTenants } from "@open-seller/shared";

export default function DevDashboardPage() {
  const activeTenants = mockTenants.filter((t) => t.status === "active" || t.status === "trial");
  const lockedTenants = mockTenants.filter((t) => t.status === "locked");

  return (
    <DevLayout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-foreground">Platform Overview</h1>
          <p className="text-sm text-muted-foreground">Monitor system health, tenant MRR, and platform metrics.</p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <Card className="bg-card border-border p-4 rounded-xl">
          <div className="flex justify-between items-start mb-2">
            <span className="text-xs text-muted-foreground">Total Tenants</span>
            <Users size={16} className="text-primary" />
          </div>
          <p className="text-2xl font-bold text-foreground">{mockTenants.length}</p>
          <p className="text-[10px] text-accent flex items-center mt-1">
            <ArrowUpRight size={12} /> +2 this month
          </p>
        </Card>

        <Card className="bg-card border-border p-4 rounded-xl">
          <div className="flex justify-between items-start mb-2">
            <span className="text-xs text-muted-foreground">Estimated MRR</span>
            <DollarSign size={16} className="text-accent" />
          </div>
          <p className="text-2xl font-bold text-foreground">₹3,498</p>
          <p className="text-[10px] text-accent flex items-center mt-1">
            <ArrowUpRight size={12} /> +18% growth
          </p>
        </Card>

        <Card className="bg-card border-border p-4 rounded-xl">
          <div className="flex justify-between items-start mb-2">
            <span className="text-xs text-muted-foreground">System Health</span>
            <Activity size={16} className="text-accent" />
          </div>
          <div className="flex items-center gap-1.5 mt-1">
            <span className="w-2.5 h-2.5 rounded-full bg-accent animate-pulse" />
            <span className="text-sm font-bold text-accent">100% Operational</span>
          </div>
          <p className="text-[10px] text-muted-foreground mt-1">Supabase • Cloudflare • WhatsApp</p>
        </Card>

        <Card className="bg-card border-border p-4 rounded-xl">
          <div className="flex justify-between items-start mb-2">
            <span className="text-xs text-muted-foreground">Locked Tenants</span>
            <AlertOctagon size={16} className="text-destructive" />
          </div>
          <p className="text-2xl font-bold text-destructive">{lockedTenants.length}</p>
          <p className="text-[10px] text-destructive mt-1">Payment failure lock</p>
        </Card>
      </div>

      {/* System Status Indicators */}
      <Card className="bg-card border-border p-4 rounded-xl mb-6">
        <h2 className="text-sm font-semibold text-foreground mb-3">Service Health Status</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { name: "Supabase Database", status: "Healthy", ping: "12ms" },
            { name: "Cloudflare Edge Cache", status: "Healthy", ping: "8ms" },
            { name: "WhatsApp Cloud API", status: "Healthy", ping: "45ms" },
          ].map((s) => (
            <div key={s.name} className="flex items-center justify-between bg-background p-3 rounded-lg border border-border">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-accent" />
                <span className="text-xs font-medium text-foreground">{s.name}</span>
              </div>
              <span className="text-[10px] font-mono text-muted-foreground">{s.ping}</span>
            </div>
          ))}
        </div>
      </Card>

      {/* Recent Tenant Activity */}
      <Card className="bg-card border-border p-4 rounded-xl">
        <h2 className="text-sm font-semibold text-foreground mb-3">Recent Tenant Activity</h2>
        <div className="space-y-2">
          {mockTenants.map((t) => (
            <div key={t.id} className="flex items-center justify-between text-xs p-2.5 rounded-lg bg-background border border-border/50">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-foreground">{t.businessName}</span>
                <span className="text-muted-foreground">({t.storeSlug})</span>
              </div>
              <div className="flex items-center gap-2">
                <Badge className="text-[9px] capitalize py-0 px-1.5" variant="outline">
                  {t.plan} plan
                </Badge>
                <Badge
                  className={`text-[9px] capitalize py-0 px-1.5 ${
                    t.status === "active"
                      ? "bg-accent/10 text-accent"
                      : t.status === "locked"
                      ? "bg-destructive/10 text-destructive"
                      : "bg-warning/10 text-warning"
                  }`}
                >
                  {t.status}
                </Badge>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </DevLayout>
  );
}
