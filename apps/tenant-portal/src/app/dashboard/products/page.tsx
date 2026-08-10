"use client";

import { useState } from "react";
import { Plus, Search, ImagePlus, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { TenantLayout } from "@/components/layout/TenantLayout";
import { mockProducts, mockCategories } from "@open-seller/shared";
import type { Product } from "@open-seller/shared";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { convertToWebp, isValidImageFile, formatFileSize } from "@open-seller/shared";

const stockBadge = (p: Product) => {
  if (p.isSoldOut) return { label: "Sold Out", class: "bg-destructive/10 text-destructive" };
  if (p.isOutOfStock) return { label: "Out of Stock", class: "bg-muted text-muted-foreground" };
  if (p.stockStatus === "limited") return { label: "Limited", class: "bg-warning/10 text-warning" };
  return { label: "In Stock", class: "bg-accent/10 text-accent" };
};

function ProductRow({ product }: { product: Product }) {
  const [soldOut, setSoldOut] = useState(product.isSoldOut);
  const [outOfStock, setOutOfStock] = useState(product.isOutOfStock);
  const badge = stockBadge({ ...product, isSoldOut: soldOut, isOutOfStock: outOfStock });

  return (
    <div className="flex items-center gap-3 bg-card border border-border rounded-xl p-3">
      <div className="w-12 h-12 rounded-lg bg-muted overflow-hidden shrink-0 relative">
        <div className="w-full h-full bg-gradient-to-br from-muted to-muted-foreground/20 flex items-center justify-center text-xs text-muted-foreground">
          IMG
        </div>
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-foreground truncate">{product.name}</p>
        <div className="flex items-center gap-2 mt-0.5">
          <span className="text-xs font-bold text-primary">
            ₹{(product.discountedPrice ?? product.price).toLocaleString("en-IN")}
          </span>
          <Badge className={cn("text-[10px] py-0 px-1.5", badge.class)}>{badge.label}</Badge>
          {product.isLimitedTime && (
            <Badge className="text-[10px] py-0 px-1.5 bg-warning/10 text-warning">⏰ Limited</Badge>
          )}
        </div>
      </div>
      <div className="flex flex-col gap-2 items-end shrink-0">
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] text-muted-foreground">Sold out</span>
          <Switch
            checked={soldOut}
            onCheckedChange={(v) => {
              setSoldOut(v);
              toast.success(v ? "Marked as Sold Out" : "Marked as Available");
            }}
            className="scale-75"
            aria-label="Toggle sold out"
          />
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] text-muted-foreground">Out of stock</span>
          <Switch
            checked={outOfStock}
            onCheckedChange={(v) => {
              setOutOfStock(v);
              toast.success(v ? "Hidden from store" : "Visible in store");
            }}
            className="scale-75"
            aria-label="Toggle out of stock"
          />
        </div>
      </div>
    </div>
  );
}

