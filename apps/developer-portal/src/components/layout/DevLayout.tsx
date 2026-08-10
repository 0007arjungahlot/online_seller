"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useFontSize } from "@/hooks/use-font-size";
import { useState } from "react";
import { useTheme } from "next-themes";
import {
  LayoutDashboard,
  MessageSquareCode,
  Users,
  UserPlus,
  Lock,
  BarChart3,
  Terminal,
  ChevronLeft,
  ChevronRight,
  Menu,
  Bell,
  Shield,
  Activity,
  Sun,
  Moon,
  LogOut,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Toaster } from "@/components/ui/sonner";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";

// ── Nav config ─────────────────────────────────────────────────────────────
const navGroups = [
  {
    label: "Platform",
    items: [
      { label: "Overview",           href: "/dashboard",                 icon: LayoutDashboard },
      { label: "Platform Analytics", href: "/dashboard/analytics",       icon: BarChart3 },
    ],
  },
  {
    label: "Management",
    items: [
      { label: "WhatsApp Templates", href: "/dashboard/templates",       icon: MessageSquareCode, badge: "4" },
      { label: "Tenants",            href: "/dashboard/tenants",         icon: Users },
      { label: "Onboard New",        href: "/dashboard/tenants/onboard", icon: UserPlus },
      { label: "Payment Locks",      href: "/dashboard/payment-locks",   icon: Lock, badge: "1", badgeVariant: "destructive" as const },
    ],
  },
];

// ── Nav item ───────────────────────────────────────────────────────────────
function NavItem({
  label, href, icon: Icon, badge, badgeVariant = "secondary", isActive, collapsed,
}: {
  label: string; href: string; icon: React.ElementType;
  badge?: string; badgeVariant?: "secondary" | "destructive";
  isActive: boolean; collapsed: boolean;
}) {
  return (
    <Link
      href={href}
      title={collapsed ? label : undefined}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "group flex items-center gap-3 rounded-lg px-3 py-2 text-[0.8125rem] font-medium transition-all duration-150 cursor-pointer relative",
        isActive
          ? "bg-primary/15 text-primary border border-primary/20"
          : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground",
        collapsed && "justify-center px-2"
      )}
    >
      {isActive && <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 rounded-full bg-primary" />}
      <Icon size={16} className={cn("shrink-0 transition-colors", isActive ? "text-primary" : "text-sidebar-foreground/50 group-hover:text-sidebar-foreground")} />
      {!collapsed && (
        <>
          <span className="flex-1 truncate">{label}</span>
          {badge && (
            <Badge variant={badgeVariant} className={cn("text-[0.5625rem] px-1.5 py-0 h-4 min-w-4 flex items-center justify-center", badgeVariant === "secondary" && "bg-primary/15 text-primary border-0")}>
              {badge}
            </Badge>
          )}
        </>
      )}
    </Link>
  );
}

// ── Font size controls ──────────────────────────────────────────────────────
function FontSizeControls({ collapsed }: { collapsed: boolean }) {
  const { canDecrease, canIncrease, decrease, increase, currentPx } = useFontSize();
  const btnCls = "flex items-center justify-center rounded-md w-7 h-7 text-muted-foreground hover:text-foreground hover:bg-sidebar-accent transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed shrink-0";
  return (
    <div className={cn("flex items-center gap-0.5", collapsed && "flex-col")} title={`Font: ${currentPx}px`}>
      <button onClick={decrease} disabled={!canDecrease} className={btnCls} aria-label="Decrease font size" title={`Decrease font (${currentPx}px)`}>
        <span className="font-bold leading-none" style={{ fontSize: "0.7rem" }}>A</span>
        <span className="font-bold leading-none" style={{ fontSize: "0.5rem", marginBottom: "3px" }}>-</span>
      </button>
      <button onClick={increase} disabled={!canIncrease} className={btnCls} aria-label="Increase font size" title={`Increase font (${currentPx}px)`}>
        <span className="font-bold leading-none" style={{ fontSize: "0.95rem" }}>A</span>
        <span className="font-bold leading-none" style={{ fontSize: "0.5rem", marginBottom: "3px" }}>+</span>
      </button>
    </div>
  );
}

// ── Theme toggle ───────────────────────────────────────────────────────────
function ThemeToggle({ collapsed }: { collapsed: boolean }) {
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  return (
    <button
      onClick={() => setTheme(isDark ? "light" : "dark")}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className={cn(
        "flex items-center justify-center rounded-md w-7 h-7 text-muted-foreground hover:text-foreground hover:bg-sidebar-accent transition-colors cursor-pointer",
      )}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
    >
      {isDark ? <Sun size={15} className="shrink-0 text-warning" /> : <Moon size={15} className="shrink-0 text-primary" />}
    </button>
  );
}

