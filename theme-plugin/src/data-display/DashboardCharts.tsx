"use client";

/**
 * DashboardCharts — Revenue (area) and Sales (bar) charts.
 *
 * LITERAL COLOR FIX (from apex-dashboard):
 *   Before: stroke="hsl(221.2 83.2% 53.3%)"   ← hardcoded primary
 *   After:  stroke="var(--color-primary)"       ← CSS token
 *
 *   Before: stroke="hsl(142.1 76.2% 36.3%)"    ← hardcoded green
 *   After:  stroke="var(--color-success)"       ← CSS token
 *
 * These are the only two literal colors that existed in the apex-dashboard.
 * Both are now resolved through the token system.
 */

import * as React from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Legend,
} from "recharts";

/* ─── Data ──────────────────────────────────────────────────────────────── */

const revenueData = [
  { month: "Jan", revenue: 42000, expenses: 28000 },
  { month: "Feb", revenue: 38000, expenses: 24000 },
  { month: "Mar", revenue: 55000, expenses: 32000 },
  { month: "Apr", revenue: 48000, expenses: 29000 },
  { month: "May", revenue: 62000, expenses: 38000 },
  { month: "Jun", revenue: 71000, expenses: 42000 },
  { month: "Jul", revenue: 67000, expenses: 39000 },
  { month: "Aug", revenue: 80000, expenses: 47000 },
  { month: "Sep", revenue: 74000, expenses: 44000 },
  { month: "Oct", revenue: 89000, expenses: 52000 },
  { month: "Nov", revenue: 95000, expenses: 56000 },
  { month: "Dec", revenue: 103000, expenses: 61000 },
];

const salesData = [
  { category: "Electronics", sales: 4200, target: 4800 },
  { category: "Fashion", sales: 3800, target: 3200 },
  { category: "Home", sales: 2900, target: 3100 },
  { category: "Sports", sales: 1800, target: 2000 },
  { category: "Books", sales: 1200, target: 1000 },
  { category: "Beauty", sales: 2100, target: 1900 },
];

/* ─── Custom Tooltip ────────────────────────────────────────────────────── */

interface TooltipPayloadEntry {
  name: string;
  value: number;
  color: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadEntry[];
  label?: string;
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (active && payload && payload.length) {
    return (
      <div
        className="rounded-lg border px-3 py-2 shadow-md"
        style={{
          background: "var(--color-popover)",
          borderColor: "var(--color-border)",
          color: "var(--color-foreground)",
        }}
      >
        <p
          className="mb-1 text-xs font-medium"
          style={{ color: "var(--color-muted-foreground)" }}
        >
          {label}
        </p>
        {payload.map((entry) => (
          <p
            key={entry.name}
            className="text-sm font-semibold"
            style={{ color: entry.color }}
          >
            {entry.name}: ${(entry.value / 1000).toFixed(0)}k
          </p>
        ))}
      </div>
    );
  }
  return null;
}

/* ─── Revenue Chart ─────────────────────────────────────────────────────── */

export function RevenueChart() {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <AreaChart
        data={revenueData}
        margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
      >
        <defs>
          {/* Gradient IDs are unique to avoid collisions when multiple charts render */}
          <linearGradient id="apex-revenueGrad" x1="0" y1="0" x2="0" y2="1">
            <stop
              offset="5%"
              stopColor="var(--color-primary)"
              stopOpacity={0.25}
            />
            <stop
              offset="95%"
              stopColor="var(--color-primary)"
              stopOpacity={0}
            />
          </linearGradient>
          <linearGradient id="apex-successGrad" x1="0" y1="0" x2="0" y2="1">
            <stop
              offset="5%"
              stopColor="var(--color-success)"
              stopOpacity={0.2}
            />
            <stop
              offset="95%"
              stopColor="var(--color-success)"
              stopOpacity={0}
            />
          </linearGradient>
        </defs>
        <CartesianGrid
          strokeDasharray="3 3"
          stroke="var(--color-border)"
          vertical={false}
        />
        <XAxis
          dataKey="month"
          axisLine={false}
          tickLine={false}
          tick={{ fontSize: 12, fill: "var(--color-muted-foreground)" }}
        />
        <YAxis
          axisLine={false}
          tickLine={false}
          tick={{ fontSize: 12, fill: "var(--color-muted-foreground)" }}
          tickFormatter={(v: number) => `$${v / 1000}k`}
        />
        <Tooltip content={<CustomTooltip />} />
        <Legend
          wrapperStyle={{
            fontSize: "12px",
            color: "var(--color-muted-foreground)",
          }}
          formatter={(v: string) => v.charAt(0).toUpperCase() + v.slice(1)}
        />
        {/* ✅ FIX: was hsl(221.2 83.2% 53.3%) — now var(--color-primary) */}
        <Area
          type="monotone"
          dataKey="revenue"
          stroke="var(--color-primary)"
          strokeWidth={2}
          fill="url(#apex-revenueGrad)"
          dot={false}
          activeDot={{ r: 4, strokeWidth: 0 }}
        />
        {/* ✅ FIX: was hsl(142.1 76.2% 36.3%) — now var(--color-success) */}
        <Area
          type="monotone"
          dataKey="expenses"
          stroke="var(--color-success)"
          strokeWidth={2}
          fill="url(#apex-successGrad)"
          dot={false}
          activeDot={{ r: 4, strokeWidth: 0 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

/* ─── Sales Chart ───────────────────────────────────────────────────────── */

export function SalesChart() {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart
        data={salesData}
        margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
      >
        <CartesianGrid
          strokeDasharray="3 3"
          stroke="var(--color-border)"
          vertical={false}
        />
        <XAxis
          dataKey="category"
          axisLine={false}
          tickLine={false}
          tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
        />
        <YAxis
          axisLine={false}
          tickLine={false}
          tick={{ fontSize: 12, fill: "var(--color-muted-foreground)" }}
          tickFormatter={(v: number) => `$${v / 1000}k`}
        />
        <Tooltip
          cursor={{ fill: "var(--color-accent)", radius: 4 } as React.SVGProps<SVGRectElement>}
          contentStyle={{
            background: "var(--color-popover)",
            border: "1px solid var(--color-border)",
            borderRadius: "8px",
            fontSize: "12px",
            color: "var(--color-foreground)",
          }}
        />
        <Legend
          wrapperStyle={{
            fontSize: "12px",
            color: "var(--color-muted-foreground)",
          }}
        />
        {/* ✅ FIX: was hsl(221.2 83.2% 53.3%) — now var(--color-primary) */}
        <Bar
          dataKey="sales"
          name="Sales"
          fill="var(--color-primary)"
          radius={[4, 4, 0, 0]}
        />
        <Bar
          dataKey="target"
          name="Target"
          fill="var(--color-muted)"
          radius={[4, 4, 0, 0]}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
