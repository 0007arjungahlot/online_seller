"use client";

import { useState } from "react";
import { Plus, Percent } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TenantLayout } from "@/components/layout/TenantLayout";
import { mockDiscounts } from "@open-seller/shared";
import type { Discount } from "@open-seller/shared";
import { toast } from "sonner";

export default function DiscountsPage() {
  const [discounts, setDiscounts] = useState<Discount[]>(mockDiscounts);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [name, setName] = useState("");
  const [val, setVal] = useState("");

  const handleCreate = () => {
    if (!name || !val) { toast.error("Name and discount value required"); return; }
    const created: Discount = {
      id: `disc-${Date.now()}`,
      tenantId: "tenant-1",
      name,
      type: "product_percentage",
      value: parseFloat(val),
      appliesTo: "all",
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    setDiscounts((prev) => [created, ...prev]);
    toast.success(`Discount "${created.name}" created!`);
    setDrawerOpen(false);
    setName(""); setVal("");
  };

  return (
    <TenantLayout>
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-xl font-bold text-foreground">Discounts & Sales</h1>
          <p className="text-sm text-muted-foreground">Manage store-wide and category auto-discounts.</p>
        </div>

        <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
          <SheetTrigger render={<Button className="bg-primary gap-1.5" />}>
            <Plus size={16} />
            Create Discount
          </SheetTrigger>
          <SheetContent side="right" className="w-full sm:w-[440px] bg-card border-border">
            <SheetHeader className="mb-5">
              <SheetTitle className="text-foreground">Create Discount Rule</SheetTitle>
            </SheetHeader>
            <div className="space-y-4">
              <div>
                <Label className="text-xs text-muted-foreground mb-1.5">Discount Name</Label>
                <Input
                  placeholder="e.g. Festival Special 15%"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="bg-background border-border"
                />
              </div>

              <div>
                <Label className="text-xs text-muted-foreground mb-1.5">Discount Percentage (%)</Label>
                <Input
                  type="number"
                  placeholder="e.g. 15"
                  value={val}
                  onChange={(e) => setVal(e.target.value)}
                  className="bg-background border-border"
                />
              </div>

              <Button className="w-full h-11 bg-primary font-semibold mt-2" onClick={handleCreate}>
                Save Discount
              </Button>
            </div>
          </SheetContent>
        </Sheet>
      </div>

      <div className="space-y-3">
        {discounts.map((d) => (
          <div key={d.id} className="bg-card border border-border rounded-xl p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center text-accent shrink-0">
                <Percent size={18} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-foreground text-sm">{d.name}</span>
                  <Badge className="text-[10px] bg-accent/20 text-accent">
                    {d.value}% OFF
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5 capitalize">
                  Applies to: {d.appliesTo}
                </p>
              </div>
            </div>

            <Switch
              checked={d.isActive}
              onCheckedChange={(val) => {
                setDiscounts((prev) => prev.map((item) => (item.id === d.id ? { ...item, isActive: val } : item)));
                toast.success(val ? `Activated "${d.name}"` : `Deactivated "${d.name}"`);
              }}
              aria-label="Toggle active"
            />
          </div>
        ))}
      </div>
    </TenantLayout>
  );
}
