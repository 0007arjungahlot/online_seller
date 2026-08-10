"use client";

import { useState } from "react";
import {
  Users, DollarSign, Activity, AlertOctagon,
  ArrowUpRight, ArrowDownRight, CheckCircle2, RefreshCw,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DevLayout } from "@/components/layout/DevLayout";
import { mockTenants } from "@open-seller/shared";
import { cn } from "@/lib/utils";

// ── Dynamic values derived from mock data ─────────────────────────────────
function calcMRR(tenants: typeof mockTenants) {
  const rates: Record<string, number> = { max: 1499, pro: 999, free: 0 };
  return tenants.reduce((acc, t) => acc + (rates[t.plan] ?? 0), 0);
}

// ── KPI Card ──────────────────────────────────────────────────────────────
function KPICard({
  title, value, sub, trend, icon: Icon, iconColor, bgColor, delay,
}: {
  title: string; value: string | number; sub: string;
  trend?: "up" | "down"; icon: React.ElementType;
  iconColor: string; bgColor: string; delay?: string;
}) {
  return (
    <Card className={cn("relative overflow-hidden border-border bg-card p-4 rounded-xl animate-fade-in-up hover:shadow-md transition-all duration-200 group", delay)}>
      {/* Strong gradient tint */}
      <div className={cn("absolute inset-0 rounded-xl pointer-events-none", bgColor)} />
      <div className="relative z-10">
        <div className="flex items-start justify-between mb-3">
          <span className="text-xs font-medium text-muted-foreground">{title}</span>
          <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-110", bgColor, "!bg-opacity-100 border border-white/10")} style={{ boxShadow: `0 0 1rem ${iconColor}50` }}>
            <Icon size={17} className={cn("", iconColor.includes("primary") ? "text-primary" : iconColor.includes("accent") ? "text-accent" : iconColor.includes("destructive") ? "text-destructive" : "text-foreground")} />
          </div>
        </div>
        <p className="text-[1.6rem] font-bold text-foreground font-display mb-1.5 leading-none">{value}</p>
        <p className={cn("text-[0.6875rem] font-medium flex items-center gap-0.5",
          trend === "up" ? "text-accent" : trend === "down" ? "text-destructive" : "text-muted-foreground")}>
          {trend === "up" && <ArrowUpRight size={12} />}
          {trend === "down" && <ArrowDownRight size={12} />}
          {sub}
        </p>
      </div>
    </Card>
  );
}

