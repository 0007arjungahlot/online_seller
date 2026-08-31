"use client";

import * as React from "react";
import { AppSidebar, type NavGroup } from "./AppSidebar";
import { AppHeader, type Notification, type UserInfo } from "./AppHeader";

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
  const [isMobile, setIsMobile] = React.useState(false);

  /* Detect mobile breakpoint (< 1024px = lg in Tailwind) */
  React.useEffect(() => {
    const mq = window.matchMedia("(max-width: 1023px)");
    const handler = (e: MediaQueryListEvent | MediaQueryList) => {
      setIsMobile(e.matches);
    };
    handler(mq);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  /* Sidebar pixel widths (must match AppSidebar's w-64 / w-16) */
  const SIDEBAR_EXPANDED = 256;  /* 16rem = w-64 */
  const SIDEBAR_COLLAPSED = 64;  /* 4rem  = w-16 */

  const sidebarWidth = collapsed ? SIDEBAR_COLLAPSED : SIDEBAR_EXPANDED;
  const mainMarginLeft = isMobile ? 0 : sidebarWidth;

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "var(--background)",
        color: "var(--foreground)",
      }}
    >
      {/* ── Mobile overlay ── */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 30,
            background: "rgba(0,0,0,0.5)",
            backdropFilter: "blur(4px)",
          }}
        />
      )}

      {/* ── Sidebar (desktop — always visible; mobile — slide in/out) ── */}
      <div
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          bottom: 0,
          zIndex: 40,
          transform: isMobile
            ? mobileOpen
              ? "translateX(0)"
              : "translateX(-100%)"
            : "translateX(0)",
          transition: "transform 300ms ease-in-out, width 300ms ease-in-out",
        }}
      >
        <AppSidebar
          collapsed={isMobile ? false : collapsed}
          onCollapsedChange={(val) => {
            if (isMobile) {
              setMobileOpen(false);
            } else {
              setCollapsed(val);
            }
          }}
          currentPath={currentPath}
          navGroups={navGroups}
          renderLink={renderSidebarLink}
          logo={sidebarLogo}
          footer={sidebarFooter}
        />
      </div>

      {/* ── Main content — offset by exact sidebar width on desktop ── */}
      <div
        style={{
          marginLeft: mainMarginLeft,
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          transition: "margin-left 300ms ease-in-out",
        }}
      >
        <AppHeader
          onMobileMenuToggle={() => setMobileOpen(!mobileOpen)}
          pageTitle={pageTitle}
          notifications={notifications}
          user={user}
          actions={headerActions}
        />
        <main
          style={{
            flex: 1,
            padding: "1.5rem",
            overflowX: "hidden",
          }}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
