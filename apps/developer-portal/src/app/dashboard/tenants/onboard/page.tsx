"use client";

import { useState } from "react";
import { UserPlus, Copy, Check, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DevLayout } from "@/components/layout/DevLayout";
import { toast } from "sonner";

export default function OnboardTenantPage() {
  const [name, setName] = useState("");
  const [owner, setOwner] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [plan, setPlan] = useState("pro");
  const [createdCredentials, setCreatedCredentials] = useState<{ slug: string; pass: string } | null>(null);

  const slug = name.toLowerCase().replace(/[^a-z0-9]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");

  const handleOnboard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email) { toast.error("Business name and email required"); return; }
    const pass = Math.random().toString(36).slice(-8) + "!";
    setCreatedCredentials({ slug, pass });
    toast.success(`Tenant "${name}" onboarded!`);
  };

  return (
    <DevLayout>
      <div className="max-w-xl mx-auto">
        <div className="mb-5">
          <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
            <UserPlus size={20} className="text-primary" />
            Onboard New Tenant
          </h1>
          <p className="text-sm text-muted-foreground">Register a new merchant on the Open Seller platform.</p>
        </div>

        {createdCredentials ? (
          <Card className="bg-card border-accent/40 border-2 p-6 rounded-2xl space-y-4">
            <div className="flex items-center gap-2 text-accent">
              <Sparkles size={20} />
              <h2 className="text-base font-bold">Tenant Successfully Created!</h2>
            </div>
            <p className="text-xs text-muted-foreground">
              Provide these one-time login credentials to the merchant:
            </p>
            <div className="bg-background p-4 rounded-xl border border-border font-mono text-xs space-y-2">
              <p><span className="text-muted-foreground">Store Slug:</span> <strong className="text-foreground">{createdCredentials.slug}</strong></p>
              <p><span className="text-muted-foreground">Temp Password:</span> <strong className="text-accent">{createdCredentials.pass}</strong></p>
            </div>
            <Button
              className="w-full bg-primary font-semibold"
              onClick={() => {
                navigator.clipboard.writeText(`Slug: ${createdCredentials.slug}\nPass: ${createdCredentials.pass}`);
                toast.success("Credentials copied!");
              }}
            >
              Copy Credentials & Close
            </Button>
          </Card>
        ) : (
          <Card className="bg-card border-border p-5 rounded-2xl">
            <form onSubmit={handleOnboard} className="space-y-4">
              <div>
                <Label className="text-xs text-muted-foreground mb-1.5">Business Name</Label>
                <Input
                  placeholder="e.g. Sharma Bazaar"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="bg-background border-border"
                />
                {slug && (
                  <p className="text-[10px] text-accent mt-1 font-mono">
                    Auto-generated store slug: /{slug}
                  </p>
                )}
              </div>

              <div>
                <Label className="text-xs text-muted-foreground mb-1.5">Owner Name</Label>
                <Input
                  placeholder="e.g. Ravi Sharma"
                  value={owner}
                  onChange={(e) => setOwner(e.target.value)}
                  className="bg-background border-border"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs text-muted-foreground mb-1.5">Email</Label>
                  <Input
                    type="email"
                    placeholder="ravi@sharmabazaar.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="bg-background border-border"
                  />
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground mb-1.5">WhatsApp Phone</Label>
                  <Input
                    placeholder="9876543200"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="bg-background border-border"
                  />
                </div>
              </div>

              <div>
                <Label className="text-xs text-muted-foreground mb-1.5">Assigned Plan Tier</Label>
                <Select value={plan} onValueChange={(val) => setPlan(val as string)}>
                  <SelectTrigger className="bg-background border-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-card border-border">
                    <SelectItem value="free">Free Trial</SelectItem>
                    <SelectItem value="pro">Pro Plan (₹999/mo)</SelectItem>
                    <SelectItem value="max">Max Plan (₹2,499/mo)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Button type="submit" className="w-full h-11 bg-primary font-semibold mt-2">
                Create Merchant Account
              </Button>
            </form>
          </Card>
        )}
      </div>
    </DevLayout>
  );
}
