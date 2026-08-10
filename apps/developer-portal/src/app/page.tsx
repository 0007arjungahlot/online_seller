"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Terminal, Lock, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";

export default function DevLoginPage() {
  const router = useRouter();
  const [showPass, setShowPass] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (email && password) {
      toast.success("Admin Authenticated");
      router.push("/dashboard");
    } else {
      toast.error("Please enter admin credentials");
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background px-4">
      <Toaster position="top-center" />
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-primary flex items-center justify-center mb-3 shadow-[0_8px_24px_rgba(147,51,234,0.3)]">
            <Terminal size={28} className="text-primary-foreground" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">Developer Portal</h1>
          <p className="text-muted-foreground text-sm mt-1">Platform Admin Console</p>
        </div>

        <form onSubmit={handleLogin} className="bg-card rounded-2xl border border-border p-6 space-y-4 shadow-[0_4px_24px_rgba(0,0,0,0.4)]">
          <div>
            <Label htmlFor="dev-email" className="text-xs text-muted-foreground mb-1.5">Admin Email</Label>
            <Input
              id="dev-email"
              type="email"
              placeholder="admin@openseller.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="bg-background border-border h-11"
            />
          </div>
          <div>
            <Label htmlFor="dev-pass" className="text-xs text-muted-foreground mb-1.5">Password</Label>
            <div className="relative">
              <Input
                id="dev-pass"
                type={showPass ? "text" : "password"}
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="bg-background border-border h-11 pr-11"
              />
              <button
                type="button"
                onClick={() => setShowPass((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <Button type="submit" className="w-full h-12 font-bold bg-primary hover:bg-primary/90 mt-2 gap-2">
            <Lock size={16} />
            Authenticate Admin
          </Button>
        </form>
      </div>
    </div>
  );
}
