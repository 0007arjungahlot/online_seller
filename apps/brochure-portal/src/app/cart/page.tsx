"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShoppingBag, Trash2, Plus, Minus, Tag, Coins, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { StoreLayout } from "@/components/layout/StoreLayout";
import { mockProducts, creditsToRupees } from "@open-seller/shared";
import { toast } from "sonner";

export default function CartPage() {
  const router = useRouter();

  // Mock initial cart items using first 2 mock products
  const [items, setItems] = useState([
    { product: mockProducts[0], quantity: 1 },
    { product: mockProducts[1], quantity: 1 },
  ]);

  const [promoCode, setPromoCode] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<{ code: string; discount: number } | null>(null);
  const [useCredits, setUseCredits] = useState(false);

  const mockCreditsBalance = 320;
  const creditsDiscount = useCredits ? creditsToRupees(mockCreditsBalance) : 0;

  const updateQuantity = (productId: string, delta: number) => {
    setItems((prev) =>
      prev
        .map((item) => {
          if (item.product.id === productId) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as typeof items
    );
  };

  const removeItem = (productId: string) => {
    setItems((prev) => prev.filter((i) => i.product.id !== productId));
    toast.info("Item removed from cart");
  };

  const subtotal = items.reduce(
    (acc, i) => acc + (i.product.discountedPrice ?? i.product.price) * i.quantity,
    0
  );

  const handleApplyPromo = () => {
    if (promoCode.trim().toUpperCase() === "SAVE200") {
      setAppliedPromo({ code: "SAVE200", discount: 200 });
      toast.success("Promo code SAVE200 applied! ₹200 OFF");
    } else if (promoCode.trim().toUpperCase() === "FLAT10") {
      setAppliedPromo({ code: "FLAT10", discount: Math.round(subtotal * 0.1) });
      toast.success("Promo code FLAT10 applied! 10% OFF");
    } else {
      toast.error("Invalid promo code. Try SAVE200 or FLAT10");
    }
  };

  const promoDiscount = appliedPromo ? appliedPromo.discount : 0;
  const total = Math.max(0, subtotal - promoDiscount - creditsDiscount);

  return (
    <StoreLayout>
      <div className="px-4 pt-3 pb-24 space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-foreground">Your Cart</h1>
          <span className="text-xs text-muted-foreground font-medium">
            {items.reduce((acc, i) => acc + i.quantity, 0)} Items
          </span>
        </div>

        {items.length === 0 ? (
          <div className="text-center py-16 space-y-4">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto text-muted-foreground">
              <ShoppingBag size={28} />
            </div>
            <div>
              <h2 className="text-base font-semibold">Your cart is empty</h2>
              <p className="text-xs text-muted-foreground mt-1">Explore our catalog and add products.</p>
            </div>
            <Button className="bg-primary hover:bg-primary/90 font-semibold" onClick={() => router.push("/")}>
              Browse Products
            </Button>
          </div>
        ) : (
          <>
            {/* Cart Items List */}
            <div className="space-y-3">
              {items.map(({ product, quantity }) => {
                const currentPrice = product.discountedPrice ?? product.price;

                return (
                  <div
                    key={product.id}
                    className="bg-card rounded-2xl border border-border p-3 flex gap-3 items-center shadow-sm"
                  >
                    <img
                      src={product.images[0]}
                      alt={product.name}
                      className="w-16 h-16 rounded-xl object-cover bg-muted shrink-0"
                    />

                    <div className="flex-1 min-w-0">
                      <h3 className="text-xs font-semibold text-foreground line-clamp-1">{product.name}</h3>
                      <p className="text-xs font-bold text-primary mt-0.5">
                        ₹{currentPrice.toLocaleString("en-IN")}
                      </p>

                      {/* Quantity controls */}
                      <div className="flex items-center gap-2 mt-2">
                        <div className="flex items-center border border-border rounded-lg bg-muted/20">
                          <button
                            onClick={() => updateQuantity(product.id, -1)}
                            className="w-7 h-7 flex items-center justify-center text-foreground hover:bg-muted rounded-l-lg transition-colors cursor-pointer"
                          >
                            <Minus size={12} />
                          </button>
                          <span className="w-8 text-center text-xs font-bold">{quantity}</span>
                          <button
                            onClick={() => updateQuantity(product.id, 1)}
                            className="w-7 h-7 flex items-center justify-center text-foreground hover:bg-muted rounded-r-lg transition-colors cursor-pointer"
                          >
                            <Plus size={12} />
                          </button>
                        </div>

                        <button
                          onClick={() => removeItem(product.id)}
                          className="text-muted-foreground hover:text-destructive p-1 transition-colors cursor-pointer ml-auto"
                          aria-label="Remove item"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Promo Code Input */}
            <div className="bg-card rounded-2xl border border-border p-3.5 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <Tag size={14} className="text-primary" /> Apply Promo Code
              </div>
              <div className="flex gap-2">
                <Input
                  placeholder="Enter code (e.g. SAVE200)"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                  className="bg-background h-10 text-xs uppercase"
                />
                <Button size="sm" onClick={handleApplyPromo} className="h-10 px-4 text-xs font-semibold bg-primary">
                  Apply
                </Button>
              </div>
              {appliedPromo && (
                <p className="text-[11px] font-semibold text-emerald-600">
                  ✓ Code {appliedPromo.code} applied (-₹{appliedPromo.discount})
                </p>
              )}
            </div>

            {/* Credits Redemption Toggle */}
            <div className="bg-card rounded-2xl border border-border p-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                  <Coins size={16} />
                </div>
                <div>
                  <p className="text-xs font-bold text-foreground">Redeem Credits</p>
                  <p className="text-[10px] text-muted-foreground">
                    Balance: {mockCreditsBalance} credits (₹{creditsToRupees(mockCreditsBalance)} OFF)
                  </p>
                </div>
              </div>
              <Switch checked={useCredits} onCheckedChange={setUseCredits} />
            </div>

            {/* Order Summary */}
            <div className="bg-card rounded-2xl border border-border p-4 space-y-2.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1">Order Summary</h2>

              <div className="flex justify-between text-xs text-foreground">
                <span className="text-muted-foreground">Subtotal</span>
                <span>₹{subtotal.toLocaleString("en-IN")}</span>
              </div>

              {promoDiscount > 0 && (
                <div className="flex justify-between text-xs text-emerald-600 font-medium">
                  <span>Promo Discount</span>
                  <span>-₹{promoDiscount.toLocaleString("en-IN")}</span>
                </div>
              )}

              {creditsDiscount > 0 && (
                <div className="flex justify-between text-xs text-emerald-600 font-medium">
                  <span>Credits Discount</span>
                  <span>-₹{creditsDiscount.toLocaleString("en-IN")}</span>
                </div>
              )}

              <Separator />

              <div className="flex justify-between text-sm font-bold text-foreground pt-1">
                <span>Total Amount</span>
                <span className="text-primary text-base">₹{total.toLocaleString("en-IN")}</span>
              </div>
            </div>

            {/* Sticky Proceed to Checkout Bar */}
            <div className="fixed bottom-16 left-1/2 -translate-x-1/2 w-full max-w-md bg-card border-t border-border p-3 px-4 z-40 flex items-center justify-between">
              <div>
                <p className="text-[10px] text-muted-foreground uppercase font-semibold">Total to Pay</p>
                <p className="text-base font-bold text-primary">₹{total.toLocaleString("en-IN")}</p>
              </div>

              <Button
                onClick={() => router.push("/checkout")}
                className="h-11 px-6 bg-primary hover:bg-primary/90 text-primary-foreground font-bold rounded-xl flex items-center gap-2"
              >
                Proceed to Checkout
                <ArrowRight size={16} />
              </Button>
            </div>
          </>
        )}
      </div>
    </StoreLayout>
  );
}
