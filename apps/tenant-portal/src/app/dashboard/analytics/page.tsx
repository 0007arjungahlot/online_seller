"use client";

import { useState } from "react";
import { Users, Package, TrendingUp, MessageSquare, Star } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TenantLayout } from "@/components/layout/TenantLayout";
import { mockCustomers, mockProductPerformance, mockDailyRevenue, mockFeedback } from "@open-seller/shared";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

export default function AnalyticsPage() {
  return (
    <TenantLayout>
      <div className="mb-5">
        <h1 className="text-xl font-bold text-foreground">Analytics</h1>
        <p className="text-sm text-muted-foreground">Deep dive into sales, products, customers, and feedback.</p>
      </div>

      <Tabs defaultValue="sales" className="w-full">
        <TabsList className="bg-card border border-border w-full mb-5">
          <TabsTrigger value="sales" className="flex-1 gap-1 text-xs data-[state=active]:bg-primary">
            <TrendingUp size={12} /> My Sales
          </TabsTrigger>
          <TabsTrigger value="products" className="flex-1 gap-1 text-xs data-[state=active]:bg-primary">
            <Package size={12} /> My Products
          </TabsTrigger>
          <TabsTrigger value="customers" className="flex-1 gap-1 text-xs data-[state=active]:bg-primary">
            <Users size={12} /> My Customers
          </TabsTrigger>
          <TabsTrigger value="feedback" className="flex-1 gap-1 text-xs data-[state=active]:bg-primary">
            <Star size={12} /> Feedback
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Sales */}
        <TabsContent value="sales">
          <Card className="bg-card border-border p-4 rounded-xl space-y-4">
            <h2 className="text-sm font-semibold text-foreground">Weekly Revenue Trend</h2>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={mockDailyRevenue}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
                <YAxis tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
                <Tooltip />
                <Bar dataKey="revenue" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </TabsContent>

        {/* Tab 2: Products */}
        <TabsContent value="products">
          <div className="space-y-3">
            {mockProductPerformance.map((p) => (
              <Card key={p.productId} className="bg-card border-border p-4 rounded-xl flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-foreground">{p.productName}</p>
                  <p className="text-xs text-muted-foreground">{p.views} views • {p.unitsSold} units sold</p>
                </div>
                <span className="text-sm font-bold text-primary">₹{p.revenue.toLocaleString("en-IN")}</span>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Tab 3: Customers */}
        <TabsContent value="customers">
          <div className="space-y-3">
            {mockCustomers.map((c) => (
              <Card key={c.id} className="bg-card border-border p-4 rounded-xl flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-foreground">{c.name}</p>
                  <p className="text-xs text-muted-foreground">{c.phone} • {c.totalOrders} orders</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-foreground">₹{c.totalSpend.toLocaleString("en-IN")}</p>
                  <p className="text-xs text-warning">{c.creditsBalance} credits</p>
                </div>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Tab 4: Feedback */}
        <TabsContent value="feedback">
          <div className="space-y-3">
            {mockFeedback.map((f) => (
              <Card key={f.id} className="bg-card border-border p-4 rounded-xl">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-sm font-semibold text-foreground">{f.productName}</p>
                  <div className="flex text-amber-400 text-xs">
                    {"★".repeat(f.rating)}{"☆".repeat(5 - f.rating)}
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">{f.comment}</p>
                <p className="text-[10px] text-muted-foreground/60 text-right mt-1">{f.date}</p>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </TenantLayout>
  );
}
