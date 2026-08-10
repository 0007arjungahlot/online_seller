"use client";

import { useState } from "react";
import {
  TrendingUp, ShoppingBag, Clock, Star, AlertTriangle,
  Plus, Eye, MessageSquare, ArrowUpRight, RefreshCw, Info, X,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { TenantLayout } from "@/components/layout/TenantLayout";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Area,
  AreaChart,
} from "recharts";
import { mockDailyRevenue, mockProducts, mockOrders } from "@open-seller/shared";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

// ── KPI Card ──────────────────────────────────────────────────────────────
function KPICard({
  title,
  value,
  sub,
  icon: Icon,
  iconBg,
  trend,
  delay,
}: {
  title: string;
  value: string | number;
  sub?: string;
  icon: React.ElementType;
  iconBg: string;
  trend?: "up" | "down" | "neutral";
  delay?: string;
}) {
  return (
    <Card
      className={cn(
        "relative overflow-hidden bg-card border-border p-4 rounded-xl group",
        "hover:border-border/80 transition-all duration-200 animate-fade-in-up",
        delay
      )}
    >
      {/* Subtle gradient wash */}
      <div className="absolute inset-0 opacity-[0.04] bg-gradient-to-br from-primary via-transparent to-transparent pointer-events-none rounded-xl" />

      <div className="relative z-10 flex flex-col gap-2.5">
        <div className="flex items-start justify-between">
          <p className="text-xs font-medium text-muted-foreground">{title}</p>
          <div
            className={cn(
              "w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-110",
              iconBg
            )}
          >
            <Icon size={15} className="text-white" />
          </div>
        </div>
        <p className="text-2xl font-bold text-foreground font-display leading-none">{value}</p>
        {sub && (
          <p
            className={cn(
              "text-[11px] flex items-center gap-0.5 font-medium",
              trend === "up"      ? "text-accent"
              : trend === "down"  ? "text-destructive"
              : "text-muted-foreground"
            )}
          >
            {trend === "up"  && <ArrowUpRight size={12} />}
            {sub}
          </p>
        )}
      </div>
    </Card>
  );
}

// ── Custom recharts tooltip ───────────────────────────────────────────────
function InfoPopover({ description }: { description: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button onClick={() => setOpen(v => !v)}
        className="w-5 h-5 rounded-full bg-muted/60 border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-primary/40 transition-all"
        aria-label="Chart info">
        <Info size={11} />
      </button>
      {open && (
        <div className="absolute right-0 top-7 z-50 w-60 bg-popover border border-border rounded-xl shadow-xl p-3">
          <div className="flex items-start justify-between gap-2 mb-1">
            <p className="text-xs font-semibold text-foreground">About this chart</p>
            <button onClick={() => setOpen(false)} className="text-muted-foreground hover:text-foreground shrink-0"><X size={12} /></button>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">{description}</p>
        </div>
      )}
    </div>
  );
}

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-popover border border-border rounded-xl px-3 py-2.5 text-xs shadow-lg">
      <p className="text-muted-foreground mb-1.5 font-medium">{label}</p>
      <p className="font-bold text-primary text-sm">
        ₹{payload[0].value.toLocaleString("en-IN")}
      </p>
      {payload[1] && (
        <p className="text-muted-foreground">{payload[1].value} orders</p>
      )}
    </div>
  );
}

