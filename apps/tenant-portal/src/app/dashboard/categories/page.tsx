"use client";

import { useState } from "react";
import { Plus, Trash2, FolderOpen, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { TenantLayout } from "@/components/layout/TenantLayout";
import { mockCategories } from "@open-seller/shared";
import type { ProductCategory } from "@open-seller/shared";
import { toast } from "sonner";

export default function CategoriesPage() {
  const [categories, setCategories] = useState<ProductCategory[]>(mockCategories);
  const [newCatName, setNewCatName] = useState("");
  const [deleteCat, setDeleteCat] = useState<ProductCategory | null>(null);

  const handleAddCategory = () => {
    if (!newCatName.trim()) return;
    const created: ProductCategory = {
      id: `cat-${Date.now()}`,
      name: newCatName.trim(),
      slug: newCatName.trim().toLowerCase().replace(/\s+/g, "-"),
      productCount: 0,
    };
    setCategories((prev) => [...prev, created]);
    setNewCatName("");
    toast.success(`Category "${created.name}" created!`);
  };

  const handleDeleteConfirm = () => {
    if (!deleteCat) return;
    if (deleteCat.productCount > 0) {
      toast.error(`Cannot delete category with ${deleteCat.productCount} products attached.`);
      setDeleteCat(null);
      return;
    }
    setCategories((prev) => prev.filter((c) => c.id !== deleteCat.id));
    toast.success(`Category "${deleteCat.name}" deleted.`);
    setDeleteCat(null);
  };

  return (
    <TenantLayout>
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-xl font-bold text-foreground">Category Management</h1>
          <p className="text-sm text-muted-foreground">Organize your products into catalog categories.</p>
        </div>
      </div>

      {/* Inline Add */}
      <Card className="bg-card border-border p-4 mb-6">
        <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
          Add New Category
        </h2>
        <div className="flex gap-2">
          <Input
            placeholder="e.g. Footwear, Accessories"
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            className="bg-background border-border flex-1"
            onKeyDown={(e) => e.key === "Enter" && handleAddCategory()}
          />
          <Button onClick={handleAddCategory} className="bg-primary gap-1.5 shrink-0">
            <Plus size={16} />
            Add
          </Button>
        </div>
      </Card>

      {/* Category List */}
      <div className="space-y-2">
        <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
          Categories ({categories.length})
        </h2>
        {categories.map((cat) => (
          <div
            key={cat.id}
            className="flex items-center justify-between bg-card border border-border rounded-xl p-3"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary shrink-0">
                <FolderOpen size={18} />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">{cat.name}</p>
                <p className="text-xs text-muted-foreground font-mono">/{cat.slug}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Badge variant="secondary" className="text-xs gap-1">
                <Package size={12} />
                {cat.productCount} products
              </Badge>
              <button
                onClick={() => setDeleteCat(cat)}
                className="p-2 text-muted-foreground hover:text-destructive transition-colors cursor-pointer"
                aria-label={`Delete ${cat.name}`}
              >
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Guarded Delete Dialog */}
      <Dialog open={!!deleteCat} onOpenChange={() => setDeleteCat(null)}>
        <DialogContent className="bg-card border-border">
          <DialogHeader>
            <DialogTitle className="text-foreground">Delete Category?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Are you sure you want to delete <strong className="text-foreground">{deleteCat?.name}</strong>?
            {deleteCat && deleteCat.productCount > 0 && (
              <span className="block text-destructive font-medium mt-2">
                ⚠️ Warning: This category has {deleteCat.productCount} products linked to it.
              </span>
            )}
          </p>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setDeleteCat(null)}>
              Cancel
            </Button>
            <Button className="bg-destructive hover:bg-destructive/90" onClick={handleDeleteConfirm}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </TenantLayout>
  );
}
