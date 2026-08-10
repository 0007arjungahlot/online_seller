"use client";

import { useState } from "react";
import { Search, ShoppingBag, MessageCircle, ExternalLink } from "lucide-react";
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

const statusBadges: Record<OrderStatus, { label: string; class: string }> = {
  placed: { label: "Pending", class: "bg-warning/10 text-warning" },
  confirmed: { label: "Confirmed", class: "bg-primary/10 text-primary" },
  shipped: { label: "Shipped", class: "bg-blue-500/10 text-blue-400" },
  delivered: { label: "Delivered", class: "bg-accent/10 text-accent" },
  cancelled: { label: "Cancelled", class: "bg-destructive/10 text-destructive" },
};

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>(mockOrders);
  const [selectedTab, setSelectedTab] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);

  const filteredOrders = orders.filter((o) => {
    const matchesTab = selectedTab === "all" || o.status === selectedTab;
    const matchesSearch =
      o.id.toLowerCase().includes(search.toLowerCase()) ||
      o.customerName.toLowerCase().includes(search.toLowerCase()) ||
      o.customerPhone.includes(search);
    return matchesTab && matchesSearch;
  });

  const handleStatusChange = (orderId: string, newStatus: OrderStatus) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status: newStatus,
              statusHistory: [...o.statusHistory, { status: newStatus, timestamp: new Date().toISOString() }],
            }
          : o
      )
    );
    if (activeOrder && activeOrder.id === orderId) {
      setActiveOrder((prev) => (prev ? { ...prev, status: newStatus } : null));
    }
    toast.success(`Order #${orderId} status updated to ${newStatus.toUpperCase()}`);
  };

  return (
    <TenantLayout>
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-xl font-bold text-foreground">Order Management</h1>
          <p className="text-sm text-muted-foreground">Track and process customer orders.</p>
        </div>
      </div>

      {/* Tabs + Search */}
      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="flex gap-1 overflow-x-auto bg-card border border-border p-1 rounded-xl">
          {[
            { id: "all", label: "All" },
            { id: "placed", label: "Pending" },
            { id: "confirmed", label: "Confirmed" },
            { id: "shipped", label: "Shipped" },
            { id: "delivered", label: "Delivered" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSelectedTab(tab.id)}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer",
                selectedTab === tab.id
                  ? "bg-primary text-primary-foreground font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search order ID, customer name, phone…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 bg-card border-border h-9"
          />
        </div>
      </div>

      {/* Orders Table / Cards */}
      <div className="space-y-3">
        {filteredOrders.length === 0 ? (
          <div className="flex flex-col items-center py-16 text-center text-muted-foreground">
            <ShoppingBag size={32} className="mb-2 opacity-50" />
            <p className="font-medium">No orders found</p>
          </div>
        ) : (
          filteredOrders.map((order) => {
            const badge = statusBadges[order.status] || { label: order.status, class: "bg-muted text-muted-foreground" };
            return (
              <div
                key={order.id}
                onClick={() => setActiveOrder(order)}
                className="bg-card border border-border rounded-xl p-4 hover:border-primary transition-colors cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <span className="text-sm font-bold text-foreground font-mono">#{order.id}</span>
                    <span className="text-xs text-muted-foreground ml-2">
                      {new Date(order.createdAt).toLocaleDateString("en-IN")}
                    </span>
                  </div>
                  <Badge className={cn("text-xs py-0.5 px-2", badge.class)}>{badge.label}</Badge>
                </div>

                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <div>
                    <p className="font-medium text-foreground">{order.customerName}</p>
                    <p className="font-mono">{order.customerPhone}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-primary">₹{order.total.toLocaleString("en-IN")}</p>
                    <p className="uppercase">{order.paymentMethod}</p>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Order Detail Slide-Over */}
      <Sheet open={!!activeOrder} onOpenChange={() => setActiveOrder(null)}>
        <SheetContent side="right" className="w-full sm:w-[480px] bg-card border-border overflow-y-auto">
          {activeOrder && (
            <>
              <SheetHeader className="mb-4">
                <div className="flex items-center justify-between">
                  <SheetTitle className="text-foreground font-mono">#{activeOrder.id}</SheetTitle>
                  <Badge className={cn("text-xs", (statusBadges[activeOrder.status] || { class: "bg-muted text-muted-foreground" }).class)}>
                    {(statusBadges[activeOrder.status] || { label: activeOrder.status }).label}
                  </Badge>
                </div>
              </SheetHeader>

              <div className="space-y-4 text-sm">
                {/* Status Updater */}
                <div className="bg-background p-3 rounded-xl border border-border">
                  <label className="text-xs font-semibold text-muted-foreground block mb-1.5">
                    Update Order Status
                  </label>
                  <Select
                    value={activeOrder.status}
                    onValueChange={(val) => handleStatusChange(activeOrder.id, val as OrderStatus)}
                  >
                    <SelectTrigger className="bg-card border-border">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-card border-border">
                      <SelectItem value="placed">Pending</SelectItem>
                      <SelectItem value="confirmed">Confirmed</SelectItem>
                      <SelectItem value="shipped">Shipped</SelectItem>
                      <SelectItem value="delivered">Delivered</SelectItem>
                      <SelectItem value="cancelled">Cancelled</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Customer Details & WhatsApp Link */}
                <div className="bg-background p-3 rounded-xl border border-border space-y-2">
                  <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Customer Info
                  </h3>
                  <p className="font-semibold text-foreground">{activeOrder.customerName}</p>
                  <p className="text-xs font-mono text-muted-foreground">{activeOrder.customerPhone}</p>
                  <p className="text-xs text-muted-foreground">
                    {activeOrder.address.line1}, {activeOrder.address.city}, {activeOrder.address.state} - {activeOrder.address.pin}
                  </p>

                  <a
                    href={`https://wa.me/91${activeOrder.customerPhone}?text=Hi ${activeOrder.customerName}, regarding your order #${activeOrder.id}...`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs text-accent font-semibold hover:underline mt-1"
                  >
                    <MessageCircle size={14} />
                    Chat with customer on WhatsApp
                    <ExternalLink size={10} />
                  </a>
                </div>

                {/* Order Items */}
                <div className="bg-background p-3 rounded-xl border border-border space-y-2">
                  <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Items ({activeOrder.items.length})
                  </h3>
                  {activeOrder.items.map((item) => (
                    <div key={item.productId} className="flex justify-between text-xs py-1 border-b border-border/50 last:border-0">
                      <span>{item.productName} × {item.quantity}</span>
                      <span className="font-mono">₹{(item.unitPrice * item.quantity).toLocaleString("en-IN")}</span>
                    </div>
                  ))}
                  <Separator />
                  <div className="flex justify-between font-bold text-foreground">
                    <span>Total</span>
                    <span className="text-primary font-mono">₹{activeOrder.total.toLocaleString("en-IN")}</span>
                  </div>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </TenantLayout>
  );
}