// ── Quick Action card ─────────────────────────────────────────────────────
function QuickAction({
  label,
  desc,
  icon: Icon,
  href,
  iconBg,
  delay,
}: {
  label: string;
  desc: string;
  icon: React.ElementType;
  href: string;
  iconBg: string;
  delay?: string;
}) {
  const router = useRouter();
  return (
    <button
      onClick={() => router.push(href)}
      className={cn(
        "flex items-center gap-3 bg-card border border-border rounded-xl p-4 cursor-pointer group",
        "hover:border-primary/30 hover:bg-card/80 transition-all duration-200 text-left w-full",
        "animate-fade-in-up",
        delay
      )}
    >
      <div
        className={cn(
          "w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-110",
          iconBg
        )}
      >
        <Icon size={18} className="text-white" />
      </div>
      <div className="min-w-0">
        <p className="text-sm font-semibold text-foreground font-display truncate">{label}</p>
        <p className="text-xs text-muted-foreground truncate">{desc}</p>
      </div>
    </button>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────
export default function DashboardPage() {
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);
  const handleRefresh = () => { setRefreshing(true); setTimeout(() => setRefreshing(false), 1500); };

  const lowStockProducts = mockProducts.filter(
    (p) => p.stockStatus === "limited" || p.isSoldOut
  );
  const pendingOrders = mockOrders.filter(
    (o) => o.status === "placed" || o.status === "confirmed"
  );
  const todayRevenue = mockDailyRevenue[mockDailyRevenue.length - 1];
  const topProduct = mockProducts.reduce((a, b) => (a.price > b.price ? a : b));

  const chartData = mockDailyRevenue.map((d) => ({
    date: d.date.slice(5), // "MM-DD"
    revenue: d.revenue,
    orders: d.orders,
  }));

  return (
    <TenantLayout>
      {/* Header */}
      <div className="flex items-center justify-between mb-6 animate-fade-in-up">
        <div>
          <h1 className="text-xl font-bold text-foreground font-display">Good evening, Ravi! 👋</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Here's what's happening in your store today.</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleRefresh} disabled={refreshing}
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground bg-card border border-border rounded-lg px-3 py-2 transition-all hover:border-primary/40 cursor-pointer disabled:opacity-50"
            aria-label="Refresh dashboard"
          >
            <RefreshCw size={13} className={refreshing ? "animate-spin" : ""} />
            {refreshing ? "Refreshing…" : "Refresh"}
          </button>
          <Button size="sm" className="bg-primary hover:bg-primary/90 gap-1.5 hidden sm:flex" onClick={() => router.push("/dashboard/products")}>
            <Plus size={14} />Add Product
          </Button>
        </div>
      </div>

      {refreshing ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[...Array(4)].map((_, i) => <div key={i} className="h-24 bg-muted/50 animate-pulse rounded-xl" />)}
          </div>
          <div className="h-56 bg-muted/40 animate-pulse rounded-xl" />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[...Array(3)].map((_, i) => <div key={i} className="h-16 bg-muted/50 animate-pulse rounded-xl" />)}
          </div>
        </div>
      ) : (<>

      {/* KPI bento */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <KPICard
          title="Today's Orders"
          value={todayRevenue.orders}
          sub={`₹${todayRevenue.revenue.toLocaleString("en-IN")} revenue`}
          icon={ShoppingBag}
          iconBg="bg-primary"
          trend="up"
          delay="animate-delay-100"
        />
        <KPICard
          title="Pending"
          value={pendingOrders.length}
          sub="Need attention"
          icon={Clock}
          iconBg="bg-warning"
          trend="neutral"
          delay="animate-delay-150"
        />
        <KPICard
          title="Top Product"
          value={topProduct.name.split(" ").slice(0, 2).join(" ")}
          sub={`₹${(topProduct.discountedPrice ?? topProduct.price).toLocaleString("en-IN")}`}
          icon={Star}
          iconBg="bg-accent"
          trend="up"
          delay="animate-delay-200"
        />
        <KPICard
          title="Low Stock Alert"
          value={lowStockProducts.length}
          sub="Items need restock"
          icon={AlertTriangle}
          iconBg="bg-destructive"
          trend="down"
          delay="animate-delay-250"
        />
      </div>

      {/* Revenue chart */}
      <Card className="bg-card border-border rounded-xl p-4 mb-6 animate-fade-in-up animate-delay-300">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-sm font-semibold text-foreground font-display">Revenue — Last 7 Days</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Daily revenue trend</p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="text-xs bg-accent/10 text-accent border-accent/20 border gap-1">
              <TrendingUp size={10} />
              +12% vs last week
            </Badge>
            <InfoPopover description="Shows your store's daily revenue for the past 7 days. Use this to spot your best-performing days and track week-over-week sales trends." />
          </div>
        </div>
        <ResponsiveContainer width="100%" height={180}>
          <AreaChart data={chartData} margin={{ top: 0, right: 0, left: -24, bottom: 0 }}>
            <defs>
              <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="oklch(0.60 0.20 255)" stopOpacity={0.25} />
                <stop offset="95%" stopColor="oklch(0.60 0.20 255)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.26 0.018 255)" vertical={false} />
            <XAxis
              dataKey="date"
              tick={{ fontSize: 10, fill: "oklch(0.58 0.012 255)" }}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              tick={{ fontSize: 10, fill: "oklch(0.58 0.012 255)" }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`}
            />
            <Tooltip content={<CustomTooltip />} />
            <Area
              type="monotone"
              dataKey="revenue"
              stroke="oklch(0.60 0.20 255)"
              strokeWidth={2}
              fill="url(#revGrad)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </Card>

      {/* Quick Actions */}
      <div className="animate-fade-in-up animate-delay-400">
        <h2 className="text-[11px] font-semibold text-muted-foreground uppercase tracking-widest mb-3">
          Quick Actions
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <QuickAction
            label="Add New Product"
            desc="List items fast"
            icon={Plus}
            href="/dashboard/products"
            iconBg="bg-primary"
            delay="animate-delay-400"
          />
          <QuickAction
            label="View Pending Orders"
            desc={`${pendingOrders.length} orders waiting`}
            icon={Eye}
            href="/dashboard/orders"
            iconBg="bg-warning"
            delay="animate-delay-450"
          />
          <QuickAction
            label="Reach Customers"
            desc="Send a WhatsApp blast"
            icon={MessageSquare}
            href="/dashboard/reach"
            iconBg="bg-accent"
            delay="animate-delay-500"
          />
        </div>
      </div>
      </>)}
    </TenantLayout>
  );
}
