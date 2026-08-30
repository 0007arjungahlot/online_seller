import React, { useContext } from 'react';
import { OrchestratorState } from '../types/context';
import { OrchestratorStateContext } from './OrchestratorProvider';
import { TenantSwitcherReactContext } from '../core/switcher/useTenantSwitcher';
import { useSyncExternalStore } from 'react';
import { PluginSlot } from '../core/slots/PluginSlot';
import type { NavigationItem } from '../types/manifest';
import type { NavigationTree } from '../core/router/NavigationBuilder';

export type LinkComponent = React.ComponentType<{
  to: string;
  children: React.ReactNode;
  className?: string;
}>;

const DefaultLink: LinkComponent = ({ to, children, className }) => (
  <a href={to} className={className} style={{ textDecoration: 'none', color: 'inherit' }}>
    {children}
  </a>
);

export interface AppShellLayoutProps {
  /** Router-agnostic link component — pass Next.js `<Link>` or React
   * Router's `<Link>`. Defaults to a plain `<a>`. */
  LinkComponent?: LinkComponent;
  header?: React.ReactNode;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
}

const EMPTY_NAV_TREE: NavigationTree = {
  main: [],
  sales: [],
  integrations: [],
  settings: [],
};

function FullPageSkeleton(): React.JSX.Element {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100vh',
        fontFamily: 'var(--font-sans, system-ui, sans-serif)',
        backgroundColor: 'var(--color-background, #f9fafb)',
        color: 'var(--color-muted-foreground, #888)',
        flexDirection: 'column',
        gap: 12,
      }}
    >
      <div
        style={{
          width: 32,
          height: 32,
          border: '3px solid #e5e7eb',
          borderTopColor: 'var(--color-primary, #3b82f6)',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite',
        }}
      />
      <span style={{ fontSize: 14 }}>Loading portal...</span>
    </div>
  );
}

/** Generic nav icon — host can swap via icon registry in future. */
function NavItemIcon(): React.JSX.Element {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect width="7" height="7" x="3" y="3" rx="1" />
      <rect width="7" height="7" x="14" y="3" rx="1" />
      <rect width="7" height="7" x="14" y="14" rx="1" />
      <rect width="7" height="7" x="3" y="14" rx="1" />
    </svg>
  );
}

/**
 * Renders one labelled sidebar section, only when it has items.
 * Purely driven by what plugins registered in their manifests.
 */
function NavSection({
  label,
  items,
  Link,
}: {
  label: string;
  items: NavigationItem[];
  Link: LinkComponent;
}): React.JSX.Element | null {
  if (items.length === 0) return null;
  return (
    <div style={{ marginBottom: 20 }}>
      <div
        style={{
          padding: '0 12px 6px',
          fontSize: 11,
          fontWeight: 700,
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
          color: 'var(--color-muted-foreground, #71717a)',
        }}
      >
        {label}
      </div>
      <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
        {items.map((item) => (
          <li key={`${item.pluginId}:${item.path}`} style={{ marginBottom: 2 }}>
            <Link to={item.path}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '8px 12px',
                  borderRadius: 8,
                  fontSize: 14,
                  fontWeight: 500,
                  color: 'var(--color-foreground, #09090b)',
                  cursor: 'pointer',
                  transition: 'background 0.12s ease',
                }}
              >
                <span style={{ color: 'var(--color-muted-foreground, #71717a)', flexShrink: 0 }}>
                  <NavItemIcon />
                </span>
                <span>{item.label}</span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Inner layout shell — only rendered when OrchestratorState === Ready.
 * Sidebar content is 100% driven by plugin manifests via the navigationTree.
 * No nav items are ever hardcoded here.
 */
function ReadyShell({
  LinkComponent,
  header,
  headerRight,
  children,
}: Required<Omit<AppShellLayoutProps, 'header' | 'headerRight'>> & AppShellLayoutProps): React.JSX.Element {
  const switcher = useContext(TenantSwitcherReactContext);
  const navigationTree = useSyncExternalStore(
    (cb) => (switcher ? switcher.subscribe(cb) : () => {}),
    () => switcher?.getSnapshot().navigationTree ?? EMPTY_NAV_TREE,
    () => EMPTY_NAV_TREE,
  );

  return (
    <div
      style={{
        display: 'flex',
        minHeight: '100vh',
        fontFamily: 'var(--font-sans, system-ui, -apple-system, sans-serif)',
        backgroundColor: 'var(--color-background, #ffffff)',
        color: 'var(--color-foreground, #09090b)',
      }}
    >
      {/* ── Sidebar ────────────────────────────────────────────────────── */}
      <aside
        style={{
          width: 260,
          flexShrink: 0,
          borderRight: '1px solid var(--color-border, #e4e4e7)',
          padding: '20px 16px',
          display: 'flex',
          flexDirection: 'column',
          backgroundColor: 'var(--color-card, #fafafa)',
        }}
      >
        {/* Logo / portal name */}
        <div
          style={{
            padding: '0 8px 16px',
            fontWeight: 700,
            fontSize: 16,
            borderBottom: '1px solid var(--color-border, #e4e4e7)',
            marginBottom: 20,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <div
            style={{
              width: 12,
              height: 12,
              borderRadius: 4,
              backgroundColor: 'var(--color-primary, #3b82f6)',
              boxShadow: '0 0 8px var(--color-primary, #3b82f6)',
            }}
          />
          <span style={{ letterSpacing: '-0.01em' }}>Platform Portal</span>
        </div>

        {/* Nav sections — populated entirely from plugin manifests */}
        <nav style={{ flex: 1, overflowY: 'auto' }}>
          <NavSection label="Main"         items={navigationTree.main}         Link={LinkComponent} />
          <NavSection label="Sales"        items={navigationTree.sales}        Link={LinkComponent} />
          <NavSection label="Integrations" items={navigationTree.integrations} Link={LinkComponent} />
          <NavSection label="Settings"     items={navigationTree.settings}     Link={LinkComponent} />
        </nav>

        {/* Footer slot — plugins may contribute footer links */}
        <div
          style={{
            marginTop: 'auto',
            paddingTop: 16,
            borderTop: '1px solid var(--color-border, #e4e4e7)',
          }}
        >
          <PluginSlot name="nav.footer_links" />
        </div>
      </aside>

      {/* ── Main area ──────────────────────────────────────────────────── */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <header
          style={{
            borderBottom: '1px solid var(--color-border, #e4e4e7)',
            padding: '12px 28px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: 'var(--color-card, #fafafa)',
            minHeight: 56,
          }}
        >
          <div>{header ?? <span style={{ fontWeight: 600, fontSize: 14 }}>Overview</span>}</div>
          <div>{headerRight}</div>
        </header>
        <main
          style={{
            flex: 1,
            padding: '32px 28px',
            backgroundColor: 'var(--color-background, #ffffff)',
            overflowY: 'auto',
          }}
        >
          {children}
        </main>
      </div>
    </div>
  );
}

/**
 * Root portal shell layout. Reads OrchestratorState only.
 * Never hardcodes nav items — those come exclusively from plugin manifests.
 */
export function AppShellLayout({
  LinkComponent = DefaultLink,
  header,
  headerRight,
  children,
}: AppShellLayoutProps): React.JSX.Element | null {
  const orchestratorState = useContext(OrchestratorStateContext);

  if (orchestratorState === OrchestratorState.Loading) {
    return <FullPageSkeleton />;
  }

  return (
    <ReadyShell
      LinkComponent={LinkComponent}
      header={header}
      headerRight={headerRight}
    >
      {children}
    </ReadyShell>
  );
}
