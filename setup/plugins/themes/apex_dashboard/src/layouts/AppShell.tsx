"use client";

import * as React from "react";
import { AppSidebar, type NavGroup } from "./AppSidebar";
import { AppHeader, type Notification, type UserInfo } from "./AppHeader";
import { cn } from "../primitives/utils";

/* ─── Types ─────────────────────────────────────────────────────────────── */

export interface AppShellProps {
  children: React.ReactNode;
  /** Current pathname — pass `usePathname()` in Next.js or `location.pathname` in React Router. */
  currentPath?: string | undefined;
  /** Override sidebar navigation groups. */
  navGroups?: NavGroup[] | undefined;
  /** Custom render function for sidebar links (inject next/link, react-router, etc.). */
  renderSidebarLink?: ((
    item: import("./AppSidebar").NavItem,
    isActive: boolean,
    collapsed: boolean
  ) => React.ReactNode) | undefined;
  /** Page title for the header — derive from your router. */
  pageTitle?: string | undefined;
  /** Notification items for the header bell. */
  notifications?: Notification[] | undefined;
  /** User profile info for the header. */
  user?: UserInfo | undefined;
  /** Extra action buttons in the header toolbar. */
  headerActions?: React.ReactNode;
  /** Sidebar logo override. */
  sidebarLogo?: React.ReactNode;
  /** Sidebar footer content (user profile, upgrade prompt, etc.). */
  sidebarFooter?: React.ReactNode;
}

/* ─── Component ─────────────────────────────────────────────────────────── */

export function AppShell({
  children,
  currentPath = "/",
  navGroups,
  renderSidebarLink,
  pageTitle,
  notifications,
  user,
  headerActions,
  sidebarLogo,
  sidebarFooter,
}: AppShellProps) {
  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);

  return (
    <div
      className="min-h-screen"
      style={{ background: "var(--color-background)" }}
    >
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 lg:hidden"
          style={{ background: "rgba(0,0,0,0.5)" }}
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar — desktop */}
      <div className="hidden lg:block">
        <AppSidebar
          collapsed={collapsed}
          onCollapsedChange={setCollapsed}
          currentPath={currentPath}
          navGroups={navGroups}
          renderLink={renderSidebarLink}
          logo={sidebarLogo}
          footer={sidebarFooter}
        />
      </div>

      {/* Sidebar — mobile */}
      <div
        className={cn(
          "fixed inset-y-0 left-0 z-40 transition-transform duration-300 lg:hidden",
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <AppSidebar
          collapsed={false}
          onCollapsedChange={() => setMobileOpen(false)}
          currentPath={currentPath}
          navGroups={navGroups}
          renderLink={renderSidebarLink}
          logo={sidebarLogo}
          footer={sidebarFooter}
        />
      </div>

      {/* Main content area */}
      <div
        className={cn(
          "flex min-h-screen flex-col transition-all duration-300",
          collapsed ? "lg:pl-16" : "lg:pl-64"
        )}
      >
        <AppHeader
          onMobileMenuToggle={() => setMobileOpen(!mobileOpen)}
          pageTitle={pageTitle}
          notifications={notifications}
          user={user}
          actions={headerActions}
        />
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
