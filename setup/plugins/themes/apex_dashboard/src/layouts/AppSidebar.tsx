"use client";

import * as React from "react";
import { cn } from "../primitives/utils";

/* ─── Types ─────────────────────────────────────────────────────────────── */

export interface NavItem {
  href: string;
  label: string;
  /** Any React component (e.g. a lucide icon). */
  icon: React.ElementType;
  badge?: string | number;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export interface AppSidebarProps {
  collapsed: boolean;
  onCollapsedChange: (collapsed: boolean) => void;
  /**
   * The current path string — replaces next/navigation usePathname().
   * In Next.js: pass `usePathname()`. In plain React: pass `location.pathname`.
   */
  currentPath?: string | undefined;
  /**
   * Navigation groups to render.
   * Defaults to the built-in apex nav groups when not provided.
   */
  navGroups?: NavGroup[] | undefined;
  /**
   * Render prop for navigation links — lets consumers inject framework-specific
   * link components (e.g. next/link, react-router Link).
   * @default renders a plain <a> tag
   */
  renderLink?: ((
    item: NavItem,
    isActive: boolean,
    collapsed: boolean
  ) => React.ReactNode) | undefined;
  /** Sidebar footer slot. */
  footer?: React.ReactNode;
  /** Sidebar logo slot. */
  logo?: React.ReactNode;
}

/* ─── Default nav data ──────────────────────────────────────────────────── */

// Shared prop type for inline SVG icons.
type SvgIconProps = {
  className?: string;
  style?: Record<string, string | number>;
};

// Inline minimal SVG icons to keep the plugin dependency-free.
// Consumers can replace navGroups with their own items + lucide icons.
function IconPlaceholder({ className, style }: SvgIconProps) {
  return (
    <svg
      className={className}
      style={style}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
    >
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </svg>
  );
}

export const defaultNavGroups: NavGroup[] = [
  {
    label: "Overview",
    items: [
      { href: "/", label: "Dashboard", icon: IconPlaceholder },
      { href: "/analytics", label: "Analytics", icon: IconPlaceholder },
      { href: "/ecommerce", label: "eCommerce", icon: IconPlaceholder },
      { href: "/charts", label: "Charts", icon: IconPlaceholder },
    ],
  },
  {
    label: "Commerce",
    items: [
      { href: "/orders", label: "Orders", icon: IconPlaceholder, badge: 12 },
      { href: "/products", label: "Products", icon: IconPlaceholder },
      { href: "/customers", label: "Customers", icon: IconPlaceholder },
    ],
  },
  {
    label: "System",
    items: [
      { href: "/settings", label: "Settings", icon: IconPlaceholder },
      { href: "/users", label: "Users", icon: IconPlaceholder },
    ],
  },
];

/* ─── Inline SVG icon helpers ───────────────────────────────────────────── */

function PanelOpenIcon({ className, style }: SvgIconProps) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M9 3v18" />
      <path d="m14 9 3 3-3 3" />
    </svg>
  );
}

function PanelCloseIcon({ className, style }: SvgIconProps) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M9 3v18" />
      <path d="m16 15-3-3 3-3" />
    </svg>
  );
}

function ZapIcon({ className, style }: SvgIconProps) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </svg>
  );
}

function ChevronRightIcon({ className, style }: SvgIconProps) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}

/* ─── Component ─────────────────────────────────────────────────────────── */

