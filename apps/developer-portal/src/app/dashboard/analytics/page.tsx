"use client";

import { BarChart3, TrendingUp, Users, ShieldCheck } from "lucide-react";
import { Card } from "@/components/ui/card";
import { DevLayout } from "@/components/layout/DevLayout";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell } from "recharts";

const mrrTrend = [
  { month: "Mar", mrr: 1200 },
  { month: "Apr", mrr: 1800 },
  { month: "May", mrr: 2200 },
  { month: "Jun", mrr: 2900 },
  { month: "Jul", mrr: 3100 },
  { month: "Aug", mrr: 3498 },
];

const planDist = [
  { name: "Free", value: 1, color: "hsl(220, 10%, 60%)" },
  { name: "Pro", value: 2, color: "hsl(217, 91%, 60%)" },
  { name: "Max", value: 1, color: "hsl(38, 92%, 50%)" },
];

export default function PlatformAnalyticsPage() {
  return (
    <DevLayout>
      <div className="mb-5">
        <h1 className="text-xl font-bold text-foreground">Platform Analytics</h1>
        <p className="text-sm text-muted-foreground">MRR growth, plan distribution, and overall platform payment health.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
        {/* MRR Trend */}
        <Card className="bg-card border-border p-4 rounded-xl space-y-3">
          <h2 className="text-sm font-semibold text-foreground">MRR Growth (₹)</h2>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={mrrTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
              <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
              <Tooltip />
              <Bar dataKey="mrr" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        {/* Plan Distribution */}
        <Card className="bg-card border-border p-4 rounded-xl space-y-3">
          <h2 className="text-sm font-semibold text-foreground">Tenant Plan Distribution</h2>
          <div className="flex items-center justify-around h-[200px]">
            <ResponsiveContainer width="60%" height="100%">
              <PieChart>
                <Pie data={planDist} dataKey="value" innerRadius={40} outerRadius={70} paddingAngle={4}>
                  {planDist.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-2 text-xs">
              {planDist.map((p) => (
                <div key={p.name} className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full" style={{ backgroundColor: p.color }} />
                  <span className="text-foreground font-medium">{p.name}: {p.value} tenants</span>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>
    </DevLayout>
  );
}
