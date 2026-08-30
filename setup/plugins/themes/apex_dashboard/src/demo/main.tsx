import * as React from "react";
import * as ReactDOM from "react-dom/client";
import "../styles/index.css";
import { ThemeProvider } from "../context/ThemeContext";
import { AppShell } from "../layouts/AppShell";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "../primitives/Card";
import { Badge } from "../primitives/Badge";
import { MetricCard } from "../data-display/MetricCard";
import { RevenueChart, SalesChart } from "../data-display/DashboardCharts";

function DollarIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="1" x2="12" y2="23" />
      <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
    </svg>
  );
}

function ShoppingCartIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="9" cy="21" r="1" />
      <circle cx="20" cy="21" r="1" />
      <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
    </svg>
  );
}

function UsersIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

function TrendingUpIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
      <polyline points="16 7 22 7 22 13" />
    </svg>
  );
}

const recentOrders = [
  { id: "#ORD-001", customer: "Sarah Johnson", product: "MacBook Pro 16\"", amount: "$2,499", status: "Delivered" },
  { id: "#ORD-002", customer: "Michael Chen", product: "iPhone 15 Pro", amount: "$1,199", status: "Processing" },
  { id: "#ORD-003", customer: "Emily Davis", product: "AirPods Pro", amount: "$249", status: "Shipped" },
  { id: "#ORD-004", customer: "James Wilson", product: "iPad Air", amount: "$749", status: "Pending" },
  { id: "#ORD-005", customer: "Olivia Martinez", product: "Apple Watch", amount: "$399", status: "Delivered" },
];

const statusVariantMap: Record<string, "success" | "warning" | "default" | "secondary"> = {
  Delivered: "success",
  Processing: "warning",
  Shipped: "default",
  Pending: "secondary",
};

export function DemoApp() {
  const [currentPath, setCurrentPath] = React.useState("/");

  return (
    <ThemeProvider defaultTheme="system">
      <AppShell
        currentPath={currentPath}
        pageTitle="Apex Theme Plugin Playground"
        renderSidebarLink={(item, isActive, collapsed) => (
          <button
            key={item.href}
            onClick={() => setCurrentPath(item.href)}
            className={`group relative flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all ${
              isActive
                ? "bg-[var(--color-sidebar-accent)] text-[var(--color-primary)]"
                : "text-[var(--color-sidebar-foreground)] opacity-70 hover:opacity-100"
            } ${collapsed ? "justify-center px-2" : ""}`}
          >
            <item.icon className="h-4 w-4 shrink-0" />
            {!collapsed && <span>{item.label}</span>}
          </button>
        )}
      >
        <div className="space-y-6">
          {/* Metric Cards */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              title="Total Revenue"
              value="$103,420"
              change={12.5}
              icon={DollarIcon}
            />
            <MetricCard
              title="Total Orders"
              value="4,821"
              change={8.2}
              icon={ShoppingCartIcon}
            />
            <MetricCard
              title="Total Customers"
              value="12,345"
              change={5.1}
              icon={UsersIcon}
            />
            <MetricCard
              title="Growth Rate"
              value="24.6%"
              change={-1.2}
              icon={TrendingUpIcon}
            />
          </div>

          {/* Charts Row */}
          <div className="grid gap-6 xl:grid-cols-3">
            <Card className="xl:col-span-2">
              <CardHeader>
                <CardTitle>Revenue Overview</CardTitle>
                <CardDescription>Monthly revenue vs expenses (CSS variables & token integration)</CardDescription>
              </CardHeader>
              <CardContent>
                <RevenueChart />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Sales by Category</CardTitle>
                <CardDescription>Target vs actual sales distribution</CardDescription>
              </CardHeader>
              <CardContent>
                <SalesChart />
              </CardContent>
            </Card>
          </div>

          {/* Orders Table */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Orders</CardTitle>
              <CardDescription>Live preview of Table, Card, and Badge primitives</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[var(--color-border)] text-xs uppercase tracking-wider text-[var(--color-muted-foreground)]">
                      <th className="px-6 py-3">Order ID</th>
                      <th className="px-6 py-3">Customer</th>
                      <th className="px-6 py-3">Product</th>
                      <th className="px-6 py-3">Amount</th>
                      <th className="px-6 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border)]">
                    {recentOrders.map((order) => (
                      <tr key={order.id} className="hover:bg-[var(--color-muted)]/30 transition-colors">
                        <td className="px-6 py-4 font-semibold text-[var(--color-foreground)]">{order.id}</td>
                        <td className="px-6 py-4 text-[var(--color-foreground)]">{order.customer}</td>
                        <td className="px-6 py-4 text-[var(--color-muted-foreground)]">{order.product}</td>
                        <td className="px-6 py-4 font-semibold text-[var(--color-foreground)]">{order.amount}</td>
                        <td className="px-6 py-4">
                          <Badge variant={statusVariantMap[order.status] || "default"}>
                            {order.status}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      </AppShell>
    </ThemeProvider>
  );
}

const rootEl = document.getElementById("root");
if (rootEl) {
  ReactDOM.createRoot(rootEl).render(<DemoApp />);
}