export function AppSidebar({
  collapsed,
  onCollapsedChange,
  currentPath = "/",
  navGroups = defaultNavGroups,
  renderLink,
  footer,
  logo,
}: AppSidebarProps) {
  const [openGroups, setOpenGroups] = React.useState<Record<string, boolean>>(
    () =>
      Object.fromEntries(navGroups.map((g) => [g.label, true]))
  );

  const toggleGroup = (label: string) => {
    setOpenGroups((prev: Record<string, boolean>) => ({ ...prev, [label]: !prev[label] }));
  };

  const isActive = (href: string) => {
    if (href === "/") return currentPath === "/";
    return currentPath.startsWith(href);
  };

  const defaultRenderLink = (
    item: NavItem,
    active: boolean,
    isCollapsed: boolean
  ) => {
    const Icon = item.icon;
    return (
      <a
        key={item.href}
        href={item.href}
        title={isCollapsed ? item.label : undefined}
        className={cn(
          "group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-200",
          active
            ? "bg-[var(--color-sidebar-accent)] text-[var(--color-primary)]"
            : "text-[color-mix(in_srgb,var(--color-sidebar-foreground)_70%,transparent)] hover:bg-[color-mix(in_srgb,var(--color-sidebar-accent)_50%,transparent)] hover:text-[var(--color-sidebar-foreground)]",
          isCollapsed && "justify-center px-2"
        )}
      >
        <Icon
          className={cn(
            "h-[18px] w-[18px] shrink-0 transition-colors",
            active
              ? "text-[var(--color-primary)]"
              : "text-[color-mix(in_srgb,var(--color-sidebar-foreground)_60%,transparent)]"
          )}
        />
        {!isCollapsed && (
          <>
            <span className="flex-1">{item.label}</span>
            {item.badge !== undefined && (
              <span
                className="flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-semibold"
                style={{
                  background:
                    "color-mix(in srgb, var(--color-primary) 15%, transparent)",
                  color: "var(--color-primary)",
                }}
              >
                {item.badge}
              </span>
            )}
          </>
        )}
      </a>
    );
  };

  const linkRenderer = renderLink ?? defaultRenderLink;

  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-40 flex flex-col transition-all duration-300 ease-in-out",
        "border-r",
        collapsed ? "w-16" : "w-64"
      )}
      style={{
        background: "var(--color-sidebar)",
        borderColor: "var(--color-sidebar-border)",
      }}
    >
      {/* ── Logo ── */}
      <div
        className="flex h-16 flex-shrink-0 items-center gap-3 border-b px-4"
        style={{ borderColor: "var(--color-sidebar-border)" }}
      >
        {logo ?? (
          <div
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
            style={{ background: "var(--color-primary)" }}
          >
            <ZapIcon
              className="h-4 w-4"
              style={{ color: "var(--color-primary-foreground)" }}
            />
          </div>
        )}
        {!collapsed && !logo && (
          <div className="flex flex-col">
            <span
              className="text-sm font-bold tracking-tight"
              style={{ color: "var(--color-sidebar-foreground)" }}
            >
              Apex
            </span>
            <span
              className="text-[10px] font-medium uppercase tracking-widest"
              style={{
                color:
                  "color-mix(in srgb, var(--color-sidebar-foreground) 60%, transparent)",
              }}
            >
              Dashboard
            </span>
          </div>
        )}
        <button
          onClick={() => onCollapsedChange(!collapsed)}
          className={cn(
            "ml-auto rounded-md p-1.5 transition-colors",
            collapsed && "mx-auto ml-0"
          )}
          style={{
            color:
              "color-mix(in srgb, var(--color-sidebar-foreground) 60%, transparent)",
          }}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? (
            <PanelOpenIcon className="h-4 w-4" />
          ) : (
            <PanelCloseIcon className="h-4 w-4" />
          )}
        </button>
      </div>

      {/* ── Navigation ── */}
      <nav className="flex-1 space-y-3 overflow-y-auto px-3 py-4">
        {navGroups.map((group) => (
          <div key={group.label}>
            {!collapsed && (
              <button
                onClick={() => toggleGroup(group.label)}
                className="flex w-full items-center gap-2 rounded-md px-3 py-1.5 text-[10px] font-semibold uppercase tracking-widest transition-colors"
                style={{
                  color:
                    "color-mix(in srgb, var(--color-sidebar-foreground) 60%, transparent)",
                }}
              >
                <span className="flex-1 text-start">{group.label}</span>
                <ChevronRightIcon
                  className={cn(
                    "size-3 transition-transform duration-200",
                    openGroups[group.label] && "rotate-90"
                  )}
                />
              </button>
            )}
            {(collapsed || openGroups[group.label]) && (
              <div className="mt-1 space-y-0.5">
                {group.items.map((item) =>
                  linkRenderer(item, isActive(item.href), collapsed)
                )}
              </div>
            )}
          </div>
        ))}
      </nav>

      {/* ── Footer slot ── */}
      {!collapsed && footer && (
        <div
          className="border-t p-4"
          style={{ borderColor: "var(--color-sidebar-border)" }}
        >
          {footer}
        </div>
      )}
    </aside>
  );
}