function QuickAddDrawer() {
  const [open, setOpen] = useState(false);
  const [imgPreview, setImgPreview] = useState<string | null>(null);
  const [imgInfo, setImgInfo] = useState<string | null>(null);
  const [converting, setConverting] = useState(false);
  const [formData, setFormData] = useState({ name: "", category: "", price: "", description: "" });

  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!isValidImageFile(file)) { toast.error("Please select an image file"); return; }

    setConverting(true);
    try {
      const result = await convertToWebp(file, 0.85);
      setImgPreview(result.webpDataUrl);
      setImgInfo(
        `Converted to WEBP · ${formatFileSize(result.originalSize)} → ${formatFileSize(result.convertedSize)}`
      );
      toast.success("Image converted to WEBP ✓");
    } catch {
      toast.error("Image conversion failed.");
    } finally {
      setConverting(false);
    }
  };

  const handleSubmit = () => {
    if (!formData.name || !formData.price) {
      toast.error("Name and price are required.");
      return;
    }
    toast.success("Product added!", { description: formData.name });
    setOpen(false);
    setFormData({ name: "", category: "", price: "", description: "" });
    setImgPreview(null);
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger render={<Button className="gap-2 bg-primary" />}>
          <Plus size={16} />
          Add Product
      </SheetTrigger>
      <SheetContent side="right" className="w-full sm:w-[480px] bg-card border-border overflow-y-auto">
        <SheetHeader className="mb-6">
          <SheetTitle className="text-foreground">Add New Product</SheetTitle>
        </SheetHeader>
        <div className="space-y-4">
          {/* Image Upload */}
          <div>
            <Label className="text-xs text-muted-foreground mb-2">Product Image</Label>
            <label
              htmlFor="product-image"
              className={cn(
                "flex flex-col items-center justify-center w-full h-36 rounded-xl border-2 border-dashed cursor-pointer transition-colors",
                imgPreview ? "border-accent" : "border-border hover:border-primary"
              )}
            >
              {converting ? (
                <div className="flex flex-col items-center gap-2 text-muted-foreground">
                  <Loader2 size={24} className="animate-spin text-primary" />
                  <span className="text-xs">Converting to WEBP…</span>
                </div>
              ) : imgPreview ? (
                <div className="relative w-full h-full">
                  <img src={imgPreview} alt="Preview" className="w-full h-full object-cover rounded-xl" />
                  <button
                    type="button"
                    onClick={(e) => { e.preventDefault(); setImgPreview(null); setImgInfo(null); }}
                    className="absolute top-2 right-2 bg-black/50 text-white rounded-full p-1 cursor-pointer"
                  >
                    <X size={12} />
                  </button>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2 text-muted-foreground">
                  <ImagePlus size={24} />
                  <span className="text-xs text-center">Click to upload<br />(auto-converts to WEBP)</span>
                </div>
              )}
              <input
                id="product-image"
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={handleImageSelect}
              />
            </label>
            {imgInfo && <p className="text-[10px] text-accent mt-1">✓ {imgInfo}</p>}
          </div>

          {[
            { key: "name", label: "Product Name", placeholder: "e.g. Wireless Earbuds" },
            { key: "price", label: "Price (₹)", placeholder: "e.g. 1999", type: "number" },
          ].map(({ key, label, placeholder, type }) => (
            <div key={key}>
              <Label htmlFor={key} className="text-xs text-muted-foreground mb-1.5">{label}</Label>
              <Input
                id={key}
                type={type || "text"}
                placeholder={placeholder}
                value={formData[key as keyof typeof formData]}
                onChange={(e) => setFormData((p) => ({ ...p, [key]: e.target.value }))}
                className="bg-background border-border"
              />
            </div>
          ))}

          <div>
            <Label className="text-xs text-muted-foreground mb-1.5">Category</Label>
            <Select onValueChange={(v) => setFormData((p) => ({ ...p, category: v as string }))}>
              <SelectTrigger className="bg-background border-border">
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent className="bg-card border-border">
                {mockCategories.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-xs text-muted-foreground mb-1.5">Description</Label>
            <Textarea
              placeholder="Describe your product…"
              value={formData.description}
              onChange={(e) => setFormData((p) => ({ ...p, description: e.target.value }))}
              className="bg-background border-border resize-none h-24"
            />
          </div>

          <Button className="w-full h-11 bg-primary font-semibold mt-2" onClick={handleSubmit}>
            Save Product
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

export default function ProductsPage() {
  const [search, setSearch] = useState("");
  const filtered = mockProducts.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <TenantLayout>
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-xl font-bold text-foreground">My Products</h1>
        <QuickAddDrawer />
      </div>

      <div className="relative mb-4">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search products…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9 bg-card border-border"
        />
      </div>

      <div className="space-y-2">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center py-16 text-center text-muted-foreground">
            <p className="font-medium">No products found</p>
          </div>
        ) : (
          filtered.map((p) => <ProductRow key={p.id} product={p} />)
        )}
      </div>
    </TenantLayout>
  );
}
