"use client";

import { TrendingUp, ShoppingBag, Clock, Star, AlertTriangle, Plus, Eye, MessageSquare } from "lucide-react";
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
} from "recharts";
import { mockDailyRevenue, mockProducts, mockOrders } from "@open-seller/shared";
import { useRouter } from "next/navigation";

// ============================================================
// KPI Card
// ============================================================
function KPICard({
  title,
  value,
  sub,
  icon: Icon,
  accent,
  trend,
}: {
  title: string;
  value: string | number;
  sub?: string;
  icon: React.ElementType;
  accent: string;
  trend?: "up" | "down" | "neutral";
}) {
  return (
    <Card className="bg-card border-border p-4 rounded-xl flex flex-col gap-2">
      <div className="flex items-start justify-between">
        <p className="text-xs font-medium text-muted-foreground">{title}</p>
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${accent}`}>
          <Icon size={16} className="text-primary-foreground" />
        </div>
      </div>
      <p className="text-2xl font-bold text-foreground">{value}</p>
      {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
    </Card>
  );
}

// ============================================================
// Custom tooltip for recharts
// ============================================================
function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-card border border-border rounded-lg px-3 py-2 text-xs shadow-lg">
      <p className="text-muted-foreground mb-1">{label}</p>
      <p className="font-bold text-primary">₹{payload[0].value.toLocaleString("en-IN")}</p>
      <p className="text-muted-foreground">{payload[1]?.value} orders</p>
    </div>
  );
}

// ============================================================
// Dashboard
// ============================================================
export default function DashboardPage() {
  const router = useRouter();

  const lowStockProducts = mockProducts.filter(
    (p) => p.stockStatus === "limited" || p.isSoldOut
  );
  const pendingOrders = mockOrders.filter((o) => o.status === "placed" || o.status === "confirmed");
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
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-foreground">Good evening, Ravi! 👋</h1>
          <p className="text-sm text-muted-foreground">Here's what's happening today.</p>
        </div>
        <Button size="sm" className="bg-primary gap-1.5 hidden sm:flex" onClick={() => router.push("/dashboard/products")}>
          <Plus size={14} />
          Add Product
        </Button>
      </div>

      {/* KPI Bento Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <KPICard
          title="Today's Orders"
          value={todayRevenue.orders}
          sub={`₹${todayRevenue.revenue.toLocaleString("en-IN")} revenue`}
          icon={ShoppingBag}
          accent="bg-primary"
        />
        <KPICard
          title="Pending"
          value={pendingOrders.length}
          sub="Need attention"
          icon={Clock}
          accent="bg-warning"
        />
        <KPICard
          title="Top Product"
          value={topProduct.name.split(" ").slice(0, 2).join(" ")}
          sub={`₹${(topProduct.discountedPrice ?? topProduct.price).toLocaleString("en-IN")}`}
          icon={Star}
          accent="bg-accent"
        />
        <KPICard
          title="Low Stock Alert"
          value={lowStockProducts.length}
          sub="Items need restock"
          icon={AlertTriangle}
          accent="bg-destructive"
        />
      </div>

      {/* 7-day Chart */}
      <Card className="bg-card border-border rounded-xl p-4 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-foreground">Revenue Last 7 Days</h2>
          <Badge variant="secondary" className="text-xs">
            <TrendingUp size={10} className="mr-1" />
            +12% vs last week
          </Badge>
        </div>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={chartData} margin={{ top: 0, right: 0, left: -24, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis
              dataKey="date"
              tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`}
            />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey="revenue" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} maxBarSize={40} />
          </BarChart>
        </ResponsiveContainer>
      </Card>

      {/* Quick Actions */}
      <div>
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
          Quick Actions
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { label: "Add New Product", desc: "List items fast", icon: Plus, href: "/dashboard/products", color: "text-primary" },
            { label: "View Pending Orders", desc: `${pendingOrders.length} orders waiting`, icon: Eye, href: "/dashboard/orders", color: "text-warning" },
            { label: "Reach Customers", desc: "Send a message blast", icon: MessageSquare, href: "/dashboard/reach", color: "text-accent" },
          ].map(({ label, desc, icon: Icon, href, color }) => (
            <button
              key={href}
              onClick={() => router.push(href)}
              className="flex items-center gap-3 bg-card border border-border rounded-xl p-4 hover:border-primary transition-colors text-left cursor-pointer group"
            >
              <div className={`w-10 h-10 rounded-lg bg-muted flex items-center justify-center shrink-0 group-hover:bg-primary/10 transition-colors ${color}`}>
                <Icon size={18} />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">{label}</p>
                <p className="text-xs text-muted-foreground">{desc}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </TenantLayout>
  );
}
