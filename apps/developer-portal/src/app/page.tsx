"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Terminal, Lock, Eye, EyeOff, Zap, Shield, Activity, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";

const FEATURES = [
  { icon: Shield,    text: "Tenant management & payment locks" },
  { icon: Activity,  text: "Real-time system health monitoring" },
  { icon: BarChart3, text: "Platform-wide analytics & MRR tracking" },
  { icon: Zap,       text: "WhatsApp template deployment" },
];

export default function DevLoginPage() {
  const router = useRouter();
  const [showPass, setShowPass] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (email && password) {
      setIsLoading(true);
      setTimeout(() => {
        toast.success("Admin Authenticated", { description: "Welcome to the Developer Console." });
        router.push("/dashboard");
      }, 800);
    } else {
      toast.error("Please enter admin credentials");
    }
  };

  return (
    <div className="min-h-screen flex bg-background">
      <Toaster position="top-center" />

      {/* ── Left decorative panel (desktop only) ── */}
      <div className="hidden lg:flex lg:w-[480px] xl:w-[540px] flex-col relative overflow-hidden bg-sidebar border-r border-sidebar-border shrink-0">
        {/* Gradient mesh background */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] rounded-full bg-primary/15 blur-[120px]" />
          <div className="absolute bottom-[-10%] right-[-20%] w-[400px] h-[400px] rounded-full bg-accent/10 blur-[100px]" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] rounded-full bg-primary/8 blur-[80px]" />
        </div>

        {/* Grid pattern overlay */}
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.04]"
          style={{
            backgroundImage: `linear-gradient(oklch(0.62 0.26 295) 1px, transparent 1px), linear-gradient(90deg, oklch(0.62 0.26 295) 1px, transparent 1px)`,
            backgroundSize: "48px 48px",
          }}
        />

        <div className="relative z-10 flex flex-col h-full p-10">
          {/* Logo */}
          <div className="flex items-center gap-3 mb-auto">
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center shadow-[0_0_24px_oklch(0.62_0.26_295/0.5)]">
              <Terminal size={20} className="text-primary-foreground" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground font-display">Open Seller</p>
              <p className="text-[10px] text-muted-foreground font-mono">DEVELOPER CONSOLE</p>
            </div>
          </div>

          {/* Headline */}
          <div className="mt-auto mb-10">
            <h2 className="text-3xl font-bold text-foreground leading-tight font-display mb-3">
              Platform Admin
              <span className="block text-primary">Control Center</span>
            </h2>
            <p className="text-sm text-muted-foreground mb-8 leading-relaxed">
              Full visibility into tenant operations, payment health, and WhatsApp delivery performance.
            </p>

            {/* Feature list */}
            <ul className="space-y-3">
              {FEATURES.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-md bg-primary/10 border border-primary/15 flex items-center justify-center shrink-0">
                    <Icon size={13} className="text-primary" />
                  </div>
                  <span className="text-xs text-muted-foreground">{text}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Status bar */}
          <div className="flex items-center gap-2 bg-accent/8 border border-accent/15 rounded-lg px-3 py-2">
            <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
            <span className="text-xs text-accent font-medium">All systems operational</span>
            <span className="ml-auto text-[10px] text-muted-foreground font-mono">99.98% uptime</span>
          </div>
        </div>
      </div>

      {/* ── Right: login form ── */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12">
        {/* Mobile logo (hidden on lg+) */}
        <div className="lg:hidden flex flex-col items-center mb-8">
          <div className="w-12 h-12 rounded-2xl bg-primary flex items-center justify-center mb-3 shadow-[0_0_24px_oklch(0.62_0.26_295/0.4)]">
            <Terminal size={22} className="text-primary-foreground" />
          </div>
          <h1 className="text-xl font-bold text-foreground font-display">Developer Portal</h1>
          <p className="text-xs text-muted-foreground mt-1">Platform Admin Console</p>
        </div>

        <div className="w-full max-w-[360px]">
          <div className="mb-7">
            <h1 className="text-2xl font-bold text-foreground font-display mb-1">
              Admin Sign In
            </h1>
            <p className="text-sm text-muted-foreground">
              Restricted access — authorized personnel only.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="dev-email" className="text-xs font-medium text-muted-foreground">
                Admin Email
              </Label>
              <Input
                id="dev-email"
                type="email"
                placeholder="admin@openseller.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11 bg-card border-border focus:border-primary/50 transition-colors"
                autoComplete="email"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="dev-pass" className="text-xs font-medium text-muted-foreground">
                Password
              </Label>
              <div className="relative">
                <Input
                  id="dev-pass"
                  type={showPass ? "text" : "password"}
                  placeholder="••••••••••••"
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
              className="w-full h-11 font-semibold bg-primary hover:bg-primary/90 transition-all gap-2 mt-1 shadow-[0_0_16px_oklch(0.62_0.26_295/0.3)] hover:shadow-[0_0_24px_oklch(0.62_0.26_295/0.5)]"
            >
              {isLoading ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                  Authenticating…
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Lock size={15} />
                  Authenticate Admin
                </span>
              )}
            </Button>
          </form>

          <p className="text-[11px] text-muted-foreground text-center mt-6">
            Access is logged and monitored. Unauthorized use is prohibited.
          </p>
        </div>
      </div>
    </div>
  );
}