function ServiceRow({ name, status, ping, delay }: { name: string; status: "healthy" | "degraded" | "down"; ping: string; delay?: string; }) {
  const s = { healthy: { dot: "bg-accent", text: "text-accent", label: "Healthy" }, degraded: { dot: "bg-warning", text: "text-warning", label: "Degraded" }, down: { dot: "bg-destructive", text: "text-destructive", label: "Down" } }[status];
  return (
    <div className={cn("flex items-center justify-between px-3 py-2.5 rounded-lg bg-background/50 border border-border/50 hover:bg-background hover:border-border transition-all duration-150 animate-fade-in-up", delay)}>
      <div className="flex items-center gap-2.5">
        <span className={cn("w-2 h-2 rounded-full shrink-0", s.dot, status === "healthy" && "animate-pulse")} />
        <span className="text-xs font-medium text-foreground">{name}</span>
      </div>
      <div className="flex items-center gap-3">
        <span className={cn("text-[0.6875rem] font-medium", s.text)}>{s.label}</span>
        <span className="text-[0.625rem] font-mono text-muted-foreground bg-muted px-1.5 py-0.5 rounded">{ping}</span>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const c = { active: "bg-accent/10 text-accent border-accent/20", locked: "bg-destructive/10 text-destructive border-destructive/20", trial: "bg-warning/10 text-warning border-warning/20", expired: "bg-muted text-muted-foreground border-border" }[status] ?? "bg-muted text-muted-foreground border-border";
  return <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-[0.625rem] font-medium border capitalize", c)}>{status}</span>;
}

function PlanBadge({ plan }: { plan: string }) {
  const c = { max: "bg-primary/10 text-primary border-primary/20", pro: "bg-accent/10 text-accent border-accent/20", free: "bg-muted text-muted-foreground border-border" }[plan] ?? "bg-muted text-muted-foreground border-border";
  return <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-[0.625rem] font-medium border capitalize", c)}>{plan}</span>;
}

function SkeletonCard({ h = 80 }: { h?: number }) {
  return (
    <div className="bg-card border border-border rounded-xl p-4 space-y-3">
      <div className="h-3 w-24 bg-muted animate-pulse rounded-md" />
      <div className="bg-muted/50 animate-pulse rounded-lg" style={{ height: h }} />
    </div>
  );
}

export default function DevDashboardPage() {
  const [refreshing, setRefreshing] = useState(false);
  const handleRefresh = () => { setRefreshing(true); setTimeout(() => setRefreshing(false), 1500); };

  const activeTenants = mockTenants.filter((t) => t.status === "active" || t.status === "trial");
  const lockedTenants = mockTenants.filter((t) => t.status === "locked");
  const mrr = calcMRR(mockTenants);
  const prevMRR = 2964;
  const mrrGrowth = (((mrr - prevMRR) / prevMRR) * 100).toFixed(0);

  return (
    <DevLayout>
      {/* Page header */}
      <div className="flex items-start justify-between mb-6 animate-fade-in-up">
        <div>
          <h1 className="text-[1.25rem] font-bold text-foreground font-display">Platform Overview</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Monitor system health, tenant MRR, and platform metrics.</p>
        </div>
        <button
          onClick={handleRefresh} disabled={refreshing}
          className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground bg-card border border-border rounded-lg px-3 py-2 transition-all hover:border-primary/40 cursor-pointer disabled:opacity-50 shrink-0"
          aria-label="Refresh dashboard"
        >
          <RefreshCw size={13} className={refreshing ? "animate-spin" : ""} />
          {refreshing ? "Refreshing…" : "Refresh"}
        </button>
      </div>

      {refreshing ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[...Array(4)].map((_, i) => <div key={i} className="h-24 bg-muted/50 animate-pulse rounded-xl" />)}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
            <SkeletonCard h={160} />
            <div className="lg:col-span-3"><SkeletonCard h={200} /></div>
          </div>
        </div>
      ) : (<>
      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <KPICard title="Total Tenants" value={mockTenants.length} sub={`+${mockTenants.filter(t => t.createdAt >= "2026-08-01").length} this month`} trend="up"
          icon={Users} iconColor="text-primary" bgColor="bg-primary/[0.12]" delay="animate-delay-100" />
        <KPICard title="Estimated MRR" value={`₹${mrr.toLocaleString("en-IN")}`} sub={`+${mrrGrowth}% growth`} trend="up"
          icon={DollarSign} iconColor="text-accent" bgColor="bg-accent/[0.12]" delay="animate-delay-150" />
        <KPICard title="Active Tenants" value={activeTenants.length} sub="Running smoothly"
          icon={Activity} iconColor="text-accent" bgColor="bg-accent/[0.10]" delay="animate-delay-200" />
        <KPICard title="Locked Tenants" value={lockedTenants.length} sub="Payment failure" trend={lockedTenants.length > 0 ? "down" : undefined}
          icon={AlertOctagon} iconColor="text-destructive" bgColor="bg-destructive/[0.10]" delay="animate-delay-250" />
      </div>

      {/* Two-column grid */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <Card className="lg:col-span-2 bg-card border-border rounded-xl p-4 animate-fade-in-up animate-delay-300">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-foreground font-display">Service Health</h2>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 size={13} className="text-accent" />
              <span className="text-[0.625rem] font-medium text-accent">100% Operational</span>
            </div>
          </div>
          <div className="space-y-2">
            <ServiceRow name="Supabase Database"    status="healthy" ping="12ms" delay="animate-delay-300" />
            <ServiceRow name="Cloudflare Edge Cache" status="healthy" ping="8ms"  delay="animate-delay-350" />
            <ServiceRow name="WhatsApp Cloud API"    status="healthy" ping="45ms" delay="animate-delay-400" />
          </div>
        </Card>

        <Card className="lg:col-span-3 bg-card border-border rounded-xl p-4 animate-fade-in-up animate-delay-350">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-foreground font-display">Recent Tenant Activity</h2>
            <span className="text-[0.625rem] text-muted-foreground">{mockTenants.length} tenants</span>
          </div>
          <div className="space-y-1.5">
            {mockTenants.map((t, i) => (
              <div key={t.id} className={cn("flex items-center justify-between text-xs px-3 py-2.5 rounded-lg bg-background/50 border border-border/40 hover:border-border hover:bg-background transition-all duration-150 cursor-default animate-fade-in-up", `animate-delay-${300 + i * 50}`)}>
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-6 h-6 rounded-md bg-primary/10 border border-primary/15 flex items-center justify-center shrink-0 text-primary font-bold text-[0.5625rem] font-display">
                    {t.businessName.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <span className="font-semibold text-foreground truncate block">{t.businessName}</span>
                    <span className="text-muted-foreground font-mono text-[0.625rem]">@{t.storeSlug}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <PlanBadge plan={t.plan} />
                  <StatusBadge status={t.status} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
      </>)}
    </DevLayout>
  );
}
