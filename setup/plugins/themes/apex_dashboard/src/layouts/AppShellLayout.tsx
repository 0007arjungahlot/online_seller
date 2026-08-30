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

// ── SVG Icons (zero external deps) ───────────────────────────────────────────

const ChevronLeftIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M15 18l-6-6 6-6" />
  </svg>
);

const ChevronRightIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 18l6-6-6-6" />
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

/**
 * Theme-owned shell layout.
 *
 * Features:
 *   - Collapsible sidebar (smooth CSS transition, localStorage persistence)
 *   - Dark / light mode toggle button (via useTheme())
 *   - All sizing via CSS tokens using vw/vh/clamp — fully responsive
 *   - Active nav item highlight with accent bar indicator
 *   - Automatic icon selection from label keywords
 *   - Router-agnostic via LinkComponent prop
 *
 * @example
 * ```tsx
 * // In your portal App.tsx:
 * import { AppShellLayout, ThemeProvider } from '@platform/theme';
 * import { useNavigationTree } from '@platform/orchestrator';
 *
 * function Shell({ children }) {
 *   const navSections = useNavigationTree();
 *   return (
 *     <AppShellLayout
 *       navSections={navSections}
 *       LinkComponent={Link}
 *       portalName="Merchant Portal"
 *       portalBadge="Pro"
 *       headerRight={<TenantSelector />}
 *     >
 *       {children}
 *     </AppShellLayout>
 *   );
 * }
 * ```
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
  const { resolvedScheme, setScheme } = useTheme();
  const isDark = resolvedScheme === 'dark';

  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try { return localStorage.getItem('sidebar-collapsed') === 'true'; } catch { return false; }
  });

  const [activePath, setActivePath] = useState(
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );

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

  const toggleTheme = useCallback(() => {
    setScheme(isDark ? 'light' : 'dark');
  }, [isDark, setScheme]);

  if (isLoading) return <LoadingSkeleton />;

  const sidebarW = collapsed ? 'var(--sidebar-w-mini)' : 'var(--sidebar-w)';

  return (
    <div style={{
      display: 'flex', height: '100vh', width: '100vw',
      overflow: 'hidden',
      background: 'var(--background)', color: 'var(--foreground)',
      fontFamily: 'var(--font-sans)',
    }}>

      {/* Global transition styles */}
      <style>{`
        .shell-sidebar { transition: width var(--transition-slow), min-width var(--transition-slow); }
        .shell-nav-item:hover { background: var(--accent) !important; }
        .shell-nav-item.active { background: color-mix(in oklch, var(--primary) 14%, transparent) !important; }
        .shell-btn:hover { background: var(--accent) !important; color: var(--foreground) !important; }
        .shell-scroll::-webkit-scrollbar { width: 4px; }
        .shell-scroll::-webkit-scrollbar-track { background: transparent; }
        .shell-scroll::-webkit-scrollbar-thumb { background: var(--border); border-radius: 4px; }
        @keyframes shell-spin { to { transform: rotate(360deg); } }
      `}</style>

      {/* ── Sidebar ── */}
      <aside
        className="shell-sidebar"
        style={{
          width: sidebarW, minWidth: sidebarW,
          height: '100vh',
          display: 'flex', flexDirection: 'column',
          background: 'var(--sidebar, var(--card))',
          borderRight: '1px solid var(--sidebar-border, var(--border))',
          overflow: 'hidden', flexShrink: 0,
        }}
      >
        {/* Logo */}
        <div style={{
          display: 'flex', alignItems: 'center',
          gap: '0.625rem',
          padding: '0 1rem',
          height: 'var(--header-h)',
          borderBottom: '1px solid var(--sidebar-border, var(--border))',
          flexShrink: 0,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
        }}>
          <div style={{
            width: 10, height: 10, borderRadius: 3,
            background: 'var(--primary)',
            boxShadow: '0 0 10px color-mix(in oklch, var(--primary) 70%, transparent)',
            flexShrink: 0,
          }} />
          <span
            className="shell-text-clip"
            style={{
              fontSize: 'clamp(0.8rem, 1vw, 0.95rem)',
              fontWeight: 700,
              color: 'var(--sidebar-foreground, var(--foreground))',
              letterSpacing: '-0.02em',
              opacity: collapsed ? 0 : 1,
              transition: 'opacity var(--transition-fast)',
            }}
          >
            {portalName}
          </span>
        </div>

        {/* Nav */}
        <nav
          className="shell-scroll"
          style={{
            flex: 1, overflowY: 'auto', overflowX: 'hidden',
            padding: '0.625rem 0.375rem',
          }}
        >
          {navSections.map((section) =>
            section.items.length === 0 ? null : (
              <div key={section.label} style={{ marginBottom: '1rem' }}>
                <div
                  className="shell-text-clip"
                  style={{
                    padding: '0 0.5rem 0.3rem',
                    fontSize: 'var(--text-xs)', fontWeight: 700,
                    letterSpacing: '0.07em', textTransform: 'uppercase',
                    color: 'var(--muted-foreground)',
                    opacity: collapsed ? 0 : 1,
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
                        style={{
                          display: 'flex', alignItems: 'center',
                          gap: '0.625rem',
                          padding: '0 0.625rem',
                          height: '2.25rem',
                          borderRadius: '0.5rem',
                          fontSize: 'var(--text-sm)', fontWeight: 500,
                          color: isActive ? 'var(--primary)' : 'var(--sidebar-foreground, var(--foreground))',
                          cursor: 'pointer', marginBottom: 2,
                          background: isActive
                            ? 'color-mix(in oklch, var(--primary) 12%, transparent)'
                            : 'transparent',
                          transition: 'background var(--transition-fast), color var(--transition-fast)',
                          position: 'relative',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                        }}
                      >
                        <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '1.25rem', flexShrink: 0, color: isActive ? 'var(--primary)' : 'var(--muted-foreground)' }}>
                          <NavIcon icon={item.icon} label={item.label} />
                        </span>
                        <span
                          className="shell-text-clip"
                          style={{
                            flex: 1,
                            opacity: collapsed ? 0 : 1,
                            transition: 'opacity var(--transition-fast)',
                          }}
                        >
                          {item.label}
                        </span>
                        {isActive && (
                          <span style={{ width: 3, height: '1rem', borderRadius: 2, background: 'var(--primary)', flexShrink: 0, opacity: collapsed ? 0 : 1 }} />
                        )}
                      </div>
                    </LinkComponent>
                  );
                })}
              </div>
            )
          )}
        </nav>

        {/* Bottom controls */}
        <div style={{
          borderTop: '1px solid var(--sidebar-border, var(--border))',
          padding: '0.5rem 0.375rem',
          display: 'flex', flexDirection: 'column', gap: '0.25rem',
          flexShrink: 0,
        }}>
          {/* Dark/light toggle */}
          <button
            className="shell-btn"
            onClick={toggleTheme}
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            style={{
              display: 'flex', alignItems: 'center', gap: '0.625rem',
              padding: '0 0.625rem',
              height: '2.25rem',
              background: 'transparent', border: 'none', borderRadius: '0.5rem',
              cursor: 'pointer', color: 'var(--muted-foreground)',
              fontSize: 'var(--text-sm)', fontWeight: 500, width: '100%',
              transition: 'background var(--transition-fast), color var(--transition-fast)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '1.25rem', flexShrink: 0 }}>
              {isDark ? <SunIcon /> : <MoonIcon />}
            </span>
            <span
              className="shell-text-clip"
              style={{
                opacity: collapsed ? 0 : 1,
                transition: 'opacity var(--transition-fast)',
              }}
            >
              {isDark ? 'Light mode' : 'Dark mode'}
            </span>
          </button>

          {/* Collapse toggle */}
          <button
            className="shell-btn"
            onClick={toggleCollapse}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            style={{
              display: 'flex', alignItems: 'center', gap: '0.625rem',
              padding: '0 0.625rem',
              height: '2.25rem',
              background: 'transparent', border: 'none', borderRadius: '0.5rem',
              cursor: 'pointer', color: 'var(--muted-foreground)',
              fontSize: 'var(--text-sm)', fontWeight: 500, width: '100%',
              transition: 'background var(--transition-fast), color var(--transition-fast)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '1.25rem', flexShrink: 0 }}>
              {collapsed ? <ChevronRightIcon /> : <ChevronLeftIcon />}
            </span>
            <span
              className="shell-text-clip"
              style={{
                opacity: collapsed ? 0 : 1,
                transition: 'opacity var(--transition-fast)',
              }}
            >
              Collapse
            </span>
          </button>
        </div>
      </aside>


      {/* ── Main ── */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>

        {/* Header */}
        <header style={{
          height: 'var(--header-h)', minHeight: 'var(--header-h)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '0 clamp(1rem, 2vw, 1.75rem)',
          background: 'var(--card)',
          borderBottom: '1px solid var(--border)',
          flexShrink: 0, gap: '1rem',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', minWidth: 0 }}>
            <span style={{
              fontWeight: 700,
              fontSize: 'clamp(0.85rem, 1.1vw, 1rem)',
              color: 'var(--foreground)', whiteSpace: 'nowrap',
            }}>
              {portalName}
            </span>
            {portalBadge && (
              <span style={{
                fontSize: 'var(--text-xs)', fontWeight: 600,
                padding: '0.15rem 0.5rem', borderRadius: '999px',
                background: `color-mix(in oklch, ${badgeColor} 14%, transparent)`,
                color: badgeColor,
                border: `1px solid color-mix(in oklch, ${badgeColor} 28%, transparent)`,
                whiteSpace: 'nowrap',
              }}>
                {portalBadge}
              </span>
            )}
          </div>
          {headerRight && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
              {headerRight}
            </div>
          )}
        </header>

        {/* Content */}
        <main
          className="shell-scroll"
          style={{
            flex: 1, overflowY: 'auto', overflowX: 'hidden',
            padding: 'clamp(1rem, 2.5vh, 2rem) clamp(1rem, 2.5vw, 1.75rem)',
            background: 'var(--background)',
          }}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
