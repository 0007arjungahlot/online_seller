"use client";

import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DevLayout } from "@/components/layout/DevLayout";
import { mockTenants } from "@open-seller/shared";
import {
  AreaChart, Area,
  BarChart, Bar,
  LineChart, Line,
  PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import { TrendingUp, RefreshCw, X } from "lucide-react";

// ── Colours ───────────────────────────────────────────────────────────────
const C = {
  purple:  "#8b5cf6",
  emerald: "#10b981",
  amber:   "#f59e0b",
  rose:    "#f43f5e",
  blue:    "#3b82f6",
  slate:   "#94a3b8",
};

const PLAN_RATES: Record<string, number> = { max: 1499, pro: 999, free: 0 };

const MRR_TREND = [
  { month: "Mar", mrr: 1200 },
  { month: "Apr", mrr: 1800 },
  { month: "May", mrr: 2200 },
  { month: "Jun", mrr: 2900 },
  { month: "Jul", mrr: 3100 },
  { month: "Aug", mrr: mockTenants.reduce((a, t) => a + (PLAN_RATES[t.plan] ?? 0), 0) },
];
const MOM_GROWTH = MRR_TREND.map((d, i) => ({
  month: d.month,
  growth: i === 0 ? 0 : +(((d.mrr - MRR_TREND[i - 1].mrr) / MRR_TREND[i - 1].mrr) * 100).toFixed(1),
}));

// ── Custom tooltip ────────────────────────────────────────────────────────
function ChartTooltip({ active, payload, label, prefix = "", suffix = "" }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-popover border border-border rounded-xl px-3 py-2.5 text-xs shadow-lg">
      {label && <p className="text-muted-foreground mb-1.5 font-medium">{label}</p>}
      {payload.map((p: any, i: number) => (
        <p key={i} className="font-bold" style={{ color: p.color ?? p.fill }}>
          {p.name}: {prefix}{typeof p.value === "number" ? p.value.toLocaleString("en-IN") : p.value}{suffix}
        </p>
      ))}
    </div>
  );
}

// ── Info Popover ──────────────────────────────────────────────────────────
function InfoPopover({ description }: { description: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative shrink-0">
      <button
        onClick={() => setOpen(v => !v)}
        title="About this chart"
        className="w-5 h-5 rounded-full border border-border bg-muted/60 text-muted-foreground hover:text-foreground hover:border-primary/60 text-[0.5rem] font-bold flex items-center justify-center transition-colors cursor-pointer select-none"
        aria-label="Chart information"
      >
        i
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-7 z-20 bg-popover border border-border rounded-xl p-3 shadow-xl w-64 leading-relaxed">
            <div className="flex items-start justify-between gap-2 mb-2">
              <span className="text-[0.6875rem] font-semibold text-foreground">About this chart</span>
              <button onClick={() => setOpen(false)} className="text-muted-foreground hover:text-foreground cursor-pointer shrink-0 mt-0.5">
                <X size={11} />
              </button>
            </div>
            <p className="text-xs text-muted-foreground">{description}</p>
          </div>
        </>
      )}
    </div>
  );
}

// ── Skeleton card ─────────────────────────────────────────────────────────
function SkeletonCard({ height = 200, className }: { height?: number; className?: string }) {
  return (
    <div className={`bg-card border border-border rounded-xl p-4 space-y-3 ${className ?? ""}`}>
      <div className="flex items-center justify-between gap-3">
        <div className="space-y-2 flex-1">
          <div className="h-3 w-32 bg-muted animate-pulse rounded-md" />
          <div className="h-2 w-48 bg-muted/60 animate-pulse rounded-md" />
        </div>
        <div className="h-5 w-16 bg-muted animate-pulse rounded-full" />
      </div>
      <div className="bg-muted/50 animate-pulse rounded-lg" style={{ height }} />
    </div>
  );
}

// ── Stat pill ─────────────────────────────────────────────────────────────
function StatPill({ label, value, color }: { label: string; value: string | number; color: string }) {
  return (
    <div className="flex items-center gap-2 bg-muted/40 border border-border/60 rounded-lg px-3 py-2">
      <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: color }} />
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="ml-auto text-xs font-bold text-foreground">{value}</span>
    </div>
  );
}

