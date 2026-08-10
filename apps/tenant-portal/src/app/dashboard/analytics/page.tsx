"use client";

import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TenantLayout } from "@/components/layout/TenantLayout";
import {
  mockCustomers, mockProductPerformance, mockDailyRevenue,
  mockFeedback, mockCategories, mockProducts,
} from "@open-seller/shared";
import {
  AreaChart, Area,
  BarChart, Bar,
  PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import { TrendingUp, Package, Users, Star, FolderOpen, ArrowUpRight, RefreshCw, X } from "lucide-react";

// ── Colours ───────────────────────────────────────────────────────────────
const C = {
  blue:    "#3b82f6",
  emerald: "#10b981",
  amber:   "#f59e0b",
  rose:    "#f43f5e",
  violet:  "#8b5cf6",
  cyan:    "#06b6d4",
  orange:  "#f97316",
  slate:   "#94a3b8",
};
const PIE_PALETTE = [C.blue, C.emerald, C.amber, C.violet, C.cyan, C.rose];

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

// ── Chart tooltip ─────────────────────────────────────────────────────────
function ChartTooltip({ active, payload, label, prefix = "", suffix = "" }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-popover border border-border rounded-xl px-3 py-2.5 text-xs shadow-lg">
      {label && <p className="text-muted-foreground mb-1.5 font-medium">{label}</p>}
      {payload.map((p: any, i: number) => (
        <p key={i} className="font-bold" style={{ color: p.color ?? p.fill ?? C.blue }}>
          {p.name}: {prefix}{typeof p.value === "number" ? p.value.toLocaleString("en-IN") : p.value}{suffix}
        </p>
      ))}
    </div>
  );
}

// ── Stat row (legend + bar) ───────────────────────────────────────────────
function StatRow({ label, value, color, pct }: { label: string; value: string | number; color: string; pct?: number }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: color }} />
          <span className="text-muted-foreground">{label}</span>
        </div>
        <span className="font-bold text-foreground">{value}</span>
      </div>
      {pct !== undefined && (
        <div className="h-1.5 rounded-full bg-muted overflow-hidden">
          <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, backgroundColor: color }} />
        </div>
      )}
    </div>
  );
}

// ── Summary pill ──────────────────────────────────────────────────────────
function SummaryPill({ label, value, trend }: { label: string; value: string | number; trend?: string }) {
  return (
    <div className="bg-muted/40 border border-border/60 rounded-xl px-3 py-2.5 space-y-0.5">
      <p className="text-[0.625rem] text-muted-foreground font-medium uppercase tracking-wide">{label}</p>
      <p className="text-lg font-bold text-foreground font-display leading-none">{value}</p>
      {trend && <p className="text-[0.625rem] text-accent font-medium flex items-center gap-0.5"><ArrowUpRight size={10} />{trend}</p>}
    </div>
  );
}

