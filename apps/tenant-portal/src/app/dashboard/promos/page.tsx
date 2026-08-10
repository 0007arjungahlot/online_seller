"use client";

import { useState } from "react";
import { Plus, Tag, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TenantLayout } from "@/components/layout/TenantLayout";
import { mockPromoCodes } from "@open-seller/shared";
import type { PromoCode } from "@open-seller/shared";
import { toast } from "sonner";

export default function PromoCodesPage() {
  const [promos, setPromos] = useState<PromoCode[]>(mockPromoCodes);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [code, setCode] = useState("");
  const [type, setType] = useState<"fixed" | "percentage">("fixed");
  const [val, setVal] = useState("");
  const [minOrder, setMinOrder] = useState("");

  const generateCode = () => {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let res = "PROMO";
    for (let i = 0; i < 4; i++) res += chars.charAt(Math.floor(Math.random() * chars.length));
    setCode(res);
  };

  const handleCreate = () => {
    if (!code || !val) { toast.error("Code and discount value required"); return; }
    const created: PromoCode = {
      id: `promo-${Date.now()}`,
      tenantId: "tenant-1",
      code: code.toUpperCase(),
      discountType: type,
      discountValue: parseFloat(val),
      minOrderValue: minOrder ? parseFloat(minOrder) : undefined,
      usedCount: 0,
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    setPromos((prev) => [created, ...prev]);
    toast.success(`Promo code ${created.code} created!`);
    setDrawerOpen(false);
    setCode(""); setVal(""); setMinOrder("");
  };

  return (
    <TenantLayout>
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-xl font-bold text-foreground">Promo Codes</h1>
          <p className="text-sm text-muted-foreground">Create discount coupon codes for checkout.</p>
        </div>

        <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
          <SheetTrigger render={<Button className="bg-primary gap-1.5" />}>
            <Plus size={16} />
            Create Code
          </SheetTrigger>
          <SheetContent side="right" className="w-full sm:w-[440px] bg-card border-border">
            <SheetHeader className="mb-5">
              <SheetTitle className="text-foreground">Create Promo Code</SheetTitle>
            </SheetHeader>
            <div className="space-y-4">
              <div>
                <Label className="text-xs text-muted-foreground mb-1.5">Code</Label>
                <div className="flex gap-2">
                  <Input
                    placeholder="e.g. SUMMER20"
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    className="bg-background border-border font-mono uppercase"
                  />
                  <Button variant="outline" onClick={generateCode} className="shrink-0 gap-1">
                    <RefreshCw size={14} />
                    Auto
                  </Button>
                </div>
              </div>

              <div>
                <Label className="text-xs text-muted-foreground mb-1.5">Discount Type</Label>
                <Select value={type} onValueChange={(v) => setType(v as any)}>
                  <SelectTrigger className="bg-background border-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-card border-border">
                    <SelectItem value="fixed">Fixed Amount (₹)</SelectItem>
                    <SelectItem value="percentage">Percentage (%)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs text-muted-foreground mb-1.5">
                  Value ({type === "fixed" ? "₹" : "%"})
                </Label>
                <Input
                  type="number"
                  placeholder={type === "fixed" ? "e.g. 200" : "e.g. 15"}
                  value={val}
                  onChange={(e) => setVal(e.target.value)}
                  className="bg-background border-border"
                />
              </div>

              <div>
                <Label className="text-xs text-muted-foreground mb-1.5">Min Order Value (₹ optional)</Label>
                <Input
                  type="number"
                  placeholder="e.g. 1000"
                  value={minOrder}
                  onChange={(e) => setMinOrder(e.target.value)}
                  className="bg-background border-border"
                />
              </div>

              <Button className="w-full h-11 bg-primary font-semibold mt-2" onClick={handleCreate}>
                Save Promo Code
              </Button>
            </div>
          </SheetContent>
        </Sheet>
      </div>

      <div className="space-y-3">
        {promos.map((p) => (
          <div key={p.id} className="bg-card border border-border rounded-xl p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary shrink-0">
                <Tag size={18} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-foreground text-sm">{p.code}</span>
                  <Badge className="text-[10px] bg-primary/20 text-primary">
                    {p.discountType === "fixed" ? `₹${p.discountValue} OFF` : `${p.discountValue}% OFF`}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Used {p.usedCount} times {p.minOrderValue ? `• Min order ₹${p.minOrderValue}` : ""}
                </p>
              </div>
            </div>

            <Switch
              checked={p.isActive}
              onCheckedChange={(val) => {
                setPromos((prev) => prev.map((item) => (item.id === p.id ? { ...item, isActive: val } : item)));
                toast.success(val ? `Activated ${p.code}` : `Deactivated ${p.code}`);
              }}
              aria-label="Toggle active"
            />
          </div>
        ))}
      </div>
    </TenantLayout>
  );
}
