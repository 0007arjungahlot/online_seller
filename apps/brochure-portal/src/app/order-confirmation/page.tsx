"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { Suspense } from "react";
import { Package, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StoreLayout } from "@/components/layout/StoreLayout";

function ConfirmationContent() {
  const params = useSearchParams();
  const router = useRouter();
  const orderId = params.get("id") || "ORD-00001";

  return (
    <StoreLayout>
      <div className="flex flex-col items-center justify-center min-h-[70vh] px-6 text-center">
        {/* Animated checkmark */}
        <div className="mb-6">
          <svg
            className="w-24 h-24"
            viewBox="0 0 100 100"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <circle
              cx="50"
              cy="50"
              r="45"
              stroke="hsl(142 72% 42%)"
              strokeWidth="5"
              className="animate-circle-draw"
              style={{ fill: "hsl(142 72% 42% / 0.1)" }}
            />
            <polyline
              points="30,52 44,66 70,36"
              stroke="hsl(142 72% 42%)"
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="animate-check-draw"
            />
          </svg>
        </div>

        <h1 className="text-2xl font-bold text-foreground">Order Placed! 🎉</h1>
        <p className="text-muted-foreground mt-2 text-sm max-w-xs">
          Your order has been confirmed. You'll receive a WhatsApp update when it ships.
        </p>

        {/* Order ID */}
        <div className="mt-5 bg-card border border-border rounded-xl px-6 py-3 flex items-center gap-3">
          <Package size={20} className="text-primary shrink-0" />
          <div className="text-left">
            <p className="text-xs text-muted-foreground">Order ID</p>
            <p className="text-base font-bold text-foreground">{orderId}</p>
          </div>
        </div>

        {/* WhatsApp update note */}
        <p className="text-xs text-muted-foreground mt-4 flex items-center gap-1">
          📲 Track updates on WhatsApp at your registered number
        </p>

        {/* CTAs */}
        <div className="flex flex-col gap-3 w-full mt-8">
          <Button
            className="w-full h-12 font-semibold bg-primary"
            onClick={() => router.push(`/orders?phone=9876543210`)}
          >
            Track My Order
            <ArrowRight size={16} className="ml-2" />
          </Button>
          <Button
            variant="outline"
            className="w-full h-12 font-semibold"
            onClick={() => router.push("/")}
          >
            Continue Shopping
          </Button>
        </div>
      </div>
    </StoreLayout>
  );
}

export default function OrderConfirmationPage() {
  return (
    <Suspense>
      <ConfirmationContent />
    </Suspense>
  );
}
