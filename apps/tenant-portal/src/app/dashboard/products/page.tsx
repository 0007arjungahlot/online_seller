"use client";

import { useState } from "react";
import { Plus, Search, ImagePlus, Loader2, X, Package, Tag, RefreshCw } from "lucide-react";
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
  if (p.isSoldOut)            return { label: "Sold Out",    cls: "bg-destructive/10 text-destructive border-destructive/20" };
  if (p.isOutOfStock)         return { label: "Out of Stock", cls: "bg-muted text-muted-foreground border-border" };
  if (p.stockStatus === "limited") return { label: "Limited",   cls: "bg-warning/10 text-warning border-warning/20" };
  return { label: "In Stock", cls: "bg-accent/10 text-accent border-accent/20" };
};

function ProductRow({ product }: { product: Product }) {
  const [soldOut, setSoldOut] = useState(product.isSoldOut);
  const [oos, setOos]       = useState(product.isOutOfStock);
  const badge = stockBadge({ ...product, isSoldOut: soldOut, isOutOfStock: oos });
  const price = product.discountedPrice ?? product.price;
  const hasDiscount = product.discountedPrice && product.discountedPrice < product.price;
  const catName = mockCategories.find(c => c.id === product.categoryId)?.name ?? "—";

  return (
    <div className="flex items-center gap-3 bg-card border border-border rounded-xl p-3 hover:border-primary/30 transition-colors group">
      {/* Thumb */}
      <div className="w-14 h-14 rounded-lg bg-muted overflow-hidden shrink-0 border border-border/50">
        {product.images[0] ? (
          <img src={product.images[0]} alt={product.name} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground/40"><Package size={18} /></div>
        )}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-foreground truncate">{product.name}</p>
        <div className="flex items-center gap-2 mt-1 flex-wrap">
          <span className="text-sm font-bold text-primary">₹{price.toLocaleString("en-IN")}</span>
          {hasDiscount && <span className="text-xs text-muted-foreground line-through">₹{product.price.toLocaleString("en-IN")}</span>}
          <Badge className={cn("text-[0.5625rem] py-0 px-1.5 border", badge.cls)}>{badge.label}</Badge>
          {product.isLimitedTime && <Badge className="text-[0.5625rem] py-0 px-1.5 bg-warning/10 text-warning border-warning/20 border">⏰ Limited</Badge>}
          <span className="text-[0.5625rem] text-muted-foreground bg-muted px-1.5 py-0.5 rounded">{catName}</span>
        </div>
      </div>

      {/* Toggles */}
      <div className="flex flex-col gap-2 items-end shrink-0">
        <label className="flex items-center gap-1.5 cursor-pointer" onClick={e => e.stopPropagation()}>
          <span className="text-[0.5625rem] text-muted-foreground">Sold out</span>
          <Switch checked={soldOut} onCheckedChange={v => { setSoldOut(v); toast.success(v ? "Marked sold out" : "Back to available"); }} className="scale-75" aria-label="Sold out toggle" />
        </label>
        <label className="flex items-center gap-1.5 cursor-pointer" onClick={e => e.stopPropagation()}>
          <span className="text-[0.5625rem] text-muted-foreground">Hidden</span>
          <Switch checked={oos} onCheckedChange={v => { setOos(v); toast.success(v ? "Hidden from store" : "Visible in store"); }} className="scale-75" aria-label="Out of stock toggle" />
        </label>
      </div>
    </div>
  );
}

