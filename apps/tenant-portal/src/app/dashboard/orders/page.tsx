"use client";

import { useState } from "react";
import { Search, ShoppingBag, MessageCircle, ExternalLink, Package, MapPin, CreditCard, ChevronRight, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TenantLayout } from "@/components/layout/TenantLayout";
import { mockOrders } from "@open-seller/shared";
import type { Order, OrderStatus } from "@open-seller/shared";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const STATUS_CFG: Record<OrderStatus, { label: string; cls: string; dot: string }> = {
  placed:    { label: "Pending",   cls: "bg-warning/10 text-warning border-warning/20",       dot: "bg-warning" },
  confirmed: { label: "Confirmed", cls: "bg-primary/10 text-primary border-primary/20",       dot: "bg-primary" },
  shipped:   { label: "Shipped",   cls: "bg-blue-500/10 text-blue-500 border-blue-500/20",    dot: "bg-blue-500" },
  delivered: { label: "Delivered", cls: "bg-accent/10 text-accent border-accent/20",          dot: "bg-accent" },
  cancelled: { label: "Cancelled", cls: "bg-destructive/10 text-destructive border-destructive/20", dot: "bg-destructive" },
};

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>(mockOrders);
  const [activeTab, setActiveTab] = useState("all");
  const [search, setSearch] = useState("");
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const handleRefresh = () => { setRefreshing(true); setTimeout(() => setRefreshing(false), 1200); };

  const TABS = [
    { id: "all",       label: "All",       count: orders.length },
    { id: "placed",    label: "Pending",   count: orders.filter(o => o.status === "placed").length },
    { id: "confirmed", label: "Confirmed", count: orders.filter(o => o.status === "confirmed").length },
    { id: "shipped",   label: "Shipped",   count: orders.filter(o => o.status === "shipped").length },
    { id: "delivered", label: "Delivered", count: orders.filter(o => o.status === "delivered").length },
  ];

  const filtered = orders.filter(o => {
    const matchTab = activeTab === "all" || o.status === activeTab;
    const matchSearch = !search || o.id.toLowerCase().includes(search.toLowerCase()) ||
      o.customerName.toLowerCase().includes(search.toLowerCase()) || o.customerPhone.includes(search);
    return matchTab && matchSearch;
  });

  const handleStatusChange = (orderId: string, newStatus: OrderStatus) => {
    setOrders(prev => prev.map(o => o.id === orderId
      ? { ...o, status: newStatus, statusHistory: [...o.statusHistory, { status: newStatus, timestamp: new Date().toISOString() }] }
      : o));
    if (activeOrder?.id === orderId) setActiveOrder(prev => prev ? { ...prev, status: newStatus } : null);
    toast.success(`Order #${orderId} → ${newStatus.toUpperCase()}`);
  };

  const totalRevenue = orders.reduce((a, o) => a + o.total, 0);
  const pendingCount = orders.filter(o => o.status === "placed").length;

  return (
    <TenantLayout>
      {/* Header */}
      <div className="flex items-start justify-between mb-6 animate-fade-in-up">
        <div>
          <h1 className="text-[1.25rem] font-bold text-foreground font-display flex items-center gap-2">
            <ShoppingBag size={20} className="text-primary" />
            Order Management
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">Track and process customer orders in real time.</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {pendingCount > 0 && (
            <div className="bg-warning/10 border border-warning/20 rounded-xl px-3 py-2 text-center">
              <p className="text-lg font-bold text-warning font-display">{pendingCount}</p>
              <p className="text-[0.625rem] text-warning font-medium">Need action</p>
            </div>
          )}
          <button onClick={handleRefresh} disabled={refreshing}
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground bg-card border border-border rounded-lg px-3 py-2 transition-all hover:border-primary/40 cursor-pointer disabled:opacity-50"
            aria-label="Refresh orders">
            <RefreshCw size={13} className={refreshing ? "animate-spin" : ""} />
            {refreshing ? "Refreshing…" : "Refresh"}
          </button>
        </div>
      </div>

      {/* Summary strip */}
      {!refreshing && (
      <div className="grid grid-cols-3 gap-3 mb-5 animate-fade-in-up animate-delay-100">
        <div className="bg-card border border-border rounded-xl p-3 text-center">
          <p className="text-lg font-bold text-foreground font-display">{orders.length}</p>
          <p className="text-[0.625rem] text-muted-foreground mt-0.5">Total Orders</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-3 text-center">
          <p className="text-base font-bold text-primary font-display">₹{totalRevenue.toLocaleString("en-IN")}</p>
          <p className="text-[0.625rem] text-muted-foreground mt-0.5">Revenue</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-3 text-center">
          <p className="text-lg font-bold text-accent font-display">{orders.filter(o => o.status === "delivered").length}</p>
          <p className="text-[0.625rem] text-muted-foreground mt-0.5">Delivered</p>
        </div>
      </div>
      )}

      {/* Tabs + Search */}
      {refreshing ? (
        <div className="space-y-2">
          <div className="h-9 bg-muted/50 animate-pulse rounded-xl" />
          {[...Array(5)].map((_, i) => <div key={i} className="h-16 bg-muted/40 animate-pulse rounded-xl" />)}
        </div>
      ) : (<>
      <div className="flex flex-col sm:flex-row gap-3 mb-5 animate-fade-in-up animate-delay-150">
        <div className="flex gap-1 overflow-x-auto bg-card border border-border p-1 rounded-xl shrink-0">
          {TABS.map(t => (
            <button key={t.id} onClick={() => setActiveTab(t.id)}
              className={cn("px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer flex items-center gap-1",
                activeTab === t.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
              {t.label}
              {t.count > 0 && <span className={cn("text-[0.5625rem] rounded-full px-1.5 font-bold", activeTab === t.id ? "bg-primary-foreground/20" : "bg-muted")}>{t.count}</span>}
            </button>
          ))}
        </div>
        <div className="relative flex-1">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search by order ID, customer, phone…" value={search} onChange={e => setSearch(e.target.value)} className="pl-9 bg-card border-border h-9" />
        </div>
      </div>

      {/* Orders */}
      <div className="space-y-2">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center py-20 text-muted-foreground animate-fade-in-up">
            <ShoppingBag size={36} className="mb-3 opacity-30" />
            <p className="font-semibold text-foreground">No orders found</p>
          </div>
        ) : filtered.map((order, i) => {
          const st = STATUS_CFG[order.status] ?? { label: order.status, cls: "bg-muted text-muted-foreground border-border", dot: "bg-muted-foreground" };
          return (
            <div key={order.id} onClick={() => setActiveOrder(order)}
              className={cn("bg-card border border-border rounded-xl p-4 hover:border-primary/40 hover:shadow-sm transition-all duration-150 cursor-pointer animate-fade-in-up", `animate-delay-${Math.min(i * 50 + 150, 500)}`)}>
              <div className="flex items-start justify-between gap-3 mb-2">
                <div className="flex items-center gap-2">
                  <span className={cn("w-2 h-2 rounded-full shrink-0", st.dot)} />
                  <span className="text-sm font-bold text-foreground font-mono">#{order.id}</span>
                  <span className="text-xs text-muted-foreground">{new Date(order.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}</span>
                </div>
                <Badge className={cn("text-[0.625rem] py-0.5 px-2 border shrink-0", st.cls)}>{st.label}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-foreground">{order.customerName}</p>
                  <p className="text-xs text-muted-foreground font-mono">{order.customerPhone}</p>
                </div>
                <div className="text-right flex items-center gap-2">
                  <div>
                    <p className="text-sm font-bold text-primary">₹{order.total.toLocaleString("en-IN")}</p>
                    <p className="text-[0.625rem] text-muted-foreground uppercase">{order.paymentMethod}</p>
                  </div>
                  <ChevronRight size={14} className="text-muted-foreground" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      </>)}

      {/* Order Detail Drawer */}
      <Sheet open={!!activeOrder} onOpenChange={() => setActiveOrder(null)}>
        <SheetContent side="right" className="w-full sm:w-[30rem] bg-card border-border overflow-y-auto">
          {activeOrder && (() => {
            const st = STATUS_CFG[activeOrder.status] ?? { label: activeOrder.status, cls: "bg-muted text-muted-foreground border-border", dot: "bg-muted-foreground" };
            return (
              <div className="space-y-4">
                <SheetHeader>
                  <div className="flex items-center justify-between">
                    <SheetTitle className="text-foreground font-mono font-display">#{activeOrder.id}</SheetTitle>
                    <Badge className={cn("text-xs border", st.cls)}>{st.label}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{new Date(activeOrder.createdAt).toLocaleString("en-IN")}</p>
                </SheetHeader>

                {/* Status updater */}
                <div className="bg-background rounded-xl border border-border p-3 space-y-2">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Update Status</p>
                  <Select value={activeOrder.status} onValueChange={v => handleStatusChange(activeOrder.id, v as OrderStatus)}>
                    <SelectTrigger className="bg-card border-border"><SelectValue /></SelectTrigger>
                    <SelectContent className="bg-card border-border">
                      {(["placed","confirmed","shipped","delivered","cancelled"] as OrderStatus[]).map(s => (
                        <SelectItem key={s} value={s}>{STATUS_CFG[s].label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Customer */}
                <div className="bg-background rounded-xl border border-border p-3 space-y-2">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5"><MapPin size={11} />Customer</p>
                  <p className="text-sm font-semibold text-foreground">{activeOrder.customerName}</p>
                  <p className="text-xs font-mono text-muted-foreground">{activeOrder.customerPhone}</p>
                  <p className="text-xs text-muted-foreground">{activeOrder.address.line1}, {activeOrder.address.city}, {activeOrder.address.state} — {activeOrder.address.pin}</p>
                  <a href={`https://wa.me/91${activeOrder.customerPhone}?text=Hi ${activeOrder.customerName}, your order #${activeOrder.id}...`}
                    target="_blank" rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs text-accent font-semibold hover:underline">
                    <MessageCircle size={13} />Chat on WhatsApp<ExternalLink size={10} />
                  </a>
                </div>

                {/* Items */}
                <div className="bg-background rounded-xl border border-border p-3 space-y-2">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5"><Package size={11} />Items ({activeOrder.items.length})</p>
                  {activeOrder.items.map(item => (
                    <div key={item.productId} className="flex items-center justify-between text-xs py-1.5 border-b border-border/40 last:border-0">
                      <span className="text-foreground">{item.productName} <span className="text-muted-foreground">× {item.quantity}</span></span>
                      <span className="font-mono font-semibold">₹{(item.unitPrice * item.quantity).toLocaleString("en-IN")}</span>
                    </div>
                  ))}
                  <Separator />
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-foreground flex items-center gap-1"><CreditCard size={12} />Total ({activeOrder.paymentMethod.toUpperCase()})</span>
                    <span className="text-sm font-bold text-primary font-mono">₹{activeOrder.total.toLocaleString("en-IN")}</span>
                  </div>
                </div>

                {/* Status timeline */}
                <div className="bg-background rounded-xl border border-border p-3 space-y-2">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Timeline</p>
                  <div className="space-y-2">
                    {activeOrder.statusHistory.map((h, idx) => {
                      const hst = STATUS_CFG[h.status as OrderStatus] ?? { label: h.status, dot: "bg-muted-foreground" };
                      return (
                        <div key={idx} className="flex items-center gap-2.5 text-xs">
                          <span className={cn("w-2 h-2 rounded-full shrink-0", hst.dot)} />
                          <span className="font-medium text-foreground capitalize">{hst.label}</span>
                          <span className="ml-auto text-muted-foreground font-mono">{new Date(h.timestamp).toLocaleString("en-IN", { day:"2-digit", month:"short", hour:"2-digit", minute:"2-digit" })}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })()}
        </SheetContent>
      </Sheet>
    </TenantLayout>
  );
}
