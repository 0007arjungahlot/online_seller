"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, ShoppingBag, Package, Coins, Store } from "lucide-react";
import { cn } from "@/lib/utils";
import { Toaster } from "@/components/ui/sonner";

interface StoreLayoutProps {
  children: React.ReactNode;
}

const navItems = [
  { label: "Home", href: "/", icon: Home },
  { label: "Cart", href: "/cart", icon: ShoppingBag, badge: "2" },
  { label: "Orders", href: "/orders", icon: Package },
  { label: "Wallet", href: "/wallet", icon: Coins },
];

export function StoreLayout({ children }: StoreLayoutProps) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col items-center">
      {/* Mobile Frame Container */}
      <div className="w-full max-w-md min-h-screen bg-card shadow-2xl flex flex-col relative border-x border-border/40">
        {/* Sticky Header */}
        <header className="sticky top-0 z-40 bg-card/95 backdrop-blur border-b border-border px-4 py-3 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground font-bold shadow-sm">
              <Store size={18} />
            </div>
            <div>
              <h1 className="text-sm font-bold leading-none text-foreground">Sharma Bazaar</h1>
              <p className="text-[10px] text-muted-foreground mt-0.5">WhatsApp Verified Store</p>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/wallet"
              className="flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-primary/10 text-primary border border-primary/20 hover:bg-primary/20 transition-colors"
            >
              <Coins size={13} />
              <span>320</span>
            </Link>

            <Link
              href="/cart"
              className="relative p-2 rounded-full hover:bg-muted text-foreground transition-colors"
              aria-label="View Cart"
            >
              <ShoppingBag size={20} />
              <span className="absolute top-1 right-1 w-4 h-4 bg-primary text-primary-foreground text-[10px] font-bold rounded-full flex items-center justify-center">
                2
              </span>
            </Link>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 pb-20">{children}</main>

        {/* Fixed Bottom Navigation */}
        <nav
          className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-card/95 backdrop-blur border-t border-border z-50 pb-safe"
          aria-label="Bottom Navigation"
        >
          <div className="flex items-center justify-around h-16 px-2">
            {navItems.map(({ label, href, icon: Icon, badge }) => {
              const isActive = href === "/" ? pathname === "/" : pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={cn(
                    "flex flex-col items-center justify-center gap-1 w-16 py-1 text-[11px] font-medium transition-all rounded-xl cursor-pointer relative",
                    isActive
                      ? "text-primary font-bold"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <div className="relative">
                    <Icon size={20} strokeWidth={isActive ? 2.5 : 1.8} />
                    {badge && (
                      <span className="absolute -top-1.5 -right-2 bg-primary text-primary-foreground text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                        {badge}
                      </span>
                    )}
                  </div>
                  <span>{label}</span>
                  {isActive && (
                    <span className="absolute bottom-0 w-8 h-0.5 bg-primary rounded-full" />
                  )}
                </Link>
              );
            })}
          </div>
        </nav>
      </div>

      <Toaster position="top-center" />
    </div>
  );
}
