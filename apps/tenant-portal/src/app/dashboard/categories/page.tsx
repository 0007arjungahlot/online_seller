"use client";

import { useState } from "react";
import { Plus, Trash2, FolderOpen, Package, Grid3X3, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { TenantLayout } from "@/components/layout/TenantLayout";
import { mockCategories } from "@open-seller/shared";
import type { ProductCategory } from "@open-seller/shared";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const CAT_COLORS = [
  "bg-blue-500/10 border-blue-500/20 text-blue-500",
  "bg-violet-500/10 border-violet-500/20 text-violet-500",
  "bg-emerald-500/10 border-emerald-500/20 text-emerald-500",
  "bg-amber-500/10 border-amber-500/20 text-amber-500",
  "bg-rose-500/10 border-rose-500/20 text-rose-500",
  "bg-cyan-500/10 border-cyan-500/20 text-cyan-500",
];

export default function CategoriesPage() {
  const [categories, setCategories] = useState<ProductCategory[]>(mockCategories);
  const [newCatName, setNewCatName] = useState("");
  const [deleteCat, setDeleteCat] = useState<ProductCategory | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const handleRefresh = () => { setRefreshing(true); setTimeout(() => setRefreshing(false), 1200); };

  const totalProducts = categories.reduce((a, c) => a + c.productCount, 0);

  const handleAdd = () => {
    if (!newCatName.trim()) return;
    const created: ProductCategory = {
      id: `cat-${Date.now()}`, name: newCatName.trim(),
      slug: newCatName.trim().toLowerCase().replace(/\s+/g, "-"), productCount: 0,
    };
    setCategories(prev => [...prev, created]);
    setNewCatName("");
    toast.success(`Category "${created.name}" created!`);
  };

  const handleDeleteConfirm = () => {
    if (!deleteCat) return;
    if (deleteCat.productCount > 0) {
      toast.error(`Cannot delete — ${deleteCat.productCount} products still linked`);
      setDeleteCat(null); return;
    }
    setCategories(prev => prev.filter(c => c.id !== deleteCat.id));
    toast.success(`Category "${deleteCat.name}" deleted`);
    setDeleteCat(null);
  };

  return (
    <TenantLayout>
      {/* Header */}
      <div className="mb-6 animate-fade-in-up flex items-start justify-between gap-4">
        <div>
          <h1 className="text-[1.25rem] font-bold text-foreground font-display flex items-center gap-2">
            <Grid3X3 size={20} className="text-primary" />Category Management
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">Organize your catalog into browsable sections.</p>
        </div>
        <button onClick={handleRefresh} disabled={refreshing}
          className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground bg-card border border-border rounded-lg px-3 py-2 transition-all hover:border-primary/40 cursor-pointer disabled:opacity-50 shrink-0"
          aria-label="Refresh categories">
          <RefreshCw size={13} className={refreshing ? "animate-spin" : ""} />
          {refreshing ? "Refreshing…" : "Refresh"}
        </button>
      </div>

      {refreshing ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[...Array(4)].map((_, i) => <div key={i} className="h-28 bg-muted/50 animate-pulse rounded-xl" />)}
        </div>
      ) : (<>
      {/* Summary */}
      <div className="grid grid-cols-2 gap-3 mb-5 animate-fade-in-up animate-delay-100">
        <div className="bg-card border border-border rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-foreground font-display">{categories.length}</p>
          <p className="text-xs text-muted-foreground mt-0.5 flex items-center justify-center gap-1"><FolderOpen size={11} />Total Categories</p>
        </div>
        <div className="bg-primary/8 border border-primary/15 rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-primary font-display">{totalProducts}</p>
          <p className="text-xs text-primary/70 mt-0.5 flex items-center justify-center gap-1"><Package size={11} />Total Products</p>
        </div>
      </div>

      {/* Add inline */}
      <div className="bg-card border border-border rounded-xl p-4 mb-5 animate-fade-in-up animate-delay-150">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Add New Category</p>
        <div className="flex gap-2">
          <Input placeholder="e.g. Footwear, Accessories, Stationery"
            value={newCatName} onChange={e => setNewCatName(e.target.value)}
            onKeyDown={e => e.key === "Enter" && handleAdd()}
            className="bg-background border-border flex-1" />
          <Button onClick={handleAdd} className="bg-primary gap-1.5 shrink-0"><Plus size={15} />Add</Button>
        </div>
      </div>

      {/* Category grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {categories.map((cat, i) => {
          const colorCls = CAT_COLORS[i % CAT_COLORS.length];
          const pct = totalProducts > 0 ? Math.round((cat.productCount / totalProducts) * 100) : 0;
          return (
            <div key={cat.id} className={cn("bg-card border border-border rounded-xl p-4 hover:border-primary/40 transition-all group animate-fade-in-up", `animate-delay-${Math.min(i * 50 + 150, 500)}`)}>
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className={cn("w-10 h-10 rounded-xl border flex items-center justify-center shrink-0", colorCls)}>
                    <FolderOpen size={18} />
                  </div>
                  <div>
                    <p className="font-semibold text-foreground text-sm">{cat.name}</p>
                    <p className="text-[0.625rem] text-muted-foreground font-mono">/{cat.slug}</p>
                  </div>
                </div>
                <button onClick={() => setDeleteCat(cat)}
                  className="opacity-0 group-hover:opacity-100 p-1.5 text-muted-foreground hover:text-destructive transition-all cursor-pointer rounded-md hover:bg-destructive/8"
                  aria-label={`Delete ${cat.name}`}>
                  <Trash2 size={14} />
                </button>
              </div>

              {/* Progress bar */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground flex items-center gap-1"><Package size={10} />{cat.productCount} products</span>
                  <span className="text-muted-foreground">{pct}% of catalog</span>
                </div>
                <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                  <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, background: colorCls.includes("blue") ? "#3b82f6" : colorCls.includes("violet") ? "#8b5cf6" : colorCls.includes("emerald") ? "#10b981" : colorCls.includes("amber") ? "#f59e0b" : colorCls.includes("rose") ? "#f43f5e" : "#06b6d4" }} />
                </div>
                </div>
            </div>
          );
        })}
      </div>

      {/* Delete dialog */}
      <Dialog open={!!deleteCat} onOpenChange={() => setDeleteCat(null)}>
        <DialogContent className="bg-card border-border">
          <DialogHeader><DialogTitle className="text-foreground font-display">Delete Category?</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">
            Delete <strong className="text-foreground">{deleteCat?.name}</strong>?
            {deleteCat && deleteCat.productCount > 0 && (
              <span className="block text-destructive font-medium mt-2 text-xs">⚠ {deleteCat.productCount} products are linked — unassign them first.</span>
            )}
          </p>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setDeleteCat(null)}>Cancel</Button>
            <Button className="bg-destructive hover:bg-destructive/90 text-destructive-foreground" onClick={handleDeleteConfirm}>Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      </>)}
    </TenantLayout>
  );
}
