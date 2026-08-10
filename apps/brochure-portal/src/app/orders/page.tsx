"use client";

import { useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Search, Package, Clock, Truck, CheckCircle2, XCircle, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { StoreLayout } from "@/components/layout/StoreLayout";
import { mockOrders } from "@open-seller/shared";
import type { Order, OrderStatus } from "@/types";
import { cn } from "@/lib/utils";

const statusConfig: Record<OrderStatus, { label: string; icon: typeof Package; color: string }> = {
  placed:    { label: "Order Placed",  icon: Package,       color: "text-muted-foreground" },
  confirmed: { label: "Confirmed",     icon: Clock,         color: "text-primary" },
  shipped:   { label: "Shipped",       icon: Truck,         color: "text-warning" },
  delivered: { label: "Delivered",     icon: CheckCircle2,  color: "text-accent" },
  cancelled: { label: "Cancelled",     icon: XCircle,       color: "text-destructive" },
};

function OrderTimeline({ order }: { order: Order }) {
  const allStatuses: OrderStatus[] = ["placed", "confirmed", "shipped", "delivered"];
  const currentIdx = allStatuses.indexOf(order.status);

  return (
    <div className="mt-4 space-y-0">
      {allStatuses.map((status, i) => {
        const config = statusConfig[status];
        const Icon = config.icon;
        const isDone = i <= currentIdx;
        const isLast = i === allStatuses.length - 1;
        const historyEntry = order.statusHistory.find((h) => h.status === status);

        return (
          <div key={status} className="flex gap-3">
            {/* Timeline track */}
            <div className="flex flex-col items-center">
              <div
                className={cn(
                  "w-8 h-8 rounded-full flex items-center justify-center border-2 shrink-0 transition-all",
                  isDone
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-muted-foreground"
                )}
              >
                <Icon size={14} />
              </div>
              {!isLast && (
                <div
                  className={cn(
                    "w-0.5 h-8 transition-colors",
                    i < currentIdx ? "bg-primary" : "bg-border"
                  )}
                />
              )}
            </div>
            {/* Content */}
            <div className="pb-4 flex-1 min-w-0">
              <p className={cn("text-sm font-medium", isDone ? "text-foreground" : "text-muted-foreground")}>
                {config.label}
              </p>
              {historyEntry && (
                <p className="text-xs text-muted-foreground">
                  {new Date(historyEntry.timestamp).toLocaleString("en-IN", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function OrdersContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [phone, setPhone] = useState(searchParams.get("phone") || "");
  const [lookedUp, setLookedUp] = useState(!!searchParams.get("phone"));
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const customerOrders = lookedUp
    ? mockOrders.filter((o) => o.customerPhone === phone)
    : [];

  const handleLookup = () => {
    if (phone.length >= 10) {
      setLookedUp(true);
      setSelectedOrder(null);
    }
  };

  if (selectedOrder) {
    const config = statusConfig[selectedOrder.status];
    return (
      <StoreLayout>
        <div className="px-4 pt-3 pb-6">
          <button
            onClick={() => setSelectedOrder(null)}
            className="text-sm text-muted-foreground hover:text-foreground mb-4 cursor-pointer"
          >
            ← All Orders
          </button>

          <div className="flex items-center justify-between mb-2">
            <h1 className="text-lg font-bold text-foreground">#{selectedOrder.id}</h1>
            <Badge className={cn("text-xs", config.color.replace("text-", "bg-") + "/10", config.color)}>
              {config.label}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            {new Date(selectedOrder.createdAt).toLocaleDateString("en-IN", { dateStyle: "long" })}
          </p>

          {/* Order timeline */}
          <div className="mt-5 bg-card rounded-xl border border-border p-4">
            <h2 className="text-sm font-semibold mb-3 text-foreground">Delivery Status</h2>
            <OrderTimeline order={selectedOrder} />
          </div>

          {/* Items */}
          <div className="mt-4 bg-card rounded-xl border border-border p-4">
            <h2 className="text-sm font-semibold mb-3 text-foreground">Items</h2>
            <div className="space-y-3">
              {selectedOrder.items.map((item) => (
                <div key={item.productId} className="flex justify-between text-sm">
                  <span className="text-foreground">{item.productName} <span className="text-muted-foreground">×{item.quantity}</span></span>
                  <span className="font-medium">₹{(item.unitPrice * item.quantity).toLocaleString("en-IN")}</span>
                </div>
              ))}
              <Separator />
              <div className="flex justify-between font-bold text-foreground">
                <span>Total</span>
                <span className="text-primary">₹{selectedOrder.total.toLocaleString("en-IN")}</span>
              </div>
            </div>
          </div>

          {/* WhatsApp help */}
          <a
            href={`https://wa.me/919876543200?text=Hi! I need help with my order ${selectedOrder.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 w-full mt-4 py-3 rounded-xl bg-green-500 hover:bg-green-600 text-white font-semibold transition-colors"
          >
            <MessageCircle size={18} />
            Need Help? Chat on WhatsApp
          </a>
        </div>
      </StoreLayout>
    );
  }

  return (
    <StoreLayout>
      <div className="px-4 pt-3 pb-6">
        <h1 className="text-xl font-bold text-foreground mb-1">Order Tracking</h1>
        <p className="text-sm text-muted-foreground mb-5">
          Enter your phone number to find your orders.
        </p>

        {/* Phone lookup */}
        <div className="bg-card rounded-xl border border-border p-4 mb-5">
          <div className="flex gap-2">
            <Input
              placeholder="Enter your phone number"
              value={phone}
              onChange={(e) => { setPhone(e.target.value); setLookedUp(false); }}
              type="tel"
              className="flex-1 h-11"
              aria-label="Phone number for order lookup"
            />
            <Button onClick={handleLookup} disabled={phone.length < 10} className="bg-primary shrink-0 h-11 px-5">
              <Search size={16} />
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            🔗 <span className="font-medium">Backend note:</span> This will look up orders by phone number — rate limiting required.
          </p>
        </div>

        {/* Results */}
        {lookedUp && customerOrders.length === 0 && (
          <div className="flex flex-col items-center py-16 text-center">
            <Package size={40} className="text-muted-foreground mb-3" />
            <p className="font-medium text-foreground">No orders found</p>
            <p className="text-sm text-muted-foreground mt-1">for {phone}</p>
          </div>
        )}

        {customerOrders.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
              {customerOrders.length} Order{customerOrders.length > 1 ? "s" : ""} Found
            </h2>
            {customerOrders.map((order) => {
              const config = statusConfig[order.status];
              const Icon = config.icon;
              return (
                <button
                  key={order.id}
                  onClick={() => setSelectedOrder(order)}
                  className="w-full text-left bg-card rounded-xl border border-border p-4 hover:border-primary transition-colors cursor-pointer group"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm font-semibold text-foreground group-hover:text-primary">
                        #{order.id}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {order.items.length} item{order.items.length > 1 ? "s" : ""} •{" "}
                        {new Date(order.createdAt).toLocaleDateString("en-IN")}
                      </p>
                    </div>
                    <div className={cn("flex items-center gap-1 text-xs font-medium", config.color)}>
                      <Icon size={14} />
                      {config.label}
                    </div>
                  </div>
                  <p className="text-sm font-bold text-primary mt-2">
                    ₹{order.total.toLocaleString("en-IN")}
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </StoreLayout>
  );
}

export default function OrdersPage() {
  return (
    <Suspense>
      <OrdersContent />
    </Suspense>
  );
}
