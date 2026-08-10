"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  LayoutDashboard,
  Package,
  FolderOpen,
  ShoppingBag,
  Tag,
  Percent,
  MessageSquare,
  BarChart3,
  HelpCircle,
  ChevronLeft,
  ChevronRight,
  Store,
  Crown,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Toaster } from "@/components/ui/sonner";
import { Badge } from "@/components/ui/badge";

const navItems = [
  { label: "Home",            href: "/dashboard",                     icon: LayoutDashboard },
  { label: "My Products",     href: "/dashboard/products",            icon: Package },
  { label: "Categories",      href: "/dashboard/categories",          icon: FolderOpen },
  { label: "Orders",          href: "/dashboard/orders",              icon: ShoppingBag, badge: "3" },
  { label: "Promo Codes",     href: "/dashboard/promos",              icon: Tag,         planGated: "pro" as const },
  { label: "Discounts",       href: "/dashboard/discounts",           icon: Percent,     planGated: "pro" as const },
  { label: "Reach Customers", href: "/dashboard/reach",               icon: MessageSquare, planGated: "max" as const },
  { label: "Analytics",       href: "/dashboard/analytics",           icon: BarChart3 },
  { label: "Get Help",        href: "/dashboard/help",                icon: HelpCircle },
];

const MOCK_PLAN: string = "max"; // change to "free" or "pro" to test gating

const planColors = { free: "bg-muted text-muted-foreground", pro: "bg-primary/20 text-primary", max: "bg-warning/20 text-warning" };

interface TenantLayoutProps {
  children: React.ReactNode;
}

export function TenantLayout({ children }: TenantLayoutProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* ===== Sidebar (desktop) ===== */}
      <aside
        className={cn(
          "hidden md:flex flex-col border-r border-border bg-sidebar transition-all duration-300 shrink-0",
          collapsed ? "w-16" : "w-60"
        )}
      >
        {/* Logo */}
        <div className={cn("flex items-center gap-3 px-4 py-4 border-b border-border", collapsed && "justify-center px-0")}>
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shrink-0">
            <Store size={16} className="text-primary-foreground" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="text-sm font-bold text-sidebar-foreground truncate">Sharma Bazaar</p>
              <div className="flex items-center gap-1 mt-0.5">
                <Crown size={10} className="text-warning" />
                <span className={cn("text-[10px] font-semibold px-1.5 py-0.5 rounded-full capitalize", planColors[MOCK_PLAN as keyof typeof planColors])}>
                  {MOCK_PLAN}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Nav items */}
        <nav className="flex-1 px-2 py-3 space-y-0.5 overflow-y-auto" role="navigation" aria-label="Main navigation">
          {navItems.map(({ label, href, icon: Icon, badge, planGated }) => {
            const isActive = pathname.startsWith(href);
            const isLocked = planGated && (
              (planGated === "pro" && MOCK_PLAN === "free") ||
              (planGated === "max" && MOCK_PLAN !== "max")
            );

            return (
              <Link
                key={href}
                href={isLocked ? "/dashboard/upgrade" : href}
                title={collapsed ? label : undefined}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 cursor-pointer group relative",
                  isActive
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                  collapsed && "justify-center px-2",
                  isLocked && "opacity-60"
                )}
                aria-current={isActive ? "page" : undefined}
              >
                <Icon size={18} className="shrink-0" />
                {!collapsed && (
                  <>
                    <span className="flex-1 truncate">{label}</span>
                    {badge && !isLocked && (
                      <Badge className="text-[10px] px-1.5 py-0 bg-destructive text-destructive-foreground">
                        {badge}
                      </Badge>
                    )}
                    {isLocked && (
                      <span className="text-[10px] bg-muted text-muted-foreground px-1.5 py-0.5 rounded-full">
                        {planGated === "pro" ? "Pro" : "Max"}
                      </span>
                    )}
                  </>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Collapse toggle */}
        <button
          onClick={() => setCollapsed((c) => !c)}
          className="flex items-center justify-center p-3 border-t border-border text-sidebar-foreground hover:bg-sidebar-accent transition-colors cursor-pointer"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          {!collapsed && <span className="ml-2 text-xs">Collapse</span>}
        </button>
      </aside>

      {/* ===== Main content ===== */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <main
          id="main-content"
          className="flex-1 overflow-y-auto p-4 md:p-6 pb-20 md:pb-6"
          role="main"
        >
          {children}
        </main>
      </div>

      {/* ===== Bottom nav (mobile) ===== */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-50 bg-sidebar border-t border-border md:hidden pb-safe"
        role="navigation"
        aria-label="Mobile navigation"
      >
        <div className="flex items-stretch h-14">
          {navItems.slice(0, 5).map(({ label, href, icon: Icon, badge }) => {
            const isActive = pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex-1 flex flex-col items-center justify-center gap-0.5 text-[9px] font-medium transition-colors relative min-h-[44px] cursor-pointer",
                  isActive ? "text-primary" : "text-muted-foreground"
                )}
                aria-current={isActive ? "page" : undefined}
              >
                <span className="relative">
                  <Icon size={20} strokeWidth={isActive ? 2.5 : 2} />
                  {badge && (
                    <span className="absolute -top-1 -right-1.5 bg-destructive text-[8px] text-white w-3.5 h-3.5 rounded-full flex items-center justify-center">
                      {badge}
                    </span>
                  )}
                </span>
                <span className="truncate max-w-[48px]">{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      <Toaster position="top-center" />
    </div>
  );
}
