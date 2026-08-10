"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  LayoutDashboard,
  MessageSquareCode,
  Users,
  UserPlus,
  Lock,
  BarChart3,
  User,
  ChevronLeft,
  ChevronRight,
  Terminal,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Toaster } from "@/components/ui/sonner";
import { Badge } from "@/components/ui/badge";

const navItems = [
  { label: "Overview",           href: "/dashboard",                     icon: LayoutDashboard },
  { label: "WhatsApp Templates", href: "/dashboard/templates",           icon: MessageSquareCode, badge: "4" },
  { label: "Tenants",            href: "/dashboard/tenants",             icon: Users },
  { label: "Onboard New",        href: "/dashboard/tenants/onboard",     icon: UserPlus },
  { label: "Payment Locks",      href: "/dashboard/payment-locks",       icon: Lock, badge: "1" },
  { label: "Platform Analytics", href: "/dashboard/analytics font-sans",  icon: BarChart3 },
];

export function DevLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Sidebar */}
      <aside
        className={cn(
          "hidden md:flex flex-col border-r border-border bg-sidebar transition-all duration-300 shrink-0",
          collapsed ? "w-16" : "w-60"
        )}
      >
        <div className={cn("flex items-center gap-3 px-4 py-4 border-b border-border", collapsed && "justify-center px-0")}>
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shrink-0">
            <Terminal size={16} className="text-primary-foreground" />
          </div>
          {!collapsed && (
            <div>
              <p className="text-sm font-bold text-sidebar-foreground">Developer Portal</p>
              <p className="text-[10px] text-muted-foreground font-mono">v1.0.0 • Admin</p>
            </div>
          )}
        </div>

        <nav className="flex-1 px-2 py-3 space-y-0.5 overflow-y-auto">
          {navItems.map(({ label, href, icon: Icon, badge }) => {
            const isActive = pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition-all cursor-pointer",
                  isActive
                    ? "bg-primary text-primary-foreground font-semibold shadow-sm"
                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                  collapsed && "justify-center px-2"
                )}
              >
                <Icon size={16} className="shrink-0" />
                {!collapsed && (
                  <>
                    <span className="flex-1 truncate">{label}</span>
                    {badge && (
                      <Badge className="text-[9px] px-1.5 py-0 bg-primary/20 text-primary">
                        {badge}
                      </Badge>
                    )}
                  </>
                )}
              </Link>
            );
          })}
        </nav>

        <button
          onClick={() => setCollapsed((c) => !c)}
          className="flex items-center justify-center p-3 border-t border-border text-sidebar-foreground hover:bg-sidebar-accent transition-colors cursor-pointer"
        >
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          {!collapsed && <span className="ml-2 text-xs">Collapse</span>}
        </button>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <main className="flex-1 overflow-y-auto p-4 md:p-6 pb-20 md:pb-6">
          {children}
        </main>
      </div>

      {/* Mobile Nav */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-sidebar border-t border-border md:hidden pb-safe">
        <div className="flex items-stretch h-14">
          {navItems.slice(0, 5).map(({ label, href, icon: Icon }) => {
            const isActive = pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex-1 flex flex-col items-center justify-center gap-0.5 text-[9px] font-medium transition-colors cursor-pointer",
                  isActive ? "text-primary" : "text-muted-foreground"
                )}
              >
                <Icon size={18} />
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
