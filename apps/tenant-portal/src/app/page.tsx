"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Eye,
  EyeOff,
  Store,
  Lock,
  Package,
  ShoppingBag,
  MessageSquare,
  BarChart3,
  Crown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";

const FEATURES = [
  { icon: Package,      text: "Manage products with photos & variants" },
  { icon: ShoppingBag,  text: "Track orders and process fulfilment" },
  { icon: MessageSquare, text: "Reach customers via WhatsApp blasts" },
  { icon: BarChart3,    text: "Revenue analytics & low-stock alerts" },
];

export default function TenantLoginPage() {
  const router = useRouter();
  const [showPass, setShowPass] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setTimeout(() => {
      if (email && password) {
        toast.success("Logged in!", { description: "Welcome back, Ravi!" });
        router.push("/dashboard");
      } else {
        toast.error("Please enter your credentials.");
        setIsLoading(false);
      }
    }, 1000);
  };

  return (
    <div className="min-h-screen flex bg-background">
      <Toaster position="top-center" />

      {/* ── Left decorative panel (desktop) ── */}
      <div className="hidden lg:flex lg:w-[460px] xl:w-[520px] flex-col relative overflow-hidden bg-sidebar border-r border-sidebar-border shrink-0">
        {/* Gradient blobs */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute top-[-15%] left-[-15%] w-[480px] h-[480px] rounded-full bg-primary/20 blur-[130px]" />
          <div className="absolute bottom-[-10%] right-[-10%] w-[380px] h-[380px] rounded-full bg-accent/12 blur-[100px]" />
        </div>

        {/* Dot grid */}
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.05]"
          style={{
            backgroundImage: "radial-gradient(oklch(0.60 0.20 255) 1px, transparent 1px)",
            backgroundSize: "28px 28px",
          }}
        />

        <div className="relative z-10 flex flex-col h-full p-10">
          {/* Brand */}
          <div className="flex items-center gap-3 mb-auto">
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center shadow-[0_0_20px_oklch(0.60_0.20_255/0.5)]">
              <Store size={20} className="text-primary-foreground" />
            </div>
            <div>
              <p className="text-sm font-bold text-foreground font-display">Open Seller</p>
              <div className="flex items-center gap-1 mt-0.5">
                <Crown size={9} className="text-warning" />
                <span className="text-[10px] text-warning font-semibold">Merchant Platform</span>
              </div>
            </div>
          </div>

          {/* Hero text */}
          <div className="mt-auto mb-10">
            <h2 className="text-3xl font-bold text-foreground leading-tight font-display mb-3">
              Your Store,
              <span className="block text-primary">Your Dashboard</span>
            </h2>
            <p className="text-sm text-muted-foreground mb-8 leading-relaxed">
              Everything you need to run your business online — products, orders, customers, and growth tools.
            </p>

            <ul className="space-y-3">
              {FEATURES.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-md bg-primary/12 border border-primary/18 flex items-center justify-center shrink-0">
                    <Icon size={13} className="text-primary" />
                  </div>
                  <span className="text-xs text-muted-foreground">{text}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Trust badge */}
          <div className="flex items-center gap-2 bg-accent/8 border border-accent/15 rounded-lg px-3 py-2">
            <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
            <span className="text-xs text-accent font-medium">Trusted by 1,000+ sellers</span>
            <span className="ml-auto text-[10px] text-muted-foreground">🇮🇳 Made for India</span>
          </div>
        </div>
      </div>

      {/* ── Right: login form ── */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12">
        {/* Mobile brand (hidden lg+) */}
        <div className="lg:hidden flex flex-col items-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-primary flex items-center justify-center mb-3 shadow-[0_0_24px_oklch(0.60_0.20_255/0.45)]">
            <Store size={26} className="text-primary-foreground" />
          </div>
          <h1 className="text-xl font-bold text-foreground font-display">Merchant Login</h1>
          <p className="text-xs text-muted-foreground mt-1">Sign in to manage your store</p>
        </div>

        <div className="w-full max-w-[360px]">
          <div className="mb-7">
            <h1 className="text-2xl font-bold text-foreground font-display mb-1">Welcome back</h1>
            <p className="text-sm text-muted-foreground">Sign in to your merchant account.</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-xs font-medium text-muted-foreground">
                Email Address
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="ravi@sharmabazaar.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11 bg-card border-border focus:border-primary/50 transition-colors"
                autoComplete="email"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password" className="text-xs font-medium text-muted-foreground">
                Password
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPass ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-11 bg-card border-border focus:border-primary/50 transition-colors pr-11"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPass((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                  aria-label={showPass ? "Hide password" : "Show password"}
                >
                  {showPass ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full h-11 font-semibold text-[15px] bg-primary hover:bg-primary/90 transition-all gap-2 mt-1 shadow-[0_0_16px_oklch(0.60_0.20_255/0.3)] hover:shadow-[0_0_24px_oklch(0.60_0.20_255/0.5)]"
            >
              {isLoading ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                  Signing in…
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Lock size={15} />
                  Sign In
                </span>
              )}
            </Button>
          </form>

          <p className="text-xs text-muted-foreground text-center mt-6">
            Don't have an account?{" "}
            <span className="text-primary cursor-pointer hover:underline">
              Contact your admin.
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}