// ── Sidebar content ────────────────────────────────────────────────────────
function SidebarContent({ collapsed, pathname, onNavigate }: { collapsed: boolean; pathname: string; onNavigate?: () => void; }) {
  const router = useRouter();

  return (
    <div className="flex flex-col h-full">
      {/* Brand */}
      <div className={cn("flex items-center gap-3 px-4 py-4 border-b border-sidebar-border shrink-0", collapsed && "justify-center px-2")}>
        <div className="relative w-8 h-8 rounded-lg bg-primary flex items-center justify-center shrink-0 shadow-[0_0_1rem_oklch(0.62_0.26_295/0.4)]">
          <Terminal size={16} className="text-primary-foreground" />
          <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-accent border-2 border-sidebar animate-pulse" />
        </div>
        {!collapsed && (
          <div className="min-w-0">
            <p className="text-sm font-semibold text-sidebar-foreground leading-none font-display">Developer Portal</p>
            <p className="text-[0.625rem] text-muted-foreground font-mono mt-0.5">v1.0.0 · Admin Console</p>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-4" role="navigation" aria-label="Main navigation">
        {navGroups.map((group) => (
          <div key={group.label}>
            {!collapsed && <p className="text-[0.625rem] font-semibold text-muted-foreground uppercase tracking-widest px-3 mb-1.5">{group.label}</p>}
            {collapsed && <Separator className="my-1 mx-1 bg-sidebar-border" />}
            <div className="space-y-0.5">
              {group.items.map((item) => (
                <div key={item.href} onClick={onNavigate}>
                  <NavItem {...item} isActive={item.href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(item.href)} collapsed={collapsed} />
                </div>
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="shrink-0 border-t border-sidebar-border">
        {/* User block */}
        <div className={cn("flex items-center gap-3 px-3 py-3", collapsed && "justify-center px-2")}>
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary/30 to-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
            <Shield size={14} className="text-primary" />
          </div>
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-sidebar-foreground truncate">Platform Admin</p>
              <p className="text-[0.625rem] text-muted-foreground truncate">admin@openseller.com</p>
            </div>
          )}
        </div>

        {/* Controls row — [A-][A+] [Theme] [Logout] */}
        <div className={cn(
          "flex items-center gap-1 px-2 pb-3",
          collapsed ? "flex-col items-center" : "flex-row"
        )}>
          <FontSizeControls collapsed={collapsed} />
          {!collapsed && <div className="flex-1" />}
          <ThemeToggle collapsed={collapsed} />
          <button
            onClick={() => router.push("/")}
            title="Log out"
            className="flex items-center justify-center rounded-md w-7 h-7 text-muted-foreground hover:text-destructive hover:bg-destructive/8 transition-colors cursor-pointer"
            aria-label="Log out"
          >
            <LogOut size={15} className="shrink-0" />
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Header bar ─────────────────────────────────────────────────────────────
function HeaderBar({ collapsed, onToggleCollapsed, onMobileOpen }: { collapsed: boolean; onToggleCollapsed: () => void; onMobileOpen: () => void; }) {
  const pathname = usePathname();
  const segments = pathname.replace("/dashboard", "").split("/").filter(Boolean);
  const currentPage = segments.length
    ? segments[segments.length - 1].split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ")
    : "Overview";

  return (
    <header className="sticky top-0 z-30 h-12 shrink-0 flex items-center justify-between px-4 bg-background/70 backdrop-blur-md border-b border-border/50">
      <div className="flex items-center gap-3">
        <button onClick={onToggleCollapsed} className="hidden md:flex items-center justify-center w-7 h-7 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}>
          {collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
        </button>
        <button onClick={onMobileOpen} className="md:hidden flex items-center justify-center w-7 h-7 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer" aria-label="Open navigation">
          <Menu size={18} />
        </button>
        <Separator orientation="vertical" className="h-4 hidden md:block" />
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span>Developer Portal</span>
          <ChevronRight size={12} />
          <span className="text-foreground font-medium">{currentPage}</span>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1.5 bg-accent/10 border border-accent/20 rounded-full px-2.5 py-1">
          <Activity size={11} className="text-accent animate-pulse" />
          <span className="text-[0.625rem] font-medium text-accent">All Systems Operational</span>
        </div>
        <button className="relative w-7 h-7 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer" aria-label="Notifications">
          <Bell size={15} />
          <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-destructive" />
        </button>
        <div className="w-7 h-7 rounded-md bg-gradient-to-br from-primary/30 to-primary/10 border border-primary/20 flex items-center justify-center cursor-pointer" aria-label="User menu">
          <Shield size={13} className="text-primary" />
        </div>
      </div>
    </header>
  );
}

// ── Root layout ────────────────────────────────────────────────────────────
export function DevLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex h-dvh overflow-hidden bg-background">
      {/* Desktop sidebar */}
      <aside
        className={cn(
          "hidden md:flex flex-col border-r border-sidebar-border bg-sidebar transition-all duration-300 ease-in-out shrink-0 relative",
          collapsed ? "w-[3.75rem]" : "w-[14.25rem]"
        )}
      >
        <SidebarContent collapsed={collapsed} pathname={pathname} />
        <div className="absolute inset-y-0 right-0 w-px bg-gradient-to-b from-transparent via-primary/20 to-transparent pointer-events-none" />
      </aside>

      {/* Mobile sheet */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="p-0 w-[14.25rem] bg-sidebar border-sidebar-border">
          <SidebarContent collapsed={false} pathname={pathname} onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      {/* Main */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <HeaderBar collapsed={collapsed} onToggleCollapsed={() => setCollapsed((c) => !c)} onMobileOpen={() => setMobileOpen(true)} />
        <main id="main-content" role="main" className="flex-1 overflow-y-auto">
          <div className="p-4 md:p-6 pb-8 max-w-[87.5rem] mx-auto w-full">
            {children}
          </div>
        </main>
      </div>
      <Toaster position="top-center" />
    </div>
  );
}
