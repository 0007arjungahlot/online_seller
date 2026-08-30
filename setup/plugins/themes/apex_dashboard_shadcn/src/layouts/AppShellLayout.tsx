import React, { useState, useCallback, useEffect } from 'react';
import { useTheme } from '../context/ThemeProvider';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface NavItem {
  pluginId: string;
  label: string;
  icon?: string;
  path: string;
  section?: string;
  order?: number;
}

export interface NavSection {
  label: string;
  items: NavItem[];
}

export type LinkComponent = React.ComponentType<{
  to: string;
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}>;

export interface AppShellLayoutProps {
  /** Navigation sections from the orchestrator's plugin registry */
  navSections?: NavSection[];
  /** Router-agnostic link — pass React Router's <Link> or Next.js <Link> */
  LinkComponent?: LinkComponent;
  /** Portal branding shown in header and sidebar logo area */
  portalName?: string;
  /** Badge text next to portal name e.g. "Super-Admin", "Merchant" */
  portalBadge?: string;
  /** CSS colour for the badge (default: var(--primary)) */
  badgeColor?: string;
  /** Extra content rendered in the right side of the header */
  headerRight?: React.ReactNode;
  /** Shows a loading skeleton when true */
  isLoading?: boolean;
  children: React.ReactNode;
}

// ── SVG Icons ─────────────────────────────────────────────────────────────────

const ChevronLeftIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M15 18l-6-6 6-6" />
  </svg>
);

const SunIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
  </svg>
);

const MoonIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 12.79A9 9 0 1111.21 3a7 7 0 009.79 9.79z" />
  </svg>
);

const PaletteIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z" />
    <circle cx="13.5" cy="6.5" r=".5" fill="currentColor" />
    <circle cx="17.5" cy="10.5" r=".5" fill="currentColor" />
    <circle cx="6.5" cy="12.5" r=".5" fill="currentColor" />
    <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" />
  </svg>
);

const BellIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
    <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
  </svg>
);

const SearchIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
  </svg>
);

const CloseIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 6 6 18" /><path d="m6 6 12 12" />
  </svg>
);

const ZapIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
  </svg>
);

const HomeIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
    <polyline points="9 22 9 12 15 12 15 22" />
  </svg>
);

const PlugIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 6L6 18M8 6v4m0 0H4m4 0l4-4M16 18v-4m0 0h4m-4 0l-4 4" />
  </svg>
);

const BarChartIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" />
    <line x1="6" y1="20" x2="6" y2="14" />
  </svg>
);

const SettingsIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" />
  </svg>
);

function NavIcon({ icon, label }: { icon?: string; label: string }): React.JSX.Element {
  const key = (icon ?? label).toLowerCase();
  if (key.includes('home') || key.includes('overview') || key.includes('dashboard')) return <HomeIcon />;
  if (key.includes('setting') || key.includes('config')) return <SettingsIcon />;
  if (key.includes('analytic') || key.includes('report') || key.includes('chart')) return <BarChartIcon />;
  return <PlugIcon />;
}

// ── Loading skeleton ──────────────────────────────────────────────────────────