// ── Chart card ────────────────────────────────────────────────────────────
function ChartCard({ title, subtitle, children, badge, className, description }: {
  title: string; subtitle?: string; children: React.ReactNode;
  badge?: string; className?: string; description?: string;
}) {
  return (
    <Card className={`bg-card border-border rounded-xl p-4 space-y-3 animate-fade-in-up ${className ?? ""}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <h2 className="text-sm font-semibold text-foreground font-display">{title}</h2>
          {subtitle && <p className="text-[0.6875rem] text-muted-foreground mt-0.5">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {badge && (
            <Badge variant="secondary" className="text-[0.625rem] bg-accent/10 text-accent border-accent/20 border gap-1">
              <TrendingUp size={9} />{badge}
            </Badge>
          )}
          {description && <InfoPopover description={description} />}
        </div>
      </div>
      {children}
    </Card>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────
export default function PlatformAnalyticsPage() {
  const [refreshing, setRefreshing] = useState(false);
  const handleRefresh = () => { setRefreshing(true); setTimeout(() => setRefreshing(false), 1500); };

  const planDist = useMemo(() => {
    const counts: Record<string, number> = {};
    mockTenants.forEach(t => { counts[t.plan] = (counts[t.plan] ?? 0) + 1; });
    return [
      { name: "Free", value: counts.free ?? 0, color: C.slate },
      { name: "Pro",  value: counts.pro  ?? 0, color: C.blue },
      { name: "Max",  value: counts.max  ?? 0, color: C.amber },
    ];
  }, []);

  const statusDist = useMemo(() => [
    { name: "Active",  value: mockTenants.filter(t => t.status === "active").length,  fill: C.emerald },
    { name: "Trial",   value: mockTenants.filter(t => t.status === "trial").length,   fill: C.amber },
    { name: "Locked",  value: mockTenants.filter(t => t.status === "locked").length,  fill: C.rose },
  ].filter(d => d.value > 0), []);

  const revenueByPlan = useMemo(() => [
    { plan: "Free", revenue: 0,    tenants: mockTenants.filter(t => t.plan === "free").length },
    { plan: "Pro",  revenue: 999,  tenants: mockTenants.filter(t => t.plan === "pro").length },
    { plan: "Max",  revenue: 1499, tenants: mockTenants.filter(t => t.plan === "max").length },
  ].map(r => ({ ...r, totalMRR: r.revenue * r.tenants })), []);

  const totalMRR = mockTenants.reduce((a, t) => a + (PLAN_RATES[t.plan] ?? 0), 0);
  const prevMRR  = MRR_TREND[MRR_TREND.length - 2].mrr;
  const mrrGrowth = (((totalMRR - prevMRR) / prevMRR) * 100).toFixed(1);

  return (
    <DevLayout>
      {/* Header */}
      <div className="mb-6 animate-fade-in-up flex items-start justify-between gap-4">
        <div>
          <h1 className="text-[1.25rem] font-bold text-foreground font-display">Platform Analytics</h1>
          <p className="text-sm text-muted-foreground mt-0.5">MRR growth, plan distribution, tenant health, and revenue insights.</p>
        </div>
        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground bg-card border border-border rounded-lg px-3 py-2 transition-all hover:border-primary/40 cursor-pointer disabled:opacity-50 shrink-0"
          aria-label="Refresh analytics"
        >
          <RefreshCw size={13} className={refreshing ? "animate-spin" : ""} />
          {refreshing ? "Refreshing…" : "Refresh"}
        </button>
      </div>

      {refreshing ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[...Array(4)].map((_, i) => <div key={i} className="h-16 bg-muted/50 animate-pulse rounded-xl" />)}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <SkeletonCard height={200} /><SkeletonCard height={200} />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <SkeletonCard height={200} /><SkeletonCard height={200} />
          </div>
          <SkeletonCard height={200} />
        </div>
      ) : (
        <>
          {/* Summary pills */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6 animate-fade-in-up animate-delay-100">
            <StatPill label="Total MRR"     value={`₹${totalMRR.toLocaleString("en-IN")}`} color={C.purple} />
            <StatPill label="MoM Growth"    value={`+${mrrGrowth}%`}                        color={C.emerald} />
            <StatPill label="Total Tenants" value={mockTenants.length}                        color={C.blue} />
            <StatPill label="Locked"        value={mockTenants.filter(t => t.status === "locked").length} color={C.rose} />
          </div>

          {/* Row 1: MRR Area + MoM Line */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
            <ChartCard
              title="MRR Growth (₹)" subtitle="6-month cumulative revenue trend"
              badge={`+${mrrGrowth}% MoM`} className="animate-delay-150"
              description="Cumulative Monthly Recurring Revenue over 6 months. An upward slope means healthy subscription growth. A flat or falling line signals churn or stalled acquisition."
            >
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={MRR_TREND} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="mrrGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor={C.purple} stopOpacity={0.3} />
                      <stop offset="95%" stopColor={C.purple} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-border/50" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: "currentColor" }} className="text-muted-foreground" tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: "currentColor" }} className="text-muted-foreground" tickLine={false} axisLine={false} tickFormatter={v => `₹${(v/1000).toFixed(0)}k`} />
                  <Tooltip content={<ChartTooltip prefix="₹" />} />
                  <Area type="monotone" dataKey="mrr" name="MRR" stroke={C.purple} strokeWidth={2.5} fill="url(#mrrGrad)" dot={{ fill: C.purple, r: 4, strokeWidth: 0 }} activeDot={{ r: 6 }} />
                </AreaChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard
              title="Month-over-Month Growth (%)" subtitle="Percentage change in MRR each month"
              className="animate-delay-200"
              description="Percentage change in MRR vs the prior month. Positive values signal acceleration. Consecutive negative values are an early churn warning and should trigger an upsell or retention campaign."
            >
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={MOM_GROWTH.slice(1)} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-border/50" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: "currentColor" }} className="text-muted-foreground" tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: "currentColor" }} className="text-muted-foreground" tickLine={false} axisLine={false} tickFormatter={v => `${v}%`} />
                  <Tooltip content={<ChartTooltip suffix="%" />} />
                  <Line type="monotone" dataKey="growth" name="Growth" stroke={C.emerald} strokeWidth={2.5} dot={{ fill: C.emerald, r: 4, strokeWidth: 0 }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          {/* Row 2: Plan Donut + Revenue Bar */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
            <ChartCard
              title="Tenant Plan Distribution" subtitle="Breakdown of tenants across pricing tiers"
              className="animate-delay-250"
              description="How many tenants are on each tier (Free, Pro, Max). A high Free proportion indicates upsell potential. Shifting tenants to Max plan has the highest revenue impact per seat."
            >
              <div className="flex items-center gap-4">
                <ResponsiveContainer width="55%" height={200}>
                  <PieChart>
                    <Pie data={planDist} dataKey="value" innerRadius="45%" outerRadius="72%" paddingAngle={4} strokeWidth={0}>
                      {planDist.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                    </Pie>
                    <Tooltip content={<ChartTooltip suffix=" tenants" />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex-1 space-y-2">
                  {planDist.map(p => (
                    <div key={p.name} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: p.color }} />
                        <span className="text-muted-foreground font-medium capitalize">{p.name}</span>
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-foreground">{p.value}</span>
                        <span className="text-muted-foreground ml-1">tenant{p.value !== 1 ? "s" : ""}</span>
                      </div>
                    </div>
                  ))}
                  <div className="pt-2 border-t border-border/50">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">Total MRR</span>
                      <span className="font-bold text-foreground">₹{totalMRR.toLocaleString("en-IN")}</span>
                    </div>
                  </div>
                </div>
              </div>
            </ChartCard>

            <ChartCard
              title="Revenue Contribution by Plan" subtitle="Monthly recurring revenue per tier"
              className="animate-delay-300"
              description="Total MRR contributed per subscription tier. Free tenants contribute ₹0 each, Pro ₹999/mo, Max ₹1,499/mo. Use this to quantify the revenue impact of upgrading Free tenants to paid plans."
            >
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={revenueByPlan} layout="vertical" margin={{ top: 4, right: 8, left: 8, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-border/50" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 10, fill: "currentColor" }} className="text-muted-foreground" tickLine={false} axisLine={false} tickFormatter={v => `₹${v}`} />
                  <YAxis type="category" dataKey="plan" tick={{ fontSize: 11, fill: "currentColor" }} className="text-muted-foreground" tickLine={false} axisLine={false} width={32} />
                  <Tooltip content={<ChartTooltip prefix="₹" />} cursor={{ fill: "transparent" }} />
                  <Bar dataKey="totalMRR" name="Total MRR" radius={[0, 6, 6, 0]} maxBarSize={28}>
                    {revenueByPlan.map((e, i) => <Cell key={i} fill={[C.slate, C.blue, C.amber][i]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          {/* Row 3: Tenant Health — PieChart */}
          <ChartCard
            title="Tenant Health Overview"
            subtitle="Distribution of active, trial, and locked tenants at a glance"
            className="animate-delay-350"
            description="Current status breakdown across all tenants. Active = paying & operational. Trial = evaluation phase. Locked = failed payment — requires immediate action to prevent churn. Keep the Locked slice as small as possible."
          >
            <div className="flex flex-col sm:flex-row items-center gap-6">
              <ResponsiveContainer width={200} height={190}>
                <PieChart>
                  <Pie
                    data={statusDist}
                    dataKey="value"
                    innerRadius="38%"
                    outerRadius="76%"
                    paddingAngle={4}
                    strokeWidth={0}
                  >
                    {statusDist.map((e, i) => <Cell key={i} fill={e.fill} />)}
                  </Pie>
                  <Tooltip content={<ChartTooltip suffix=" tenants" />} />
                </PieChart>
              </ResponsiveContainer>

              <div className="flex-1 w-full space-y-3">
                {statusDist.map(s => {
                  const total = mockTenants.length;
                  const pct = ((s.value / total) * 100).toFixed(0);
                  return (
                    <div key={s.name} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: s.fill }} />
                          <span className="font-medium text-foreground">{s.name}</span>
                        </div>
                        <span className="font-bold text-foreground">
                          {s.value} <span className="text-muted-foreground font-normal">({pct}%)</span>
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, backgroundColor: s.fill }} />
                      </div>
                    </div>
                  );
                })}
                <div className="pt-2 border-t border-border/50 text-xs flex items-center justify-between">
                  <span className="text-muted-foreground">Total Tenants</span>
                  <span className="font-bold text-foreground">{mockTenants.length}</span>
                </div>
              </div>
            </div>
          </ChartCard>
        </>
      )}
    </DevLayout>
  );
}
