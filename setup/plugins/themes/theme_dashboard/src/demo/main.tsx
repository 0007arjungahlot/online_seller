import * as React from "react";
import * as ReactDOM from "react-dom/client";
import "../styles/index.css";
import { ThemeProvider } from "../context/ThemeProvider";
import { AppShellLayout, type NavSection } from "../layouts/AppShellLayout";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "../primitives/Card";
import { Badge } from "../primitives/Badge";
import { MetricCard } from "../data-display/MetricCard";
import { RevenueChart, SalesChart } from "../data-display/DashboardCharts";

function DollarIcon({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg className={className} style={style} width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="1" x2="12" y2="23" />
      <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
    </svg>
  );
}

function ShoppingCartIcon({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg className={className} style={style} width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="9" cy="21" r="1" />
      <circle cx="20" cy="21" r="1" />
      <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
    </svg>
  );
}

function UsersIcon({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg className={className} style={style} width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

function TrendingUpIcon({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg className={className} style={style} width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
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

const navSections: NavSection[] = [
  {
    label: "Overview",
    items: [
      { pluginId: "dashboard", label: "Dashboard", path: "/", icon: "layout-dashboard" },
      { pluginId: "analytics", label: "Analytics", path: "/analytics", icon: "bar-chart-2" },
      { pluginId: "ecommerce", label: "eCommerce", path: "/ecommerce", icon: "shopping-bag" },
    ],
  },
  {
    label: "Commerce",
    items: [
      { pluginId: "orders", label: "Orders", path: "/orders", icon: "shopping-cart" },
      { pluginId: "products", label: "Products", path: "/products", icon: "package" },
      { pluginId: "customers", label: "Customers", path: "/customers", icon: "users" },
    ],
  },
  {
    label: "System",
    items: [
      { pluginId: "settings", label: "Settings", path: "/settings", icon: "settings" },
      { pluginId: "users", label: "Users & Roles", path: "/users", icon: "shield" },
    ],
  },
];

export function DemoApp() {
  return (
    <ThemeProvider defaultTheme="system">
      <AppShellLayout
        portalName="Apex Dashboard"
        portalBadge="v2.0"
        badgeColor="var(--primary)"
        navSections={navSections}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--section-gap, 1.75rem)", maxWidth: "1440px", margin: "0 auto", width: "100%", transition: "all var(--transition-fast)" }}>
          {/* Metric Cards */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "var(--card-gap, 1.25rem)" }}>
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
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(380px, 1fr))", gap: "var(--card-gap, 1.25rem)" }}>
            <Card style={{ gridColumn: "span 2" }}>
              <CardHeader padding="var(--card-padding, 1.25rem)">
                <CardTitle>Revenue Overview</CardTitle>
                <CardDescription>Monthly revenue vs expenses (CSS variables & token integration)</CardDescription>
              </CardHeader>
              <CardContent padding="var(--card-padding, 1.25rem)">
                <RevenueChart />
              </CardContent>
            </Card>

            <Card>
              <CardHeader padding="var(--card-padding, 1.25rem)">
                <CardTitle>Sales Distribution</CardTitle>
                <CardDescription>By product category</CardDescription>
              </CardHeader>
              <CardContent padding="var(--card-padding, 1.25rem)">
                <SalesChart />
              </CardContent>
            </Card>
          </div>

          {/* Data Table */}
          <Card>
            <CardHeader padding="var(--card-padding, 1.25rem)">
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%" }}>
                <div>
                  <CardTitle>Recent Orders</CardTitle>
                  <CardDescription>Live transactions processed across active channels</CardDescription>
                </div>
                <Badge variant="outline">5 New Orders</Badge>
              </div>
            </CardHeader>
            <CardContent padding="0">
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", textAlign: "left", borderCollapse: "collapse", fontSize: "0.875rem" }}>
                  <thead>
                    <tr style={{ background: "var(--muted)", borderTop: "1px solid var(--border)", borderBottom: "1px solid var(--border)", fontSize: "0.75rem", textTransform: "uppercase", color: "var(--muted-foreground)", letterSpacing: "0.05em" }}>
                      <th style={{ padding: "var(--table-cell-py, 0.75rem) var(--table-cell-px, 1.25rem)", fontWeight: 600 }}>Order ID</th>
                      <th style={{ padding: "var(--table-cell-py, 0.75rem) var(--table-cell-px, 1.25rem)", fontWeight: 600 }}>Customer</th>
                      <th style={{ padding: "var(--table-cell-py, 0.75rem) var(--table-cell-px, 1.25rem)", fontWeight: 600 }}>Product</th>
                      <th style={{ padding: "var(--table-cell-py, 0.75rem) var(--table-cell-px, 1.25rem)", fontWeight: 600 }}>Amount</th>
                      <th style={{ padding: "var(--table-cell-py, 0.75rem) var(--table-cell-px, 1.25rem)", fontWeight: 600 }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentOrders.map((order, idx) => (
                      <tr
                        key={order.id}
                        style={{
                          borderBottom: idx < recentOrders.length - 1 ? "1px solid var(--border)" : "none",
                          transition: "background var(--transition-fast)",
                        }}
                        className="hover:bg-[var(--accent)]/40"
                      >
                        <td style={{ padding: "var(--table-cell-py, 0.75rem) var(--table-cell-px, 1.25rem)", fontWeight: 600, color: "var(--foreground)" }}>{order.id}</td>
                        <td style={{ padding: "var(--table-cell-py, 0.75rem) var(--table-cell-px, 1.25rem)", color: "var(--foreground)" }}>{order.customer}</td>
                        <td style={{ padding: "var(--table-cell-py, 0.75rem) var(--table-cell-px, 1.25rem)", color: "var(--muted-foreground)" }}>{order.product}</td>
                        <td style={{ padding: "var(--table-cell-py, 0.75rem) var(--table-cell-px, 1.25rem)", fontWeight: 600, color: "var(--foreground)" }}>{order.amount}</td>
                        <td style={{ padding: "var(--table-cell-py, 0.75rem) var(--table-cell-px, 1.25rem)" }}>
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
      </AppShellLayout>
    </ThemeProvider>
  );
}

const rootEl = document.getElementById("root");
if (rootEl) {
  ReactDOM.createRoot(rootEl).render(<DemoApp />);
}
