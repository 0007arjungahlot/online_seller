"use client";

import { useState } from "react";
import Link from "next/link";
import { Search, Plus, Check, Sparkles, Clock } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { StoreLayout } from "@/components/layout/StoreLayout";
import { mockProducts, mockCategories } from "@open-seller/shared";
import { toast } from "sonner";

export default function Home() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [addedItems, setAddedItems] = useState<Record<string, boolean>>({});

  const filteredProducts = mockProducts.filter((product) => {
    const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory ? product.categoryId === selectedCategory : true;
    return matchesSearch && matchesCategory;
  });

  const handleAddToCart = (productId: string, name: string) => {
    setAddedItems((prev) => ({ ...prev, [productId]: true }));
    toast.success(`Added ${name} to your cart!`, {
      description: "Tap the cart icon below to view your items.",
    });
    setTimeout(() => {
      setAddedItems((prev) => ({ ...prev, [productId]: false }));
    }, 2000);
  };

  return (
    <StoreLayout>
      <div className="space-y-4 px-4 pt-3 pb-6">
        {/* Search Bar */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
          <Input
            placeholder="Search products..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-11 bg-card rounded-xl border-border text-sm"
          />
        </div>

        {/* Promo Hero Banner */}
        <div className="bg-gradient-to-r from-orange-500 via-amber-500 to-primary rounded-2xl p-4 text-white shadow-md relative overflow-hidden">
          <div className="relative z-10 space-y-1">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold bg-white/20 px-2.5 py-0.5 rounded-full uppercase tracking-wider">
              <Sparkles size={12} /> Festive Sale Live
            </span>
            <h2 className="text-lg font-extrabold leading-tight">Get Up to 40% OFF</h2>
            <p className="text-xs text-white/90">Free shipping on orders above ₹499 via WhatsApp</p>
          </div>
          <div className="absolute -right-4 -bottom-4 w-28 h-28 bg-white/10 rounded-full blur-xl pointer-events-none" />
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          <button
            onClick={() => setSelectedCategory(null)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
              selectedCategory === null
                ? "bg-primary text-primary-foreground shadow-sm"
                : "bg-card border border-border text-muted-foreground hover:text-foreground"
            }`}
          >
            All Products
          </button>
          {mockCategories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                selectedCategory === cat.id
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-card border border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Product Grid */}
        <div className="grid grid-cols-2 gap-3 pt-1">
          {filteredProducts.length === 0 ? (
            <div className="col-span-2 text-center py-12 text-muted-foreground space-y-2">
              <p className="text-sm font-medium">No products found</p>
              <p className="text-xs">Try searching for something else or clearing filters.</p>
            </div>
          ) : (
            filteredProducts.map((product) => {
              const currentPrice = product.discountedPrice ?? product.price;
              const discountPct = product.discountedPrice
                ? Math.round(((product.price - product.discountedPrice) / product.price) * 100)
                : 0;
              const isAdded = addedItems[product.id];

              return (
                <div
                  key={product.id}
                  className="bg-card rounded-2xl border border-border overflow-hidden flex flex-col justify-between shadow-sm hover:shadow-md transition-shadow group relative"
                >
                  {/* Image & Badges */}
                  <div className="relative aspect-square bg-muted/30 overflow-hidden">
                    <img
                      src={product.images[0] || "/placeholder.jpg"}
                      alt={product.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />

                    {/* Stock Badges */}
                    {product.isSoldOut ? (
                      <Badge className="absolute top-2 left-2 bg-destructive text-destructive-foreground text-[10px] font-bold">
                        Sold Out
                      </Badge>
                    ) : product.isLimitedTime ? (
                      <Badge className="absolute top-2 left-2 bg-amber-500 text-white text-[10px] font-bold flex items-center gap-1 animate-pulse">
                        <Clock size={10} /> Limited Time
                      </Badge>
                    ) : discountPct > 0 ? (
                      <Badge className="absolute top-2 left-2 bg-emerald-600 text-white text-[10px] font-bold">
                        {discountPct}% OFF
                      </Badge>
                    ) : null}
                  </div>

                  {/* Content */}
                  <div className="p-3 flex-1 flex flex-col justify-between space-y-2">
                    <div>
                      <h3 className="text-xs font-semibold text-foreground line-clamp-2 leading-snug">
                        {product.name}
                      </h3>
                      <div className="flex items-baseline gap-1.5 mt-1">
                        <span className="text-sm font-bold text-primary">
                          ₹{currentPrice.toLocaleString("en-IN")}
                        </span>
                        {product.discountedPrice && product.price > product.discountedPrice && (
                          <span className="text-[11px] text-muted-foreground line-through">
                            ₹{product.price.toLocaleString("en-IN")}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Add to Cart CTA */}
                    <Button
                      size="sm"
                      disabled={product.isSoldOut}
                      onClick={() => handleAddToCart(product.id, product.name)}
                      className={`w-full h-8 text-xs font-semibold rounded-xl transition-all ${
                        isAdded
                          ? "bg-emerald-600 text-white hover:bg-emerald-700"
                          : "bg-primary text-primary-foreground hover:bg-primary/90"
                      }`}
                    >
                      {isAdded ? (
                        <span className="flex items-center gap-1">
                          <Check size={14} /> Added
                        </span>
                      ) : product.isSoldOut ? (
                        "Sold Out"
                      ) : (
                        <span className="flex items-center gap-1">
                          <Plus size={14} /> Add to Cart
                        </span>
                      )}
                    </Button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Social Links Block */}
        <div className="pt-4 border-t border-border mt-6">
          <p className="text-xs font-semibold text-muted-foreground mb-2 text-center">
            Follow Us On Social Media
          </p>
          <div className="flex items-center justify-center gap-3">
            <a
              href="https://youtube.com"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-red-500/10 text-red-600 text-xs font-semibold border border-red-500/20 hover:bg-red-500/20 transition-colors"
            >
              <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
              </svg>
              YouTube
            </a>
            <a
              href="https://instagram.com"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-pink-500/10 text-pink-600 text-xs font-semibold border border-pink-500/20 hover:bg-pink-500/20 transition-colors"
            >
              <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
              </svg>
              Instagram
            </a>
            <a
              href="https://facebook.com"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-blue-500/10 text-blue-600 text-xs font-semibold border border-blue-500/20 hover:bg-blue-500/20 transition-colors"
            >
              <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
              </svg>
              Facebook
            </a>
          </div>
        </div>
      </div>
    </StoreLayout>
  );
}