function LoadingSkeleton(): React.JSX.Element {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      height: '100vh', flexDirection: 'column', gap: '0.75rem',
      background: 'var(--background)', color: 'var(--muted-foreground)',
      fontFamily: 'var(--font-sans)',
    }}>
      <div style={{
        width: '2rem', height: '2rem',
        border: '3px solid var(--border)',
        borderTopColor: 'var(--primary)',
        borderRadius: '50%',
        animation: 'shell-spin 0.8s linear infinite',
      }} />
      <span style={{ fontSize: 'var(--text-sm)' }}>Loading portal…</span>
      <style>{`@keyframes shell-spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

const DefaultLink: LinkComponent = ({ to, children, style }) => (
  <a href={to} style={{ textDecoration: 'none', color: 'inherit', display: 'block', ...style }}>
    {children}
  </a>
);

const COLOR_PRESETS = [
  { key: "emerald", label: "Emerald", color: "oklch(55% .175 160)" },
  { key: "blue",    label: "Blue",    color: "oklch(55% .19 240)" },
  { key: "violet",  label: "Violet",  color: "oklch(55% .19 280)" },
  { key: "rose",    label: "Rose",    color: "oklch(55% .19 350)" },
  { key: "orange",  label: "Orange",  color: "oklch(55% .19 50)" },
  { key: "slate",   label: "Slate",   color: "oklch(55% .02 260)" },
];

const DENSITY_OPTIONS = [
  { key: "compact", label: "Compact" },
  { key: "comfortable", label: "Comfortable" },
  { key: "spacious", label: "Spacious" },
];

const DEFAULT_NOTIFICATIONS = [
  { id: 1, title: "New order received", desc: "Order #1234 placed by Sarah K.", time: "2m ago", unread: true },
  { id: 2, title: "System status", desc: "All background tasks completed", time: "15m ago", unread: true },
  { id: 3, title: "Payment verified", desc: "$1,850 received from Stripe", time: "1h ago", unread: false },
];

/**
 * Shadcn-styled AppShellLayout.
 * Complete with floating edge-mounted sidebar collapse chevron,
 * theme customizer slide-over drawer, and notifications popover.
 */
export function AppShellLayout({
  navSections = [],
  LinkComponent = DefaultLink,
  portalName = 'Platform Portal',
  portalBadge,
  badgeColor = 'var(--primary)',
  headerRight,
  isLoading = false,
  children,
}: AppShellLayoutProps): React.JSX.Element {
  const { scheme, resolvedScheme, setScheme } = useTheme();
  const isDark = resolvedScheme === 'dark';

  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try { return localStorage.getItem('sidebar-collapsed') === 'true'; } catch { return false; }
  });

  const [activePath, setActivePath] = useState(
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );

  const [customizerOpen, setCustomizerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState(DEFAULT_NOTIFICATIONS);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const [currentColorPreset, setCurrentColorPreset] = useState<string>(() => {
    try { return localStorage.getItem("apex-color-preset") || "emerald"; } catch { return "emerald"; }
  });
  const [currentDensity, setCurrentDensity] = useState<string>(() => {
    try { return localStorage.getItem("apex-density") || "comfortable"; } catch { return "comfortable"; }
  });

  useEffect(() => {
    const handler = () => setActivePath(window.location.pathname);
    window.addEventListener('popstate', handler);
    return () => window.removeEventListener('popstate', handler);
  }, []);

  const toggleCollapse = useCallback(() => {
    setCollapsed((c) => {
      const next = !c;
      try { localStorage.setItem('sidebar-collapsed', String(next)); } catch {}
      return next;
    });
  }, []);

  const selectColorPreset = (preset: string) => {
    setCurrentColorPreset(preset);
    if (typeof document !== "undefined") {
      document.documentElement.setAttribute("data-color-preset", preset);
      try { localStorage.setItem("apex-color-preset", preset); } catch {}
    }
  };

  const selectDensity = (density: string) => {
    setCurrentDensity(density);
    if (typeof document !== "undefined") {
      document.documentElement.classList.remove("density-compact", "density-comfortable", "density-spacious");
      document.documentElement.classList.add(`density-${density}`);
      try { localStorage.setItem("apex-density", density); } catch {}
    }
  };

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  };

  const unreadCount = notifications.filter((n) => n.unread).length;

  if (isLoading) return <LoadingSkeleton />;

  const sidebarW = collapsed ? 'var(--sidebar-w-mini)' : 'var(--sidebar-w)';

  return (
    <div style={{
      display: 'flex', height: '100vh', width: '100vw',
      overflow: 'hidden',
      background: 'var(--background)', color: 'var(--foreground)',
      fontFamily: 'var(--font-sans)',
      position: 'relative',
    }}>

      {/* Global CSS for transitions, hover states, and scrollbars */}
      <style>{`
        .shell-sidebar {
          transition: width var(--transition-slow), min-width var(--transition-slow);
        }
        .shell-collapse-btn {
          position: absolute;
          right: -12px;
          top: 72px;
          z-index: 99;
          width: 24px;
          height: 24px;
          border-radius: 50%;
          background: var(--card);
          color: var(--foreground);
          border: 1px solid var(--border);
          box-shadow: var(--shadow-md);
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          padding: 0;
          transition: background var(--transition-fast), color var(--transition-fast), border-color var(--transition-fast), transform var(--transition-fast);
        }
        .shell-collapse-btn:hover {
          background: var(--accent) !important;
          color: var(--accent-foreground) !important;
          border-color: color-mix(in oklab, var(--border) 60%, var(--foreground)) !important;
        }
        .shell-nav-item {
          display: flex;
          align-items: center;
          gap: 0.625rem;
          padding: 0 0.625rem;
          height: 2.25rem;
          border-radius: calc(var(--radius) - 2px);
          font-size: var(--text-sm);
          color: var(--sidebar-foreground);
          cursor: pointer;
          margin-bottom: 2px;
          background: transparent;
          position: relative;
          white-space: nowrap;
          overflow: hidden;
          transition: background var(--transition-fast), color var(--transition-fast);
        }
        .shell-nav-item:hover {
          background: var(--sidebar-accent) !important;
          color: var(--sidebar-accent-foreground) !important;
        }
        .shell-nav-item.active {
          background: color-mix(in oklch, var(--sidebar-primary) 16%, transparent) !important;
          color: var(--sidebar-primary) !important;
          font-weight: 600;
        }
        .shell-nav-item.active:hover {
          background: color-mix(in oklch, var(--sidebar-primary) 24%, transparent) !important;
          color: var(--sidebar-primary) !important;
        }
        .shell-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 2rem;
          height: 2rem;
          border-radius: var(--radius);
          border: 1px solid var(--border);
          background: var(--card);
          color: var(--muted-foreground);
          cursor: pointer;
          transition: background var(--transition-fast), color var(--transition-fast), border-color var(--transition-fast);
        }
        .shell-btn:hover {
          background: var(--accent) !important;
          color: var(--foreground) !important;
          border-color: color-mix(in oklab, var(--border) 60%, var(--foreground)) !important;
        }
        .shell-menu-item {
          display: flex;
          width: 100%;
          align-items: center;
          padding: 6px 10px;
          font-size: var(--text-xs);
          color: var(--foreground);
          background: transparent;
          border: none;
          border-radius: var(--radius);
          cursor: pointer;
          text-align: left;
          transition: background var(--transition-fast), color var(--transition-fast);
        }
        .shell-menu-item:hover {
          background: var(--accent) !important;
          color: var(--foreground) !important;
        }
        .shell-notif-item {
          padding: 10px 14px;
          border-bottom: 1px solid var(--border);
          cursor: pointer;
          transition: background var(--transition-fast);
        }
        .shell-notif-item:hover {
          background: var(--accent) !important;
        }
        .shell-close-btn {
          background: none;
          border: none;
          padding: 4px;
          border-radius: var(--radius);
          color: var(--muted-foreground);
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: background var(--transition-fast), color var(--transition-fast);
        }
        .shell-close-btn:hover {
          background: var(--accent) !important;
          color: var(--foreground) !important;
        }
        .shell-scroll::-webkit-scrollbar { width: 4px; }
        .shell-scroll::-webkit-scrollbar-track { background: transparent; }
        .shell-scroll::-webkit-scrollbar-thumb { background: var(--sidebar-border); border-radius: 4px; }
      `}</style>

      {/* ── Sidebar ── */}
      <aside
        data-slot="app-sidebar"
        className="shell-sidebar"
        style={{
          position: 'relative',
          width: sidebarW, minWidth: sidebarW,
          height: '100vh',
          display: 'flex', flexDirection: 'column',
          background: 'var(--sidebar)',
          borderRight: '1px solid var(--sidebar-border)',
          overflow: 'visible', flexShrink: 0,
          zIndex: 40,
        }}
      >
        {/* Floating Edge-Mounted Collapse Chevron Button */}
        <button
          type="button"
          data-slot="sidebar-collapse-toggle"
          onClick={toggleCollapse}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!collapsed}
          className="shell-collapse-btn"
        >
          <span style={{
            transform: collapsed ? 'rotate(180deg)' : 'none',
            transition: 'transform var(--transition-base)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <ChevronLeftIcon />
          </span>
        </button>

        {/* Logo Lockup */}
        <div style={{
          display: 'flex', alignItems: 'center',
          gap: '0.625rem',
          padding: '0 1rem',
          height: 'var(--header-h)',
          borderBottom: '1px solid var(--sidebar-border)',
          flexShrink: 0,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          boxSizing: 'border-box',
        }}>
          <div style={{
            width: 32, height: 32, borderRadius: 'var(--radius)',
            background: 'var(--sidebar-primary)',
            color: 'var(--sidebar-primary-foreground)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexShrink: 0,
            boxShadow: 'var(--shadow-xs)',
          }}>
            <ZapIcon />
          </div>
          <span
            style={{
              fontSize: 'var(--text-sm)',
              fontWeight: 700,
              color: 'var(--sidebar-foreground)',
              letterSpacing: '-0.02em',
              opacity: collapsed ? 0 : 1,
              transition: 'opacity var(--transition-fast)',
            }}
          >
            {portalName}
          </span>
          {portalBadge && !collapsed && (
            <span
              style={{
                fontSize: '10px',
                fontWeight: 700,
                padding: '2px 6px',
                borderRadius: 'calc(var(--radius) - 4px)',
                background: `color-mix(in oklch, ${badgeColor} 18%, transparent)`,
                color: badgeColor,
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              {portalBadge}
            </span>
          )}
        </div>

        {/* Nav Sections */}
        <nav
          className="shell-scroll"
          style={{
            flex: 1, overflowY: 'auto', overflowX: 'hidden',
            padding: '0.75rem 0.5rem',
          }}
        >
          {navSections.map((section) =>
            section.items.length === 0 ? null : (
              <div key={section.label} style={{ marginBottom: '1.25rem' }}>
                <div
                  style={{
                    padding: '0 0.5rem 0.35rem',
                    fontSize: '10px', fontWeight: 700,
                    letterSpacing: '0.08em', textTransform: 'uppercase',
                    color: 'var(--sidebar-foreground)',
                    opacity: collapsed ? 0 : 0.6,
                    transition: 'opacity var(--transition-fast)',
                    display: collapsed ? 'none' : 'block',
                  }}
                >
                  {section.label}
                </div>
                {section.items.map((item) => {
                  const isActive = activePath === item.path ||
                    (item.path !== '/' && activePath.startsWith(item.path));
                  return (
                    <LinkComponent key={`${item.pluginId}:${item.path}`} to={item.path} style={{ display: 'block' }}>
                      <div
                        className={`shell-nav-item${isActive ? ' active' : ''}`}
                        onClick={() => setActivePath(item.path)}
                        title={collapsed ? item.label : undefined}
                      >
                        <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '1.25rem', flexShrink: 0, color: isActive ? 'var(--sidebar-primary)' : 'var(--sidebar-foreground)', opacity: isActive ? 1 : 0.7 }}>
                          <NavIcon icon={item.icon} label={item.label} />
                        </span>
                        <span
                          style={{
                            flex: 1,
                            opacity: collapsed ? 0 : 1,
                            transition: 'opacity var(--transition-fast)',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {item.label}
                        </span>
                        {isActive && (
                          <span style={{ width: 3, height: '1rem', borderRadius: 2, background: 'var(--sidebar-primary)', flexShrink: 0, opacity: collapsed ? 0 : 1 }} />
                        )}
                      </div>
                    </LinkComponent>
                  );
                })}
              </div>
            )
          )}
        </nav>
      </aside>

      {/* ── Main Layout Column ── */}
      <div style={{
        flex: 1, display: 'flex', flexDirection: 'column',
        height: '100vh', overflow: 'hidden', minWidth: 0,
      }}>
        {/* Header */}
        <header
          style={{
            height: 'var(--header-h)',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '0 1.5rem',
            background: 'var(--card)',
            borderBottom: '1px solid var(--border)',
            flexShrink: 0, gap: '1rem',
            boxSizing: 'border-box',
          }}
        >
          {/* Header left / Search */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div
              style={{
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                width: '240px',
                height: '2.25rem',
                borderRadius: 'var(--radius)',
                border: '1px solid var(--border)',
                background: 'var(--muted)',
                padding: '0 8px 0 28px',
                boxSizing: 'border-box',
              }}
            >
              <span style={{ position: 'absolute', left: '8px', color: 'var(--muted-foreground)', display: 'flex', alignItems: 'center' }}>
                <SearchIcon />
              </span>
              <input
                type="text"
                placeholder="Search..."
                style={{
                  width: '100%',
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  fontSize: 'var(--text-xs)',
                  color: 'var(--foreground)',
                  fontFamily: 'var(--font-sans)',
                }}
              />
              <kbd
                style={{
                  position: 'absolute',
                  right: '6px',
                  borderRadius: '3px',
                  border: '1px solid var(--border)',
                  background: 'var(--card)',
                  padding: '1px 5px',
                  fontSize: '9px',
                  fontFamily: 'var(--font-mono)',
                  color: 'var(--muted-foreground)',
                  pointerEvents: 'none',
                }}
              >
                ⌘K
              </kbd>
            </div>
          </div>

          {/* Header right */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {headerRight}

            {/* Quick theme mode toggle */}
            <button
              type="button"
              onClick={() => setScheme(isDark ? 'light' : 'dark')}
              className="shell-btn"
              title={`Theme: ${scheme}`}
              aria-label="Toggle theme"
            >
              {isDark ? <SunIcon /> : <MoonIcon />}
            </button>

            {/* Theme customizer button */}
            <button
              type="button"
              onClick={() => setCustomizerOpen(true)}
              className="shell-btn"
              title="Customize theme"
              aria-label="Customize theme"
            >
              <PaletteIcon />
            </button>

            {/* Notifications Popover */}
            <div style={{ position: 'relative' }}>
              <button
                type="button"
                onClick={() => setNotifOpen(!notifOpen)}
                className="shell-btn"
                aria-label={`Notifications, ${unreadCount} unread`}
              >
                <BellIcon />
                {unreadCount > 0 && (
                  <span
                    style={{
                      position: 'absolute',
                      top: '5px',
                      right: '5px',
                      width: '7px',
                      height: '7px',
                      borderRadius: '50%',
                      background: 'var(--destructive)',
                    }}
                  />
                )}
              </button>

              {notifOpen && (
                <>
                  <div
                    style={{ position: 'fixed', inset: 0, zIndex: 99990 }}
                    onClick={() => setNotifOpen(false)}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      top: 'calc(100% + 8px)',
                      right: 0,
                      width: '320px',
                      background: 'var(--popover)',
                      color: 'var(--popover-foreground)',
                      border: '1px solid var(--border)',
                      borderRadius: 'calc(var(--radius) + 2px)',
                      boxShadow: 'var(--shadow-xl)',
                      zIndex: 99991,
                      overflow: 'hidden',
                      boxSizing: 'border-box',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        borderBottom: '1px solid var(--border)',
                        padding: '10px 14px',
                      }}
                    >
                      <span style={{ fontSize: 'var(--text-sm)', fontWeight: 600, color: 'var(--foreground)' }}>
                        Notifications
                      </span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllRead}
                          style={{
                            background: 'none', border: 'none',
                            fontSize: 'var(--text-xs)', fontWeight: 500,
                            color: 'var(--primary)', cursor: 'pointer',
                            padding: 0,
                          }}
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div style={{ maxHeight: '280px', overflowY: 'auto' }}>
                      {notifications.map((n) => (
                        <div
                          key={n.id}
                          className="shell-notif-item"
                          style={{
                            background: n.unread ? 'color-mix(in oklab, var(--primary) 8%, transparent)' : 'transparent',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px' }}>
                            <div>
                              <p style={{ margin: 0, fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--foreground)' }}>{n.title}</p>
                              <p style={{ margin: '2px 0 0', fontSize: '11px', color: 'var(--muted-foreground)' }}>{n.desc}</p>
                            </div>
                            {n.unread && (
                              <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--primary)', flexShrink: 0, marginTop: '4px' }} />
                            )}
                          </div>
                          <span style={{ display: 'block', marginTop: '4px', fontSize: '10px', color: 'var(--muted-foreground)' }}>{n.time}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>

            <div style={{ margin: '0 4px', width: '1px', height: '1.25rem', background: 'var(--border)' }} />

            {/* User Avatar */}
            <div style={{ position: 'relative' }}>
              <button
                type="button"
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  width: '2rem', height: '2rem',
                  borderRadius: '50%',
                  background: 'color-mix(in oklab, var(--primary) 15%, transparent)',
                  color: 'var(--primary)',
                  fontSize: 'var(--text-xs)', fontWeight: 700,
                  border: '1px solid color-mix(in oklab, var(--primary) 25%, transparent)',
                  cursor: 'pointer',
                }}
                aria-label="User profile"
              >
                AS
              </button>

              {userMenuOpen && (
                <>
                  <div
                    style={{ position: 'fixed', inset: 0, zIndex: 99990 }}
                    onClick={() => setUserMenuOpen(false)}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      top: 'calc(100% + 8px)',
                      right: 0,
                      width: '200px',
                      background: 'var(--popover)',
                      color: 'var(--popover-foreground)',
                      border: '1px solid var(--border)',
                      borderRadius: 'calc(var(--radius) + 2px)',
                      boxShadow: 'var(--shadow-xl)',
                      padding: '4px',
                      zIndex: 99991,
                      boxSizing: 'border-box',
                    }}
                  >
                    <div style={{ borderBottom: '1px solid var(--border)', padding: '8px 10px', marginBottom: '4px' }}>
                      <p style={{ margin: 0, fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--foreground)' }}>Administrator</p>
                      <p style={{ margin: '2px 0 0', fontSize: '10px', color: 'var(--muted-foreground)' }}>admin@platform.io</p>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                      <button
                        type="button"
                        onClick={() => setUserMenuOpen(false)}
                        className="shell-menu-item"
                      >
                        Profile
                      </button>
                      <button
                        type="button"
                        onClick={() => setUserMenuOpen(false)}
                        className="shell-menu-item"
                      >
                        Settings
                      </button>
                      <div style={{ height: '1px', background: 'var(--border)', margin: '2px 0' }} />
                      <button
                        type="button"
                        onClick={() => setUserMenuOpen(false)}
                        className="shell-menu-item"
                        style={{ color: 'var(--destructive)' }}
                      >
                        Log out
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Content body */}
        <main
          className="shell-scroll"
          style={{
            flex: 1, overflowY: 'auto',
            padding: 'clamp(1rem, 2.5vw, 2rem)',
            background: 'var(--background)',
          }}
        >
          {children}
        </main>
      </div>

      {/* ── Slide-over Theme Customizer Drawer ── */}
      {customizerOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 99998, display: 'flex', justifyContent: 'flex-end' }}>
          {/* Backdrop overlay */}
          <div
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(0, 0, 0, 0.5)',
              backdropFilter: 'blur(4px)',
            }}
            onClick={() => setCustomizerOpen(false)}
          />

          {/* Drawer container */}
          <div
            style={{
              position: 'relative',
              zIndex: 99999,
              width: '360px',
              maxWidth: '100vw',
              height: '100%',
              background: 'var(--card)',
              color: 'var(--card-foreground)',
              borderLeft: '1px solid var(--border)',
              boxShadow: 'var(--shadow-2xl)',
              padding: '1.5rem',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '1.5rem',
              boxSizing: 'border-box',
            }}
          >
            {/* Drawer Header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                borderBottom: '1px solid var(--border)',
                paddingBottom: '1rem',
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: 'var(--text-base)', fontWeight: 600, color: 'var(--foreground)' }}>
                  Theme Customizer
                </h3>
                <p style={{ margin: '2px 0 0', fontSize: 'var(--text-xs)', color: 'var(--muted-foreground)' }}>
                  Personalize colors, density, and mode.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCustomizerOpen(false)}
                className="shell-close-btn"
              >
                <CloseIcon />
              </button>
            </div>

            {/* Controls */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              {/* 1. Theme Mode */}
              <div>
                <span style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--foreground)', marginBottom: '8px' }}>
                  Theme Mode
                </span>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                  {(["light", "dark", "system"] as const).map((m) => {
                    const isSelected = scheme === m;
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setScheme(m)}
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '10px 8px',
                          borderRadius: 'var(--radius)',
                          border: `2px solid ${isSelected ? 'var(--primary)' : 'var(--border)'}`,
                          background: isSelected ? 'color-mix(in oklab, var(--primary) 12%, transparent)' : 'transparent',
                          color: isSelected ? 'var(--foreground)' : 'var(--muted-foreground)',
                          fontSize: 'var(--text-xs)',
                          fontWeight: 500,
                          cursor: 'pointer',
                          textTransform: 'capitalize',
                          transition: 'border-color var(--transition-fast), background var(--transition-fast), color var(--transition-fast)',
                        }}
                        onMouseEnter={(e) => {
                          if (!isSelected) {
                            e.currentTarget.style.borderColor = 'color-mix(in oklab, var(--border) 60%, var(--foreground))';
                            e.currentTarget.style.background = 'var(--accent)';
                            e.currentTarget.style.color = 'var(--foreground)';
                          }
                        }}
                        onMouseLeave={(e) => {
                          if (!isSelected) {
                            e.currentTarget.style.borderColor = 'var(--border)';
                            e.currentTarget.style.background = 'transparent';
                            e.currentTarget.style.color = 'var(--muted-foreground)';
                          }
                        }}
                      >
                        {m === 'light' ? <SunIcon /> : m === 'dark' ? <MoonIcon /> : <PaletteIcon />}
                        <span>{m}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. Color Palette */}
              <div>
                <span style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--foreground)', marginBottom: '8px' }}>
                  Color Palette
                </span>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }}>
                  {COLOR_PRESETS.map((preset) => {
                    const isSelected = currentColorPreset === preset.key;
                    return (
                      <button
                        key={preset.key}
                        type="button"
                        onClick={() => selectColorPreset(preset.key)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          padding: '8px 10px',
                          borderRadius: 'var(--radius)',
                          border: `2px solid ${isSelected ? 'var(--primary)' : 'var(--border)'}`,
                          background: isSelected ? 'color-mix(in oklab, var(--primary) 12%, transparent)' : 'transparent',
                          color: 'var(--foreground)',
                          fontSize: 'var(--text-xs)',
                          fontWeight: 500,
                          cursor: 'pointer',
                          textAlign: 'left',
                          transition: 'border-color var(--transition-fast), background var(--transition-fast)',
                        }}
                        onMouseEnter={(e) => {
                          if (!isSelected) {
                            e.currentTarget.style.borderColor = 'color-mix(in oklab, var(--border) 60%, var(--foreground))';
                            e.currentTarget.style.background = 'var(--accent)';
                          }
                        }}
                        onMouseLeave={(e) => {
                          if (!isSelected) {
                            e.currentTarget.style.borderColor = 'var(--border)';
                            e.currentTarget.style.background = 'transparent';
                          }
                        }}
                      >
                        <span
                          style={{
                            width: '16px',
                            height: '16px',
                            borderRadius: '50%',
                            background: preset.color,
                            flexShrink: 0,
                            boxShadow: '0 0 0 1px rgba(0,0,0,0.1)',
                          }}
                        />
                        <span>{preset.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3. Density */}
              <div>
                <span style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--foreground)', marginBottom: '8px' }}>
                  Density
                </span>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                  {DENSITY_OPTIONS.map((d) => {
                    const isSelected = currentDensity === d.key;
                    return (
                      <button
                        key={d.key}
                        type="button"
                        onClick={() => selectDensity(d.key)}
                        style={{
                          padding: '8px 6px',
                          borderRadius: 'var(--radius)',
                          border: `2px solid ${isSelected ? 'var(--primary)' : 'var(--border)'}`,
                          background: isSelected ? 'color-mix(in oklab, var(--primary) 12%, transparent)' : 'transparent',
                          color: isSelected ? 'var(--foreground)' : 'var(--muted-foreground)',
                          fontSize: 'var(--text-xs)',
                          fontWeight: 500,
                          cursor: 'pointer',
                          textAlign: 'center',
                          transition: 'border-color var(--transition-fast), background var(--transition-fast), color var(--transition-fast)',
                        }}
                        onMouseEnter={(e) => {
                          if (!isSelected) {
                            e.currentTarget.style.borderColor = 'color-mix(in oklab, var(--border) 60%, var(--foreground))';
                            e.currentTarget.style.background = 'var(--accent)';
                            e.currentTarget.style.color = 'var(--foreground)';
                          }
                        }}
                        onMouseLeave={(e) => {
                          if (!isSelected) {
                            e.currentTarget.style.borderColor = 'var(--border)';
                            e.currentTarget.style.background = 'transparent';
                            e.currentTarget.style.color = 'var(--muted-foreground)';
                          }
                        }}
                      >
                        {d.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
