"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Store, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";

export default function TenantLoginPage() {
  const router = useRouter();
  const [showPass, setShowPass] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    // Simulate auth — no backend yet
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
    <div className="min-h-screen flex flex-col items-center justify-center bg-background px-4">
      <Toaster position="top-center" />

      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-primary flex items-center justify-center mb-3 shadow-[0_8px_24px_rgba(0,0,0,0.3)]">
            <Store size={28} className="text-primary-foreground" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">Merchant Login</h1>
          <p className="text-muted-foreground text-sm mt-1">Sign in to manage your store</p>
        </div>

        {/* Form */}
        <form onSubmit={handleLogin} className="bg-card rounded-2xl border border-border p-6 space-y-4 shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
          <div>
            <Label htmlFor="email" className="text-xs text-muted-foreground mb-1.5">
              Email Address
            </Label>
            <Input
              id="email"
              type="email"
              placeholder="ravi@sharmabazaar.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="bg-background h-11 border-border"
              autoComplete="email"
            />
          </div>
          <div>
            <Label htmlFor="password" className="text-xs text-muted-foreground mb-1.5">
              Password
            </Label>
            <div className="relative">
              <Input
                id="password"
                type={showPass ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="bg-background h-11 border-border pr-11"
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPass((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                aria-label={showPass ? "Hide password" : "Show password"}
              >
                {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <Button
            type="submit"
            className="w-full h-12 font-bold text-base bg-primary hover:bg-primary/90 mt-2"
            disabled={isLoading}
          >
            {isLoading ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 rounded-full border-2 border-primary-foreground/40 border-t-primary-foreground animate-spin" />
                Signing in…
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <Lock size={16} />
                Sign In
              </span>
            )}
          </Button>

          <p className="text-xs text-muted-foreground text-center pt-1">
            Don't have an account? Contact your admin.
          </p>
        </form>
      </div>
    </div>
  );
}