function QuickAddDrawer() {
  const [open, setOpen] = useState(false);
  const [imgPreview, setImgPreview] = useState<string | null>(null);
  const [imgInfo, setImgInfo] = useState<string | null>(null);
  const [converting, setConverting] = useState(false);
  const [formData, setFormData] = useState({ name: "", category: "", price: "", discountedPrice: "", description: "" });

  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!isValidImageFile(file)) { toast.error("Please select an image file"); return; }
    setConverting(true);
    try {
      const result = await convertToWebp(file, 0.85);
      setImgPreview(result.webpDataUrl);
      setImgInfo(`WEBP · ${formatFileSize(result.originalSize)} → ${formatFileSize(result.convertedSize)}`);
      toast.success("Converted to WEBP ✓");
    } catch { toast.error("Conversion failed"); } finally { setConverting(false); }
  };

  const handleSubmit = () => {
    if (!formData.name || !formData.price) { toast.error("Name and price required"); return; }
    toast.success("Product added!", { description: formData.name });
    setOpen(false);
    setFormData({ name: "", category: "", price: "", discountedPrice: "", description: "" });
    setImgPreview(null); setImgInfo(null);
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger render={<Button className="gap-2 bg-primary shrink-0" />}><Plus size={16} />Add Product</SheetTrigger>
      <SheetContent side="right" className="w-full sm:w-[30rem] bg-card border-border overflow-y-auto">
        <SheetHeader className="mb-5">
          <SheetTitle className="text-foreground font-display">Add New Product</SheetTitle>
        </SheetHeader>
        <div className="space-y-4">
          {/* Image */}
          <div>
            <Label className="text-xs text-muted-foreground mb-2 block">Product Image</Label>
            <label htmlFor="product-image"
              className={cn("flex flex-col items-center justify-center w-full h-36 rounded-xl border-2 border-dashed cursor-pointer transition-colors",
                imgPreview ? "border-accent" : "border-border hover:border-primary")}>
              {converting ? (
                <div className="flex flex-col items-center gap-2 text-muted-foreground">
                  <Loader2 size={24} className="animate-spin text-primary" /><span className="text-xs">Converting to WEBP…</span>
                </div>
              ) : imgPreview ? (
                <div className="relative w-full h-full">
                  <img src={imgPreview} alt="Preview" className="w-full h-full object-cover rounded-xl" />
                  <button type="button" onClick={e => { e.preventDefault(); setImgPreview(null); setImgInfo(null); }}
                    className="absolute top-2 right-2 bg-black/60 text-white rounded-full p-1 cursor-pointer"><X size={12} /></button>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2 text-muted-foreground">
                  <ImagePlus size={22} /><span className="text-xs text-center">Click to upload<br />(auto-converts to WEBP)</span>
                </div>
              )}
              <input id="product-image" type="file" accept="image/*" className="sr-only" onChange={handleImageSelect} />
            </label>
            {imgInfo && <p className="text-[0.625rem] text-accent mt-1">✓ {imgInfo}</p>}
          </div>

          {[
            { key: "name", label: "Product Name", placeholder: "e.g. Wireless Earbuds" },
            { key: "price", label: "MRP (₹)", placeholder: "e.g. 1999", type: "number" },
            { key: "discountedPrice", label: "Sale Price (₹) — optional", placeholder: "e.g. 1499", type: "number" },
          ].map(({ key, label, placeholder, type }) => (
            <div key={key}>
              <Label htmlFor={key} className="text-xs text-muted-foreground mb-1.5 block">{label}</Label>
              <Input id={key} type={type || "text"} placeholder={placeholder}
                value={formData[key as keyof typeof formData]}
                onChange={e => setFormData(p => ({ ...p, [key]: e.target.value }))}
                className="bg-background border-border" />
            </div>
          ))}

          <div>
            <Label className="text-xs text-muted-foreground mb-1.5 block">Category</Label>
            <Select onValueChange={(v: string | null) => setFormData(p => ({ ...p, category: v ?? p.category }))}>
              <SelectTrigger className="bg-background border-border"><SelectValue placeholder="Select category" /></SelectTrigger>
              <SelectContent className="bg-card border-border">
                {mockCategories.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-xs text-muted-foreground mb-1.5 block">Description</Label>
            <Textarea placeholder="Describe your product…" value={formData.description}
              onChange={e => setFormData(p => ({ ...p, description: e.target.value }))}
              className="bg-background border-border resize-none h-24" />
          </div>

          <Button className="w-full h-11 bg-primary font-semibold mt-2" onClick={handleSubmit}>Save Product</Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

export default function ProductsPage() {
  const [search, setSearch] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const handleRefresh = () => { setRefreshing(true); setTimeout(() => setRefreshing(false), 1200); };
  const filtered = mockProducts.filter(p => !search || p.name.toLowerCase().includes(search.toLowerCase()));
  const inStock = mockProducts.filter(p => !p.isSoldOut && !p.isOutOfStock).length;

  return (
    <TenantLayout>
      {/* Header */}
      <div className="flex items-center justify-between mb-5 animate-fade-in-up">
        <div>
          <h1 className="text-[1.25rem] font-bold text-foreground font-display flex items-center gap-2"><Package size={20} className="text-primary" />My Products</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{mockProducts.length} products · {inStock} in stock</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={handleRefresh} disabled={refreshing}
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground bg-card border border-border rounded-lg px-3 py-2 transition-all hover:border-primary/40 cursor-pointer disabled:opacity-50"
            aria-label="Refresh products">
            <RefreshCw size={13} className={refreshing ? "animate-spin" : ""} />
            {refreshing ? "Refreshing…" : "Refresh"}
          </button>
          <QuickAddDrawer />
        </div>
      </div>

      {refreshing ? (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-3">
            {[...Array(3)].map((_,i) => <div key={i} className="h-16 bg-muted/50 animate-pulse rounded-xl" />)}
          </div>
          {[...Array(5)].map((_,i) => <div key={i} className="h-16 bg-muted/40 animate-pulse rounded-xl" />)}
        </div>
      ) : (<>
      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 mb-5 animate-fade-in-up animate-delay-100">
        <div className="bg-card border border-border rounded-xl p-3 text-center">
          <p className="text-xl font-bold text-foreground font-display">{mockProducts.length}</p>
          <p className="text-[0.625rem] text-muted-foreground mt-0.5 flex items-center justify-center gap-1"><Package size={9} />Total</p>
        </div>
        <div className="bg-accent/8 border border-accent/15 rounded-xl p-3 text-center">
          <p className="text-xl font-bold text-accent font-display">{inStock}</p>
          <p className="text-[0.625rem] text-accent/70 mt-0.5">In Stock</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-3 text-center">
          <p className="text-xl font-bold text-warning font-display">{mockProducts.filter(p => p.isLimitedTime).length}</p>
          <p className="text-[0.625rem] text-muted-foreground mt-0.5">Limited Time</p>
        </div>
      </div>

      {/* Search */}
      <div className="relative mb-4 animate-fade-in-up animate-delay-150">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder="Search products…" value={search} onChange={e => setSearch(e.target.value)} className="pl-9 bg-card border-border" />
      </div>

      {/* Product list */}
      <div className="space-y-2">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center py-20 text-muted-foreground animate-fade-in-up">
            <Package size={36} className="mb-3 opacity-30" /><p className="font-semibold text-foreground">No products found</p>
          </div>
        ) : filtered.map((p, i) => (
          <div key={p.id} className={cn("animate-fade-in-up", `animate-delay-${Math.min(i * 50 + 150, 500)}`)}>
            <ProductRow product={p} />
          </div>
        ))}
      </div>
      </>)}
    </TenantLayout>
  );
}