// ── Chart card wrapper ────────────────────────────────────────────────────
function ChartCard({ title, subtitle, badge, children, className, description }: {
  title: string; subtitle?: string; badge?: string;
  children: React.ReactNode; className?: string; description?: string;
}) {
  return (
    <Card className={`bg-card border-border p-4 rounded-xl space-y-3 animate-fade-in-up ${className ?? ""}`}>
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
export default function AnalyticsPage() {
  const [refreshing, setRefreshing] = useState(false);
  const handleRefresh = () => { setRefreshing(true); setTimeout(() => setRefreshing(false), 1500); };

  // My Sales
  const totalRevenue   = useMemo(() => mockDailyRevenue.reduce((a, d) => a + d.revenue, 0), []);
  const totalOrders    = useMemo(() => mockDailyRevenue.reduce((a, d) => a + d.orders, 0), []);
  const avgOrderVal    = useMemo(() => Math.round(totalRevenue / totalOrders), [totalRevenue, totalOrders]);
  const bestDay        = useMemo(() => [...mockDailyRevenue].sort((a, b) => b.revenue - a.revenue)[0], []);
  const revenueChartData = mockDailyRevenue.map(d => ({ date: d.date.slice(5), revenue: d.revenue, orders: d.orders }));

  // My Products
  const sortedByRevenue  = useMemo(() => [...mockProductPerformance].sort((a, b) => b.revenue - a.revenue), []);
  const totalProdRevenue = useMemo(() => sortedByRevenue.reduce((a, p) => a + p.revenue, 0), [sortedByRevenue]);
  const productPieData   = sortedByRevenue.map((p, i) => ({
    name: p.productName.split(" ").slice(0, 3).join(" "),
    value: p.revenue,
    color: PIE_PALETTE[i % PIE_PALETTE.length],
  }));

  // My Customers
  const totalCustomerSpend = useMemo(() => mockCustomers.reduce((a, c) => a + c.totalSpend, 0), []);
  const vip     = mockCustomers.filter(c => c.totalOrders >= 10);
  const regular = mockCustomers.filter(c => c.totalOrders >= 3 && c.totalOrders < 10);
  const newCust = mockCustomers.filter(c => c.totalOrders < 3);
  const customerTierData = [
    { name: "VIP (10+ orders)",     value: vip.reduce((a, c) => a + c.totalSpend, 0),     color: C.amber,  count: vip.length },
    { name: "Regular (3–9 orders)", value: regular.reduce((a, c) => a + c.totalSpend, 0), color: C.blue,   count: regular.length },
    { name: "New (< 3 orders)",     value: newCust.reduce((a, c) => a + c.totalSpend, 0), color: C.slate,  count: newCust.length },
  ];
  const customerOrderData = mockCustomers.map(c => ({ name: c.name.split(" ")[0], orders: c.totalOrders, spend: c.totalSpend }));

  // Categories
  const categoryBarData  = mockCategories.map(cat => ({
    name: cat.name.length > 12 ? cat.name.slice(0, 11) + "…" : cat.name,
    products: cat.productCount,
  })).sort((a, b) => b.products - a.products);
  const categoryPieData  = mockCategories.map((cat, i) => ({ name: cat.name, value: cat.productCount, color: PIE_PALETTE[i % PIE_PALETTE.length] }));
  const totalCatProducts = mockCategories.reduce((a, c) => a + c.productCount, 0);

  // Feedback
  const avgRating  = (mockFeedback.reduce((a, f) => a + f.rating, 0) / mockFeedback.length).toFixed(1);
  const ratingDist = [1, 2, 3, 4, 5].map(r => ({
    stars: `${r}★`,
    count: mockFeedback.filter(f => f.rating === r).length,
    color: r >= 4 ? C.emerald : r === 3 ? C.amber : C.rose,
  }));

  return (
    <TenantLayout>
      {/* Header */}
      <div className="mb-5 animate-fade-in-up flex items-start justify-between gap-4">
        <div>
          <h1 className="text-[1.25rem] font-bold text-foreground font-display">Analytics</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Deep dive into sales, products, customers, and categories.</p>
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
        /* ── Skeleton ─────────────────────────────────────────────────── */
        <div className="space-y-4">
          <div className="h-10 bg-muted/50 animate-pulse rounded-xl" />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[...Array(4)].map((_, i) => <div key={i} className="h-16 bg-muted/50 animate-pulse rounded-xl" />)}
          </div>
          <SkeletonCard height={220} />
          <SkeletonCard height={160} />
        </div>
      ) : (
        <Tabs defaultValue="sales" className="w-full">
          <TabsList className="bg-card border border-border w-full mb-5 h-auto p-1 gap-1 flex-wrap">
            <TabsTrigger value="sales"      className="flex-1 gap-1.5 text-xs py-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"><TrendingUp size={12} />My Sales</TabsTrigger>
            <TabsTrigger value="products"   className="flex-1 gap-1.5 text-xs py-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"><Package size={12} />Products</TabsTrigger>
            <TabsTrigger value="customers"  className="flex-1 gap-1.5 text-xs py-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"><Users size={12} />Customers</TabsTrigger>
            <TabsTrigger value="categories" className="flex-1 gap-1.5 text-xs py-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"><FolderOpen size={12} />Categories</TabsTrigger>
            <TabsTrigger value="feedback"   className="flex-1 gap-1.5 text-xs py-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"><Star size={12} />Feedback</TabsTrigger>
          </TabsList>

          {/* ── Tab 1: My Sales ──────────────────────────────────────────── */}
          <TabsContent value="sales" className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 animate-fade-in-up">
              <SummaryPill label="7-Day Revenue"    value={`₹${totalRevenue.toLocaleString("en-IN")}`} trend="+12% vs prev week" />
              <SummaryPill label="Total Orders"     value={totalOrders} trend={`${(totalOrders / 7).toFixed(1)}/day avg`} />
              <SummaryPill label="Avg Order Value"  value={`₹${avgOrderVal.toLocaleString("en-IN")}`} />
              <SummaryPill label="Best Day Revenue" value={`₹${bestDay.revenue.toLocaleString("en-IN")}`} trend={bestDay.date.slice(5)} />
            </div>

            <ChartCard
              title="Daily Revenue Trend" subtitle="Last 7 days — ₹ revenue per day"
              badge="+12% week" className="animate-delay-100"
              description="Your store's revenue for each of the last 7 days. Spikes indicate high-demand days or the effect of a promotion. Compare across days to identify your peak trading window."
            >
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={revenueChartData} margin={{ top: 4, right: 4, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="revAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor={C.blue} stopOpacity={0.35} />
                      <stop offset="95%" stopColor={C.blue} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-border/40" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: "currentColor" }} className="text-muted-foreground" tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: "currentColor" }} className="text-muted-foreground" tickLine={false} axisLine={false} tickFormatter={v => `₹${(v / 1000).toFixed(0)}k`} />
                  <Tooltip content={<ChartTooltip prefix="₹" />} />
                  <Area type="monotone" dataKey="revenue" name="Revenue" stroke={C.blue} strokeWidth={2.5} fill="url(#revAreaGrad)" dot={{ fill: C.blue, r: 4, strokeWidth: 0 }} activeDot={{ r: 6 }} />
                </AreaChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard
              title="Daily Orders Count" subtitle="Number of orders placed per day"
              className="animate-delay-150"
              description="Orders received each day over the last 7 days. Compare with revenue to calculate your average order value trends. A high order count with low revenue may indicate smaller basket sizes."
            >
              <ResponsiveContainer width="100%" height={160}>
                <BarChart data={revenueChartData} margin={{ top: 4, right: 4, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-border/40" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: "currentColor" }} className="text-muted-foreground" tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: "currentColor" }} className="text-muted-foreground" tickLine={false} axisLine={false} />
                  <Tooltip content={<ChartTooltip suffix=" orders" />} cursor={{ fill: "transparent" }} />
                  <Bar dataKey="orders" name="Orders" fill={C.emerald} radius={[6, 6, 0, 0]} maxBarSize={40} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
          </TabsContent>

          {/* ── Tab 2: My Products ───────────────────────────────────────── */}
          <TabsContent value="products" className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 animate-fade-in-up">
              <SummaryPill label="Total Products" value={mockProducts.length} />
              <SummaryPill label="Total Revenue"  value={`₹${totalProdRevenue.toLocaleString("en-IN")}`} trend="from top products" />
              <SummaryPill label="Best Seller"    value={sortedByRevenue[0]?.productName.split(" ").slice(0, 2).join(" ") ?? "—"} trend={`₹${sortedByRevenue[0]?.revenue.toLocaleString("en-IN")}`} />
              <SummaryPill label="Total Units"    value={sortedByRevenue.reduce((a, p) => a + p.unitsSold, 0)} trend="units sold" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
              <ChartCard
                title="Revenue by Product" subtitle="Share of total revenue"
                className="lg:col-span-2 animate-delay-100"
                description="Each product's contribution to your total revenue. Products with a large slice are your key revenue drivers — prioritise their stock availability and pricing stability."
              >
                <ResponsiveContainer width="100%" height={180}>
                  <PieChart>
                    <Pie data={productPieData} dataKey="value" innerRadius="40%" outerRadius="70%" paddingAngle={3} strokeWidth={0}>
                      {productPieData.map((e, i) => <Cell key={i} fill={e.color} />)}
                    </Pie>
                    <Tooltip content={<ChartTooltip prefix="₹" />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-1.5">
                  {productPieData.map(p => (
                    <StatRow key={p.name} label={p.name} value={`₹${p.value.toLocaleString("en-IN")}`} color={p.color} pct={(p.value / totalProdRevenue) * 100} />
                  ))}
                </div>
              </ChartCard>

              <ChartCard
                title="Units Sold & Views" subtitle="Top products by sales volume"
                className="lg:col-span-3 animate-delay-150"
                description="Compares units sold vs total product views. A product with many views but few sales may need a price adjustment, a better description, or improved images to convert browsers into buyers."
              >
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart
                    data={sortedByRevenue.map(p => ({ name: p.productName.split(" ").slice(0, 2).join(" "), units: p.unitsSold, views: p.views }))}
                    layout="vertical" margin={{ top: 4, right: 8, left: 4, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-border/40" horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 10, fill: "currentColor" }} className="text-muted-foreground" tickLine={false} axisLine={false} />
                    <YAxis type="category" dataKey="name" tick={{ fontSize: 10, fill: "currentColor" }} className="text-muted-foreground" tickLine={false} axisLine={false} width={72} />
                    <Tooltip content={<ChartTooltip />} cursor={{ fill: "transparent" }} />
                    <Legend wrapperStyle={{ fontSize: "0.6875rem" }} />
                    <Bar dataKey="units" name="Units Sold" fill={C.blue}   radius={[0, 4, 4, 0]} maxBarSize={14} />
                    <Bar dataKey="views" name="Views"      fill={C.violet} radius={[0, 4, 4, 0]} maxBarSize={14} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>
            </div>
          </TabsContent>

          {/* ── Tab 3: My Customers ──────────────────────────────────────── */}
          <TabsContent value="customers" className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 animate-fade-in-up">
              <SummaryPill label="Total Customers"  value={mockCustomers.length} />
              <SummaryPill label="Total Spend"      value={`₹${totalCustomerSpend.toLocaleString("en-IN")}`} />
              <SummaryPill label="VIP Customers"    value={vip.length} trend="10+ orders each" />
              <SummaryPill label="Avg Spend/Cust"   value={`₹${Math.round(totalCustomerSpend / mockCustomers.length).toLocaleString("en-IN")}`} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
              <ChartCard
                title="Customer Spend Tiers" subtitle="Revenue share by customer loyalty"
                className="lg:col-span-2 animate-delay-100"
                description="Revenue contribution broken down by customer loyalty tier. VIP customers (10+ orders) typically generate disproportionately high revenue — prioritise their retention through exclusive offers."
              >
                <ResponsiveContainer width="100%" height={180}>
                  <PieChart>
                    <Pie data={customerTierData} dataKey="value" innerRadius="40%" outerRadius="70%" paddingAngle={4} strokeWidth={0}>
                      {customerTierData.map((e, i) => <Cell key={i} fill={e.color} />)}
                    </Pie>
                    <Tooltip content={<ChartTooltip prefix="₹" />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-2">
                  {customerTierData.map(t => (
                    <StatRow key={t.name} label={`${t.name} (${t.count})`} value={`₹${t.value.toLocaleString("en-IN")}`} color={t.color} pct={(t.value / totalCustomerSpend) * 100} />
                  ))}
                </div>
              </ChartCard>

              <ChartCard
                title="Orders & Lifetime Spend" subtitle="By individual customer"
                className="lg:col-span-3 animate-delay-150"
                description="Per-customer breakdown of order count and total lifetime spend. Customers with many orders but low spend prefer low-priced items — target them with product bundles or volume discounts."
              >
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={customerOrderData} margin={{ top: 4, right: 4, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-border/40" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: "currentColor" }} className="text-muted-foreground" tickLine={false} axisLine={false} />
                    <YAxis yAxisId="left"  tick={{ fontSize: 10, fill: "currentColor" }} className="text-muted-foreground" tickLine={false} axisLine={false} />
                    <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 10, fill: "currentColor" }} className="text-muted-foreground" tickLine={false} axisLine={false} tickFormatter={v => `₹${(v / 1000).toFixed(0)}k`} />
                    <Tooltip content={<ChartTooltip />} cursor={{ fill: "transparent" }} />
                    <Legend wrapperStyle={{ fontSize: "0.6875rem" }} />
                    <Bar yAxisId="left"  dataKey="orders" name="Orders"     fill={C.emerald} radius={[4, 4, 0, 0]} maxBarSize={36} />
                    <Bar yAxisId="right" dataKey="spend"  name="Spend (₹)" fill={C.amber}   radius={[4, 4, 0, 0]} maxBarSize={36} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>
            </div>
          </TabsContent>

          {/* ── Tab 4: Categories ────────────────────────────────────────── */}
          <TabsContent value="categories" className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 animate-fade-in-up">
              <SummaryPill label="Total Categories" value={mockCategories.length} />
              <SummaryPill label="Total Products"   value={totalCatProducts} />
              <SummaryPill label="Largest Category" value={categoryBarData[0]?.name ?? "—"} trend={`${categoryBarData[0]?.products} products`} />
              <SummaryPill label="Avg per Category" value={Math.round(totalCatProducts / mockCategories.length)} trend="products" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
              <ChartCard
                title="Category Share" subtitle="Product distribution by category"
                className="lg:col-span-2 animate-delay-100"
                description="How your catalog is split across categories as a percentage. A highly skewed distribution (one dominant category) may mean other categories are under-developed and could attract new customer segments."
              >
                <ResponsiveContainer width="100%" height={180}>
                  <PieChart>
                    <Pie data={categoryPieData} dataKey="value" innerRadius="38%" outerRadius="68%" paddingAngle={3} strokeWidth={0}>
                      {categoryPieData.map((e, i) => <Cell key={i} fill={e.color} />)}
                    </Pie>
                    <Tooltip content={<ChartTooltip suffix=" products" />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-1.5">
                  {categoryPieData.map(c => (
                    <StatRow key={c.name} label={c.name} value={`${c.value} products`} color={c.color} pct={(c.value / totalCatProducts) * 100} />
                  ))}
                </div>
              </ChartCard>

              <ChartCard
                title="Products per Category" subtitle="Ranked by product count"
                className="lg:col-span-3 animate-delay-150"
                description="Number of products listed in each category, ranked highest to lowest. Categories with very few products have weak catalog coverage and may benefit from adding more product listings to improve discoverability."
              >
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={categoryBarData} margin={{ top: 4, right: 4, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-border/40" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: "currentColor" }} className="text-muted-foreground" tickLine={false} axisLine={false} />
                    <YAxis tick={{ fontSize: 10, fill: "currentColor" }} className="text-muted-foreground" tickLine={false} axisLine={false} />
                    <Tooltip content={<ChartTooltip suffix=" products" />} cursor={{ fill: "transparent" }} />
                    <Bar dataKey="products" name="Products" radius={[6, 6, 0, 0]} maxBarSize={40}>
                      {categoryBarData.map((_, i) => <Cell key={i} fill={PIE_PALETTE[i % PIE_PALETTE.length]} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>
            </div>
          </TabsContent>

          {/* ── Tab 5: Feedback ──────────────────────────────────────────── */}
          <TabsContent value="feedback" className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 animate-fade-in-up">
              <SummaryPill label="Avg Rating"      value={`${avgRating} / 5`} trend="⭐ overall" />
              <SummaryPill label="Total Reviews"   value={mockFeedback.length} />
              <SummaryPill label="5-Star Reviews"  value={mockFeedback.filter(f => f.rating === 5).length} trend={`${Math.round((mockFeedback.filter(f => f.rating === 5).length / mockFeedback.length) * 100)}% of total`} />
              <SummaryPill label="Needs Attention" value={mockFeedback.filter(f => f.rating <= 3).length} trend="≤ 3 stars" />
            </div>

            <ChartCard
              title="Rating Distribution" subtitle="How customers rate your products"
              className="animate-delay-100"
              description="Distribution of 1–5 star ratings across all reviews. A healthy store has most ratings at 4–5 stars. Products attracting 1–2 star reviews need immediate attention — check quality, description accuracy, or fulfilment issues."
            >
              <ResponsiveContainer width="100%" height={140}>
                <BarChart data={ratingDist} margin={{ top: 4, right: 4, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-border/40" vertical={false} />
                  <XAxis dataKey="stars" tick={{ fontSize: 11, fill: "currentColor" }} className="text-muted-foreground" tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: "currentColor" }} className="text-muted-foreground" tickLine={false} axisLine={false} />
                  <Tooltip content={<ChartTooltip suffix=" reviews" />} cursor={{ fill: "transparent" }} />
                  <Bar dataKey="count" name="Reviews" radius={[6, 6, 0, 0]} maxBarSize={48}>
                    {ratingDist.map((r, i) => <Cell key={i} fill={r.color} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            {/* Review cards */}
            <div className="space-y-2 animate-fade-in-up animate-delay-150">
              {mockFeedback.map(f => (
                <Card key={f.id} className="bg-card border-border p-4 rounded-xl">
                  <div className="flex items-start justify-between mb-1.5">
                    <p className="text-sm font-semibold text-foreground">{f.productName}</p>
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <span key={i} className={`text-sm ${i < f.rating ? "text-amber-400" : "text-muted"}`}>★</span>
                      ))}
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">{f.comment}</p>
                  <p className="text-[0.625rem] text-muted-foreground/60 text-right mt-1.5">{f.date}</p>
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      )}
    </TenantLayout>
  );
}
