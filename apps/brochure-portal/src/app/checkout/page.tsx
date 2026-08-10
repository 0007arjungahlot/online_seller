"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MapPin, CreditCard, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { StoreLayout } from "@/components/layout/StoreLayout";
import { cn } from "@/lib/utils";

type Step = 1 | 2;
type PaymentMethod = "upi" | "cod";

const steps = [
  { id: 1, label: "Delivery", icon: MapPin },
  { id: 2, label: "Payment", icon: CreditCard },
];

// Reused from cart mock
const orderTotal = 2438;

export default function CheckoutPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>(1);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("upi");
  const [isPlacing, setIsPlacing] = useState(false);

  const [address, setAddress] = useState({
    name: "",
    phone: "",
    line1: "",
    line2: "",
    city: "",
    state: "",
    pin: "",
  });

  const handlePlaceOrder = () => {
    setIsPlacing(true);
    // Simulate placing order (no backend yet)
    setTimeout(() => {
      router.push("/order-confirmation?id=ORD-" + Math.floor(10000 + Math.random() * 90000));
    }, 1500);
  };

  return (
    <StoreLayout>
      <div className="px-4 pt-3 pb-32">
        {/* Stepper */}
        <div className="flex items-center gap-0 mb-6">
          {steps.map((s, i) => {
            const isDone = step > s.id;
            const isActive = step === s.id;
            const Icon = s.icon;
            return (
              <div key={s.id} className="flex items-center flex-1">
                <div className="flex flex-col items-center gap-1">
                  <div
                    className={cn(
                      "w-9 h-9 rounded-full flex items-center justify-center border-2 transition-all",
                      isDone
                        ? "bg-accent border-accent text-accent-foreground"
                        : isActive
                        ? "bg-primary border-primary text-primary-foreground"
                        : "bg-card border-border text-muted-foreground"
                    )}
                  >
                    {isDone ? (
                      <CheckCircle2 size={18} />
                    ) : (
                      <Icon size={16} />
                    )}
                  </div>
                  <span
                    className={cn(
                      "text-xs font-medium",
                      isActive ? "text-primary" : isDone ? "text-accent" : "text-muted-foreground"
                    )}
                  >
                    {s.label}
                  </span>
                </div>
                {i < steps.length - 1 && (
                  <div className={cn("h-0.5 flex-1 mx-1 mb-4 transition-colors", step > 1 ? "bg-accent" : "bg-border")} />
                )}
              </div>
            );
          })}
        </div>

        {/* Step 1: Address */}
        {step === 1 && (
          <div className="space-y-4">
            <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
              <MapPin size={18} className="text-primary" />
              Delivery Address
            </h2>
            {(
              [
                { key: "name", label: "Full Name", placeholder: "Enter your name" },
                { key: "phone", label: "Phone (for WhatsApp updates)", placeholder: "10-digit mobile number" },
                { key: "line1", label: "Address Line 1", placeholder: "House no., street name" },
                { key: "line2", label: "Address Line 2 (optional)", placeholder: "Area, landmark" },
                { key: "city", label: "City", placeholder: "Mumbai" },
                { key: "state", label: "State", placeholder: "Maharashtra" },
                { key: "pin", label: "PIN Code", placeholder: "400001" },
              ] as const
            ).map(({ key, label, placeholder }) => (
              <div key={key}>
                <Label htmlFor={`addr-${key}`} className="text-xs text-muted-foreground mb-1">
                  {label}
                </Label>
                <Input
                  id={`addr-${key}`}
                  placeholder={placeholder}
                  value={address[key as keyof typeof address]}
                  onChange={(e) =>
                    setAddress((prev) => ({ ...prev, [key]: e.target.value }))
                  }
                  className="bg-card h-11"
                />
              </div>
            ))}

            <Button
              className="w-full h-12 font-semibold bg-primary mt-2"
              onClick={() => setStep(2)}
            >
              Continue to Payment
            </Button>
          </div>
        )}

        {/* Step 2: Payment */}
        {step === 2 && (
          <div className="space-y-5">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setStep(1)}
                className="text-sm text-muted-foreground hover:text-foreground cursor-pointer"
              >
                ← Edit Address
              </button>
            </div>

            {/* Address recap */}
            <div className="bg-card rounded-xl border border-border p-3">
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Delivering to</p>
              <p className="text-sm font-medium text-foreground">{address.name || "Your Name"}</p>
              <p className="text-xs text-muted-foreground">{address.line1 || "Your address"}{address.city ? `, ${address.city}` : ""}</p>
            </div>

            <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
              <CreditCard size={18} className="text-primary" />
              Payment Method
            </h2>

            {/* Payment options */}
            {(
              [
                {
                  id: "upi" as PaymentMethod,
                  label: "UPI / Razorpay",
                  desc: "Pay securely via UPI, cards, or netbanking",
                  badge: "Recommended",
                },
                {
                  id: "cod" as PaymentMethod,
                  label: "Cash on Delivery",
                  desc: "Pay when your order arrives",
                  badge: undefined,
                },
              ]
            ).map((opt) => (
              <button
                key={opt.id}
                onClick={() => setPaymentMethod(opt.id)}
                className={cn(
                  "w-full flex items-start gap-3 p-4 rounded-xl border-2 text-left transition-all cursor-pointer",
                  paymentMethod === opt.id
                    ? "border-primary bg-primary/5"
                    : "border-border bg-card hover:border-foreground/30"
                )}
                aria-pressed={paymentMethod === opt.id}
              >
                <div
                  className={cn(
                    "mt-0.5 w-4.5 h-4.5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all",
                    paymentMethod === opt.id
                      ? "border-primary bg-primary"
                      : "border-muted-foreground"
                  )}
                >
                  {paymentMethod === opt.id && (
                    <div className="w-2 h-2 rounded-full bg-primary-foreground" />
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-foreground">{opt.label}</span>
                    {opt.badge && (
                      <span className="text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded-full font-medium">
                        {opt.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">{opt.desc}</p>
                </div>
              </button>
            ))}

            {/* Backend flag note */}
            {paymentMethod === "upi" && (
              <p className="text-xs text-muted-foreground bg-muted rounded-lg px-3 py-2">
                🔗 <span className="font-medium">Backend:</span> Razorpay checkout will open here when payment integration is live.
              </p>
            )}

            <Separator />

            {/* Order total recap */}
            <div className="flex justify-between font-bold text-foreground">
              <span>Total to Pay</span>
              <span className="text-primary text-lg">₹{orderTotal.toLocaleString("en-IN")}</span>
            </div>

            {/* Place Order */}
            <Button
              className="w-full h-13 text-base font-bold bg-primary hover:bg-primary/90 rounded-xl mt-2"
              onClick={handlePlaceOrder}
              disabled={isPlacing}
            >
              {isPlacing ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 rounded-full border-2 border-primary-foreground/40 border-t-primary-foreground animate-spin" />
                  Placing Order…
                </span>
              ) : (
                `Place Order • ₹${orderTotal.toLocaleString("en-IN")}`
              )}
            </Button>
          </div>
        )}
      </div>
    </StoreLayout>
  );
}
