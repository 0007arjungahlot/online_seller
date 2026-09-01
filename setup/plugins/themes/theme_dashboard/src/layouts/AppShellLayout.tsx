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

const DashboardNavIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="7" height="9" rx="2" fill="currentColor" fillOpacity="0.2" />
    <rect x="14" y="3" width="7" height="5" rx="2" />
    <rect x="14" y="12" width="7" height="9" rx="2" fill="currentColor" fillOpacity="0.15" />
    <rect x="3" y="16" width="7" height="5" rx="2" />
  </svg>
);

const SalesNavIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4H6z" />
    <line x1="3" y1="6" x2="21" y2="6" />
    <path d="M16 10a4 4 0 01-8 0" fill="currentColor" fillOpacity="0.2" />
  </svg>
);

const AnalyticsNavIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 20h18" strokeWidth="2" />
    <path d="M18 16V8" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M12 16v-4" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M6 16v-2" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M4 11l5-5 4 4 7-7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <polyline points="16 3 20 3 20 7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const IntegrationsNavIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="7" height="7" rx="2" fill="currentColor" fillOpacity="0.2" />
    <rect x="14" y="3" width="7" height="7" rx="2" />
    <rect x="14" y="14" width="7" height="7" rx="2" fill="currentColor" fillOpacity="0.2" />
    <rect x="3" y="14" width="7" height="7" rx="2" />
    <path d="M6.5 10v4M10 6.5h4M17.5 10v4M10 17.5h4" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

const SettingsNavIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="3" fill="currentColor" fillOpacity="0.25" />
    <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" />
  </svg>
);

const UsersNavIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
    <circle cx="9" cy="7" r="4" fill="currentColor" fillOpacity="0.2" />
    <path d="M23 21v-2a4 4 0 00-3-3.87" />
    <path d="M16 3.13a4 4 0 010 7.75" />
  </svg>
);

const PaymentsNavIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
    <line x1="1" y1="10" x2="23" y2="10" />
    <circle cx="6" cy="15" r="1.5" fill="currentColor" />
    <circle cx="10" cy="15" r="1.5" fill="currentColor" fillOpacity="0.4" />
  </svg>
);

const DocsNavIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
    <polyline points="14 2 14 8 20 8" />
    <line x1="16" y1="13" x2="8" y2="13" />
    <line x1="16" y1="17" x2="8" y2="17" />
    <line x1="10" y1="9" x2="8" y2="9" />
  </svg>
);

const SecurityNavIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" fill="currentColor" fillOpacity="0.15" />
    <circle cx="12" cy="11" r="2" />
    <path d="M12 13v3" strokeLinecap="round" />
  </svg>
);

const SparkleNavIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 2L9.5 9.5 2 12l7.5 2.5L12 22l2.5-7.5L22 12l-7.5-2.5z" fill="currentColor" fillOpacity="0.2" />
  </svg>
);

function NavIcon({ icon, label }: { icon?: string; label: string }): React.JSX.Element {
  const key = `${icon ?? ''} ${label}`.toLowerCase();
  if (key.includes('home') || key.includes('overview') || key.includes('dashboard') || key.includes('main')) return <DashboardNavIcon />;
  if (key.includes('analytic') || key.includes('report') || key.includes('chart') || key.includes('telemetry')) return <AnalyticsNavIcon />;
  if (key.includes('sale') || key.includes('order') || key.includes('commerce') || key.includes('cart') || key.includes('product')) return <SalesNavIcon />;
  if (key.includes('plug') || key.includes('integrat') || key.includes('app') || key.includes('market') || key.includes('catalog') || key.includes('extension')) return <IntegrationsNavIcon />;
  if (key.includes('setting') || key.includes('config') || key.includes('prefer') || key.includes('admin') || key.includes('setup')) return <SettingsNavIcon />;
  if (key.includes('user') || key.includes('tenant') || key.includes('team') || key.includes('customer') || key.includes('member') || key.includes('org')) return <UsersNavIcon />;
  if (key.includes('pay') || key.includes('bill') || key.includes('invoice') || key.includes('financ') || key.includes('subscription')) return <PaymentsNavIcon />;
  if (key.includes('doc') || key.includes('api') || key.includes('log') || key.includes('guide')) return <DocsNavIcon />;
  if (key.includes('secur') || key.includes('key') || key.includes('secret') || key.includes('auth') || key.includes('permission')) return <SecurityNavIcon />;
  return <SparkleNavIcon />;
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
  { key: "blue", label: "Blue", color: "oklch(55% .19 240)" },
  { key: "violet", label: "Violet", color: "oklch(55% .19 280)" },
  { key: "rose", label: "Rose", color: "oklch(55% .19 350)" },
  { key: "orange", label: "Orange", color: "oklch(55% .19 50)" },
  { key: "slate", label: "Slate", color: "oklch(55% .02 260)" },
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

function MonitorIcon({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg className={className} style={style} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
      <line x1="8" y1="21" x2="16" y2="21" />
      <line x1="12" y1="17" x2="12" y2="21" />
    </svg>
  );
}

function SparklesIcon({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg className={className} style={style} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
    </svg>
  );
}

function ChevronDownIcon({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg className={className} style={style} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

function CheckIcon({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg className={className} style={style} width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function LayersIcon({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg className={className} style={style} width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <polygon points="12 2 2 7 12 12 22 7 12 2" />
      <polyline points="2 17 12 22 22 17" />
      <polyline points="2 12 12 17 22 12" />
    </svg>
  );
}

interface ThemeTemplateMeta {
  id: string;
  name: string;
  tagline: string;
  badge: string;
  color: string;
  gradient: string;
}

export type ShellLayout = 'sidebar' | 'sidebar-mini' | 'sidebar-compact' | 'sidebar-float' | 'topnav' | 'topnav-hybrid';

export interface ShellLayoutOption {
  key: ShellLayout;
  label: string;
  badge: string;
  description: string;
}

export const LAYOUT_OPTIONS: ShellLayoutOption[] = [
  { key: "sidebar", label: "Sidebar", badge: "Collapsible", description: "Default 260px collapsible rail" },
  { key: "sidebar-mini", label: "Mini", badge: "Fixed rail", description: "68px icon rail expanding on hover" },
  { key: "sidebar-compact", label: "Compact", badge: "Fixed rail", description: "88px stacked icon + label rail" },
  { key: "sidebar-float", label: "Floating", badge: "Collapsible", description: "Detached floating surface rail" },
  { key: "topnav", label: "Top nav", badge: "No rail", description: "Horizontal menu bar under header" },
  { key: "topnav-hybrid", label: "Hybrid", badge: "Fixed rail", description: "Top menu bar + mini icon rail" },
];

function LayoutSidebarIcon() {
  return (
    <svg width="22" height="16" viewBox="0 0 24 18" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="1" y="1" width="22" height="16" rx="2" stroke="currentColor" fill="none" />
      <path d="M8 1v16" stroke="currentColor" />
      <circle cx="4.5" cy="5" r="1.2" fill="currentColor" />
      <path d="M3 8.5h3.5M3 11.5h3.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

function LayoutMiniIcon() {
  return (
    <svg width="22" height="16" viewBox="0 0 24 18" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="1" y="1" width="22" height="16" rx="2" stroke="currentColor" fill="none" />
      <path d="M5.5 1v16" stroke="currentColor" />
      <circle cx="3.2" cy="4.5" r="0.9" fill="currentColor" />
      <circle cx="3.2" cy="8.5" r="0.9" fill="currentColor" />
      <circle cx="3.2" cy="12.5" r="0.9" fill="currentColor" />
    </svg>
  );
}

function LayoutCompactIcon() {
  return (
    <svg width="22" height="16" viewBox="0 0 24 18" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="1" y="1" width="22" height="16" rx="2" stroke="currentColor" fill="none" />
      <path d="M7 1v16" stroke="currentColor" />
      <circle cx="4" cy="4.5" r="0.9" fill="currentColor" />
      <rect x="2.5" y="6.8" width="3" height="1" rx="0.5" fill="currentColor" />
      <circle cx="4" cy="10.5" r="0.9" fill="currentColor" />
      <rect x="2.5" y="12.8" width="3" height="1" rx="0.5" fill="currentColor" />
    </svg>
  );
}

function LayoutFloatIcon() {
  return (
    <svg width="22" height="16" viewBox="0 0 24 18" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="1" y="1" width="22" height="16" rx="2" stroke="currentColor" strokeDasharray="1.5 1.5" />
      <rect x="2.5" y="2.5" width="6" height="13" rx="1.5" stroke="currentColor" fill="currentColor" fillOpacity="0.15" />
      <path d="M4 6h3M4 9h3M4 12h3" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
    </svg>
  );
}

function LayoutTopnavIcon() {
  return (
    <svg width="22" height="16" viewBox="0 0 24 18" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="1" y="1" width="22" height="16" rx="2" stroke="currentColor" fill="none" />
      <path d="M1 5.5h22" stroke="currentColor" />
      <rect x="3.5" y="2.5" width="3" height="1.8" rx="0.5" fill="currentColor" />
      <path d="M9 3.5h3M14 3.5h3" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
    </svg>
  );
}

function LayoutHybridIcon() {
  return (
    <svg width="22" height="16" viewBox="0 0 24 18" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="1" y="1" width="22" height="16" rx="2" stroke="currentColor" fill="none" />
      <path d="M1 5.5h22" stroke="currentColor" />
      <path d="M5.5 5.5v11.5" stroke="currentColor" />
      <rect x="2" y="2.5" width="2.5" height="1.8" rx="0.5" fill="currentColor" />
      <path d="M7 3.5h3M12 3.5h3" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
      <circle cx="3.2" cy="8.5" r="0.9" fill="currentColor" />
      <circle cx="3.2" cy="12.5" r="0.9" fill="currentColor" />
    </svg>
  );
}

const THEME_TEMPLATES: ThemeTemplateMeta[] = [
  {
    id: "apex-dashboard",
    name: "Apex Dashboard",
    tagline: "Classic Enterprise · Indigo & Sapphire",
    badge: "Enterprise",
    color: "#4338ca",
    gradient: "linear-gradient(135deg, #4338ca 0%, #06b6d4 100%)",
  },
  {
    id: "apexdashboard-shadcn",
    name: "Apex Dashboard Shadcn",
    tagline: "Modern Clean · Perceptual OKLCH",
    badge: "Modern",
    color: "oklch(55% 0.18 160)",
    gradient: "linear-gradient(135deg, oklch(55% 0.18 160) 0%, oklch(52% 0.19 240) 100%)",
  },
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
  const { scheme, resolvedScheme, setScheme, template, setTemplate } = useTheme();
  const isDark = resolvedScheme === 'dark';

  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try { return localStorage.getItem('sidebar-collapsed') === 'true'; } catch { return false; }
  });

  const [currentLayout, setCurrentLayout] = useState<ShellLayout>(() => {
    try { return (localStorage.getItem("apex-layout") as ShellLayout) || "sidebar"; } catch { return "sidebar"; }
  });
  const [draftLayout, setDraftLayout] = useState<ShellLayout>(currentLayout);
  const [sidebarHovered, setSidebarHovered] = useState(false);
  const [activeTopnavMenu, setActiveTopnavMenu] = useState<string | null>(null);

  const [activePath, setActivePath] = useState(
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );

  const [customizerOpen, setCustomizerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState(DEFAULT_NOTIFICATIONS);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [templateMenuOpen, setTemplateMenuOpen] = useState(false);

  const activeTemplate = THEME_TEMPLATES.find((t: ThemeTemplateMeta) => t.id === template) || THEME_TEMPLATES[1];

  const [currentColorPreset, setCurrentColorPreset] = useState<string>(() => {
    try { return localStorage.getItem("apex-color-preset") || "emerald"; } catch { return "emerald"; }
  });
  const [currentDensity, setCurrentDensity] = useState<string>(() => {
    try { return localStorage.getItem("apex-density") || "comfortable"; } catch { return "comfortable"; }
  });

  const [draftScheme, setDraftScheme] = useState<typeof scheme>(scheme);
  const [draftColorPreset, setDraftColorPreset] = useState<string>(currentColorPreset);
  const [draftDensity, setDraftDensity] = useState<string>(currentDensity);

  useEffect(() => {
    if (customizerOpen) {
      setDraftScheme(scheme);
      setDraftColorPreset(currentColorPreset);
      setDraftDensity(currentDensity);
      setDraftLayout(currentLayout);
    }
  }, [customizerOpen, scheme, currentColorPreset, currentDensity, currentLayout]);

  useEffect(() => {
    const handler = () => setActivePath(window.location.pathname);
    window.addEventListener('popstate', handler);
    return () => window.removeEventListener('popstate', handler);
  }, []);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.setAttribute("data-color-preset", currentColorPreset);
      if (document.body) {
        document.body.setAttribute("data-color-preset", currentColorPreset);
      }
      document.documentElement.classList.remove("density-compact", "density-comfortable", "density-spacious");
      document.documentElement.classList.add(`density-${currentDensity}`);

      document.documentElement.classList.remove('layout-sidebar', 'layout-sidebar-mini', 'layout-sidebar-compact', 'layout-sidebar-float', 'layout-topnav', 'layout-topnav-hybrid');
      document.documentElement.classList.add(`layout-${currentLayout}`);
      if (document.body) {
        document.body.classList.remove('layout-sidebar', 'layout-sidebar-mini', 'layout-sidebar-compact', 'layout-sidebar-float', 'layout-topnav', 'layout-topnav-hybrid');
        document.body.classList.add(`layout-${currentLayout}`);
      }
    }
  }, [currentColorPreset, currentDensity, currentLayout]);

  const toggleCollapse = useCallback(() => {
    setCollapsed((c) => {
      const next = !c;
      try { localStorage.setItem('sidebar-collapsed', String(next)); } catch { }
      return next;
    });
  }, []);

  const selectColorPreset = (preset: string) => {
    setCurrentColorPreset(preset);
    if (typeof document !== "undefined") {
      document.documentElement.setAttribute("data-color-preset", preset);
      if (document.body) {
        document.body.setAttribute("data-color-preset", preset);
      }
      try { localStorage.setItem("apex-color-preset", preset); } catch { }
    }
  };

  const selectDensity = (density: string) => {
    setCurrentDensity(density);
    if (typeof document !== "undefined") {
      document.documentElement.classList.remove("density-compact", "density-comfortable", "density-spacious");
      document.documentElement.classList.add(`density-${density}`);
      try { localStorage.setItem("apex-density", density); } catch { }
    }
  };

  const selectLayout = (layout: ShellLayout) => {
    setCurrentLayout(layout);
    if (typeof document !== "undefined") {
      document.documentElement.classList.remove('layout-sidebar', 'layout-sidebar-mini', 'layout-sidebar-compact', 'layout-sidebar-float', 'layout-topnav', 'layout-topnav-hybrid');
      document.documentElement.classList.add(`layout-${layout}`);
      if (document.body) {
        document.body.classList.remove('layout-sidebar', 'layout-sidebar-mini', 'layout-sidebar-compact', 'layout-sidebar-float', 'layout-topnav', 'layout-topnav-hybrid');
        document.body.classList.add(`layout-${layout}`);
      }
      try { localStorage.setItem("apex-layout", layout); } catch { }
    }
  };

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  };

  const unreadCount = notifications.filter((n) => n.unread).length;

  if (isLoading) return <LoadingSkeleton />;

  const isMini = currentLayout === 'sidebar-mini';
  const isCompact = currentLayout === 'sidebar-compact';
  const isFloating = currentLayout === 'sidebar-float';
  const isTopnav = currentLayout === 'topnav';
  const isHybrid = currentLayout === 'topnav-hybrid';

  let effectiveSidebarW = 'var(--sidebar-w, 260px)';
  if (isTopnav) {
    effectiveSidebarW = '0px';
  } else if (isCompact) {
    effectiveSidebarW = '88px';
  } else if (isMini || isHybrid) {
    effectiveSidebarW = sidebarHovered ? 'var(--sidebar-w, 260px)' : 'var(--sidebar-w-mini, 68px)';
  } else {
    effectiveSidebarW = collapsed ? 'var(--sidebar-w-mini, 68px)' : 'var(--sidebar-w, 260px)';
  }

  const isSidebarCollapsedState = (isMini || isHybrid) ? !sidebarHovered : (isCompact ? false : collapsed);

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

      {/* ── Sidebar Placeholder for Mini/Hybrid hover-over ── */}
      {(isMini || isHybrid) && (
        <div
          style={{
            width: 'var(--sidebar-w-mini)',
            minWidth: 'var(--sidebar-w-mini)',
            height: '100vh',
            flexShrink: 0,
          }}
        />
      )}

      {/* ── Sidebar ── */}
      {!isTopnav && (
        <aside
          data-slot="app-sidebar"
          className="shell-sidebar"
          onMouseEnter={() => (isMini || isHybrid) && setSidebarHovered(true)}
          onMouseLeave={() => (isMini || isHybrid) && setSidebarHovered(false)}
          style={{
            position: (isMini || isHybrid) ? 'absolute' : (isFloating ? 'relative' : 'relative'),
            left: 0,
            top: 0,
            width: effectiveSidebarW,
            minWidth: (isMini || isHybrid) ? undefined : effectiveSidebarW,
            height: isFloating ? 'calc(100vh - 1.5rem)' : '100vh',
            margin: isFloating ? '0.75rem 0 0.75rem 0.75rem' : 0,
            borderRadius: isFloating ? 'var(--radius-lg, 12px)' : 0,
            display: 'flex',
            flexDirection: 'column',
            background: 'var(--sidebar)',
            borderRight: isFloating ? 'none' : '1px solid var(--sidebar-border)',
            border: isFloating ? '1px solid var(--sidebar-border)' : undefined,
            boxShadow: (isMini || isHybrid) && sidebarHovered
              ? 'var(--shadow-2xl)'
              : (isFloating ? 'var(--shadow-lg)' : 'none'),
            overflow: 'visible',
            flexShrink: 0,
            zIndex: (isMini || isHybrid) && sidebarHovered ? 50 : 40,
            transition: 'width var(--transition-slow), min-width var(--transition-slow), box-shadow var(--transition-fast)',
          }}
        >
          {/* Floating Edge-Mounted Collapse Chevron Button (for sidebar and sidebar-float) */}
          {(!isCompact && !isMini && !isHybrid) && (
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
          )}

          {/* Logo Lockup */}
          <div style={{
            display: 'flex', alignItems: 'center',
            gap: '0.625rem',
            padding: isCompact ? '0 0.5rem' : '0 1rem',
            height: 'var(--header-h)',
            borderBottom: '1px solid var(--sidebar-border)',
            flexShrink: 0,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            boxSizing: 'border-box',
            justifyContent: isCompact ? 'center' : 'flex-start',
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
            {!isCompact && (
              <>
                <span
                  style={{
                    fontSize: 'var(--text-sm)',
                    fontWeight: 700,
                    color: 'var(--sidebar-foreground)',
                    letterSpacing: '-0.02em',
                    opacity: isSidebarCollapsedState ? 0 : 1,
                    transition: 'opacity var(--transition-fast)',
                  }}
                >
                  {portalName}
                </span>
                {portalBadge && !isSidebarCollapsedState && (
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
              </>
            )}
          </div>

          {/* Nav Sections */}
          <nav
            className="shell-scroll"
            style={{
              flex: 1, overflowY: 'auto', overflowX: 'hidden',
              padding: isCompact ? '0.75rem 0.25rem' : '0.75rem 0.5rem',
            }}
          >
            {navSections.map((section) =>
              section.items.length === 0 ? null : (
                <div key={section.label} style={{ marginBottom: isCompact ? '0.75rem' : '1.25rem' }}>
                  {!isCompact && (
                    <div
                      style={{
                        padding: '0 0.5rem 0.35rem',
                        fontSize: '10px', fontWeight: 700,
                        letterSpacing: '0.08em', textTransform: 'uppercase',
                        color: 'var(--sidebar-foreground)',
                        opacity: isSidebarCollapsedState ? 0 : 0.6,
                        transition: 'opacity var(--transition-fast)',
                        display: isSidebarCollapsedState ? 'none' : 'block',
                      }}
                    >
                      {section.label}
                    </div>
                  )}
                  {section.items.map((item) => {
                    const isActive = activePath === item.path ||
                      (item.path !== '/' && activePath.startsWith(item.path));
                    return (
                      <LinkComponent key={`${item.pluginId}:${item.path}`} to={item.path} style={{ display: 'block' }}>
                        <div
                          className={`shell-nav-item${isActive ? ' active' : ''}`}
                          onClick={() => setActivePath(item.path)}
                          title={item.label}
                          style={isCompact ? {
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            height: '3.4rem',
                            padding: '4px 2px',
                            gap: '2px',
                            textAlign: 'center',
                            borderRadius: 'var(--radius)',
                          } : undefined}
                        >
                          <span style={{
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            width: '1.25rem', flexShrink: 0,
                            color: isActive ? 'var(--sidebar-primary)' : 'var(--sidebar-foreground)',
                            opacity: isActive ? 1 : 0.7,
                          }}>
                            <NavIcon icon={item.icon} label={item.label} />
                          </span>
                          <span
                            style={{
                              flex: isCompact ? undefined : 1,
                              fontSize: isCompact ? '10px' : 'var(--text-sm)',
                              opacity: isSidebarCollapsedState ? 0 : 1,
                              transition: 'opacity var(--transition-fast)',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                              maxWidth: '100%',
                              textAlign: isCompact ? 'center' : 'left',
                            }}
                          >
                            {item.label}
                          </span>
                          {isActive && !isCompact && (
                            <span style={{
                              width: 3, height: '1rem', borderRadius: 2,
                              background: 'var(--sidebar-primary)', flexShrink: 0,
                              opacity: isSidebarCollapsedState ? 0 : 1,
                            }} />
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
      )}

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
          {/* Header left / Search / Brand inline for Topnav */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            {isTopnav && (
              <div
                data-slot="app-brand-inline"
                style={{
                  display: 'flex', alignItems: 'center', gap: '0.5rem',
                  marginRight: '0.5rem', flexShrink: 0,
                }}
              >
                <div style={{
                  width: 30, height: 30, borderRadius: 'var(--radius)',
                  background: 'var(--primary)',
                  color: 'var(--primary-foreground)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  flexShrink: 0,
                  boxShadow: 'var(--shadow-xs)',
                }}>
                  <ZapIcon />
                </div>
                <span style={{ fontSize: 'var(--text-sm)', fontWeight: 700, color: 'var(--foreground)' }}>
                  {portalName}
                </span>
                {portalBadge && (
                  <span
                    style={{
                      fontSize: '9px',
                      fontWeight: 700,
                      padding: '2px 6px',
                      borderRadius: 'calc(var(--radius) - 4px)',
                      background: `color-mix(in oklch, ${badgeColor} 18%, transparent)`,
                      color: badgeColor,
                      textTransform: 'uppercase',
                    }}
                  >
                    {portalBadge}
                  </span>
                )}
                <div style={{ height: '1.25rem', width: '1px', background: 'var(--border)', margin: '0 4px' }} />
              </div>
            )}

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
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            {headerRight}

            {/* ── Theme Template Selector Modern Popover ── */}
            <div style={{ position: 'relative' }}>
              <button
                type="button"
                id="theme-template-selector-btn"
                onClick={() => setTemplateMenuOpen(!templateMenuOpen)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  height: '2.15rem',
                  padding: '0 0.75rem',
                  borderRadius: 'var(--radius)',
                  border: '1px solid var(--border)',
                  background: 'var(--card)',
                  color: 'var(--foreground)',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  boxShadow: 'var(--shadow-sm)',
                  transition: 'all var(--transition-fast)',
                }}
                className="hover:border-[var(--primary)] hover:bg-[var(--accent)]"
                title="Switch Theme Engine"
                aria-expanded={templateMenuOpen}
                aria-haspopup="listbox"
              >
                {/* Theme Visual Dot / Swatch */}
                <span
                  style={{
                    width: '0.625rem',
                    height: '0.625rem',
                    borderRadius: '50%',
                    background: activeTemplate.gradient,
                    boxShadow: `0 0 8px ${activeTemplate.color}40`,
                    flexShrink: 0,
                  }}
                />
                <span>{activeTemplate.name}</span>
                <span
                  style={{
                    fontSize: '9px',
                    fontWeight: 700,
                    padding: '1px 5px',
                    borderRadius: 'calc(var(--radius) - 4px)',
                    background: 'color-mix(in oklch, var(--primary) 14%, transparent)',
                    color: 'var(--primary)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.04em',
                  }}
                >
                  {activeTemplate.badge}
                </span>
                <ChevronDownIcon
                  style={{
                    transform: templateMenuOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                    transition: 'transform var(--transition-fast)',
                    color: 'var(--muted-foreground)',
                    marginLeft: '2px',
                  }}
                />
              </button>

              {templateMenuOpen && (
                <>
                  {/* Backdrop */}
                  <div
                    style={{ position: 'fixed', inset: 0, zIndex: 99990 }}
                    onClick={() => setTemplateMenuOpen(false)}
                  />
                  {/* Menu popover */}
                  <div
                    style={{
                      position: 'absolute',
                      right: 0,
                      top: 'calc(100% + 6px)',
                      zIndex: 99991,
                      width: '300px',
                      borderRadius: 'calc(var(--radius) + 4px)',
                      border: '1px solid var(--border)',
                      background: 'var(--popover)',
                      color: 'var(--popover-foreground)',
                      boxShadow: 'var(--shadow-xl)',
                      padding: '0.45rem',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.3rem',
                    }}
                  >
                    <div
                      style={{
                        padding: '0.35rem 0.6rem 0.25rem',
                        fontSize: '10px',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.08em',
                        color: 'var(--muted-foreground)',
                      }}
                    >
                      Available Dashboard Themes
                    </div>
                    {THEME_TEMPLATES.map((item: ThemeTemplateMeta) => {
                      const isSelected = item.id === template;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setTemplate(item.id as any);
                            setTemplateMenuOpen(false);
                          }}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.75rem',
                            padding: '0.6rem 0.65rem',
                            borderRadius: 'var(--radius)',
                            border: isSelected ? '1px solid var(--primary)' : '1px solid transparent',
                            background: isSelected
                              ? 'color-mix(in oklch, var(--primary) 10%, transparent)'
                              : 'transparent',
                            cursor: 'pointer',
                            textAlign: 'left',
                            width: '100%',
                            transition: 'all var(--transition-fast)',
                          }}
                          className="hover:bg-[var(--accent)]"
                        >
                          {/* Left Swatch Preview */}
                          <div
                            style={{
                              width: '2rem',
                              height: '2rem',
                              borderRadius: 'calc(var(--radius) - 2px)',
                              background: item.gradient,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: '#ffffff',
                              flexShrink: 0,
                              boxShadow: `0 2px 8px ${item.color}30`,
                            }}
                          >
                            <LayersIcon />
                          </div>

                          {/* Content */}
                          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '1px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                              <span style={{ fontSize: '0.8125rem', fontWeight: isSelected ? 700 : 600, color: 'var(--foreground)' }}>
                                {item.name}
                              </span>
                              <span
                                style={{
                                  fontSize: '9px',
                                  fontWeight: 700,
                                  padding: '1px 5px',
                                  borderRadius: '3px',
                                  background: isSelected ? 'var(--primary)' : 'var(--muted)',
                                  color: isSelected ? 'var(--primary-foreground)' : 'var(--muted-foreground)',
                                  textTransform: 'uppercase',
                                }}
                              >
                                {item.badge}
                              </span>
                            </div>
                            <span style={{ fontSize: '0.6875rem', color: 'var(--muted-foreground)', lineHeight: 1.2 }}>
                              {item.tagline}
                            </span>
                          </div>

                          {/* Active Indicator Checkmark */}
                          {isSelected && (
                            <div style={{ color: 'var(--primary)', flexShrink: 0, display: 'flex', alignItems: 'center' }}>
                              <CheckIcon />
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>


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

        {/* ── Top Navigation Bar for topnav and topnav-hybrid ── */}
        {(isTopnav || isHybrid) && (
          <nav
            data-slot="app-topnav"
            style={{
              height: '42px',
              display: 'flex',
              alignItems: 'center',
              padding: '0 1.5rem',
              background: 'var(--card)',
              borderBottom: '1px solid var(--border)',
              flexShrink: 0,
              gap: '0.35rem',
              zIndex: 30,
              overflowX: 'auto',
            }}
          >
            {navSections.map((section) => {
              const isSectionActive = section.items.some(
                (item) => activePath === item.path || (item.path !== '/' && activePath.startsWith(item.path))
              );
              const isOpen = activeTopnavMenu === section.label;
              return (
                <div key={section.label} style={{ position: 'relative' }}>
                  <button
                    type="button"
                    onClick={() => setActiveTopnavMenu(isOpen ? null : section.label)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      padding: '0.35rem 0.65rem',
                      borderRadius: 'var(--radius)',
                      border: 'none',
                      background: isOpen || isSectionActive ? 'color-mix(in oklch, var(--primary) 12%, transparent)' : 'transparent',
                      color: isSectionActive ? 'var(--primary)' : 'var(--foreground)',
                      fontSize: 'var(--text-xs)',
                      fontWeight: isSectionActive ? 600 : 500,
                      cursor: 'pointer',
                      transition: 'all var(--transition-fast)',
                    }}
                  >
                    <span>{section.label}</span>
                    <ChevronDownIcon style={{ transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform var(--transition-fast)', opacity: 0.6 }} />
                  </button>

                  {isOpen && (
                    <>
                      <div
                        style={{ position: 'fixed', inset: 0, zIndex: 99980 }}
                        onClick={() => setActiveTopnavMenu(null)}
                      />
                      <div
                        style={{
                          position: 'absolute',
                          top: 'calc(100% + 4px)',
                          left: 0,
                          minWidth: '200px',
                          background: 'var(--popover)',
                          color: 'var(--popover-foreground)',
                          border: '1px solid var(--border)',
                          borderRadius: 'calc(var(--radius) + 2px)',
                          boxShadow: 'var(--shadow-xl)',
                          padding: '4px',
                          zIndex: 99981,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '2px',
                        }}
                      >
                        {section.items.map((item) => {
                          const isActive = activePath === item.path || (item.path !== '/' && activePath.startsWith(item.path));
                          return (
                            <LinkComponent key={`${item.pluginId}:${item.path}`} to={item.path} style={{ display: 'block' }}>
                              <button
                                type="button"
                                onClick={() => {
                                  setActivePath(item.path);
                                  setActiveTopnavMenu(null);
                                }}
                                className="shell-menu-item"
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '8px',
                                  background: isActive ? 'color-mix(in oklch, var(--primary) 12%, transparent)' : 'transparent',
                                  color: isActive ? 'var(--primary)' : 'var(--foreground)',
                                  fontWeight: isActive ? 600 : 500,
                                }}
                              >
                                <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '16px' }}>
                                  <NavIcon icon={item.icon} label={item.label} />
                                </span>
                                <span>{item.label}</span>
                              </button>
                            </LinkComponent>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </nav>
        )}

        {/* Content body */}
        <main
          className="shell-scroll"
          style={{
            flex: 1,
            overflowY: 'auto',
            overflowX: 'hidden',
            padding: 'clamp(1rem, 2.5vw, 2rem)',
            background: 'var(--background)',
            minWidth: 0,
            boxSizing: 'border-box',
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
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', flex: 1, overflowY: 'auto' }}>
              {/* 1. Theme Mode */}
              <div>
                <span style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--foreground)', marginBottom: '8px' }}>
                  Theme Mode
                </span>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px' }}>
                  {([
                    { key: "light", label: "Light", icon: <SunIcon /> },
                    { key: "dark", label: "Dark", icon: <MoonIcon /> },
                    { key: "system", label: "System", icon: <MonitorIcon /> },
                    { key: "default", label: "Default", icon: <SparklesIcon /> },
                  ] as const).map(({ key, label, icon }) => {
                    const isSelected = draftScheme === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        id={`theme-mode-${key}-btn`}
                        onClick={() => setDraftScheme(key)}
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '10px 4px',
                          borderRadius: 'var(--radius)',
                          border: `2px solid ${isSelected ? 'var(--primary)' : 'var(--border)'}`,
                          background: isSelected ? 'color-mix(in oklab, var(--primary) 12%, transparent)' : 'transparent',
                          color: isSelected ? 'var(--foreground)' : 'var(--muted-foreground)',
                          fontSize: 'var(--text-xs)',
                          fontWeight: 500,
                          cursor: 'pointer',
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
                        {icon}
                        <span>{label}</span>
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
                    const isSelected = draftColorPreset === preset.key;
                    return (
                      <button
                        key={preset.key}
                        type="button"
                        onClick={() => setDraftColorPreset(preset.key)}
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
                    const isSelected = draftDensity === d.key;
                    return (
                      <button
                        key={d.key}
                        type="button"
                        onClick={() => setDraftDensity(d.key)}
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

              {/* 4. Layout */}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span style={{ fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--foreground)' }}>
                    Layout
                  </span>
                  <span style={{ fontSize: '10px', color: 'var(--muted-foreground)' }}>
                    6 shell presets
                  </span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }}>
                  {LAYOUT_OPTIONS.map((opt) => {
                    const isSelected = draftLayout === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setDraftLayout(opt.key)}
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'flex-start',
                          padding: '8px 10px',
                          gap: '6px',
                          borderRadius: 'var(--radius)',
                          border: `2px solid ${isSelected ? 'var(--primary)' : 'var(--border)'}`,
                          background: isSelected ? 'color-mix(in oklab, var(--primary) 12%, transparent)' : 'transparent',
                          color: 'var(--foreground)',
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
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                          <div style={{ color: isSelected ? 'var(--primary)' : 'var(--muted-foreground)' }}>
                            {opt.key === 'sidebar' && <LayoutSidebarIcon />}
                            {opt.key === 'sidebar-mini' && <LayoutMiniIcon />}
                            {opt.key === 'sidebar-compact' && <LayoutCompactIcon />}
                            {opt.key === 'sidebar-float' && <LayoutFloatIcon />}
                            {opt.key === 'topnav' && <LayoutTopnavIcon />}
                            {opt.key === 'topnav-hybrid' && <LayoutHybridIcon />}
                          </div>
                          <span
                            style={{
                              fontSize: '9px',
                              fontWeight: 600,
                              padding: '1px 5px',
                              borderRadius: '3px',
                              background: isSelected ? 'var(--primary)' : 'var(--muted)',
                              color: isSelected ? 'var(--primary-foreground)' : 'var(--muted-foreground)',
                              textTransform: 'uppercase',
                            }}
                          >
                            {opt.badge}
                          </span>
                        </div>
                        <div>
                          <div style={{ fontSize: 'var(--text-xs)', fontWeight: 600 }}>{opt.label}</div>
                          <div style={{ fontSize: '10px', color: 'var(--muted-foreground)', lineHeight: 1.2, marginTop: '2px' }}>
                            {opt.description}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* ── Apply Theme Action Bar ── */}
            <div
              style={{
                marginTop: 'auto',
                paddingTop: '1.25rem',
                borderTop: '1px solid var(--border)',
                display: 'flex',
                gap: '0.75rem',
                flexShrink: 0,
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setDraftScheme(scheme);
                  setDraftColorPreset(currentColorPreset);
                  setDraftDensity(currentDensity);
                  setDraftLayout(currentLayout);
                  setCustomizerOpen(false);
                }}
                style={{
                  flex: 1,
                  padding: '0.65rem 1rem',
                  borderRadius: 'var(--radius)',
                  border: '1px solid var(--border)',
                  background: 'var(--muted)',
                  color: 'var(--foreground)',
                  fontSize: 'var(--text-xs)',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all var(--transition-fast)',
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                id="apply-theme-btn"
                onClick={() => {
                  setScheme(draftScheme);
                  selectColorPreset(draftColorPreset);
                  selectDensity(draftDensity);
                  selectLayout(draftLayout);
                  setCustomizerOpen(false);
                }}
                style={{
                  flex: 2,
                  padding: '0.65rem 1rem',
                  borderRadius: 'var(--radius)',
                  border: 'none',
                  background: 'var(--primary)',
                  color: 'var(--primary-foreground)',
                  fontSize: 'var(--text-xs)',
                  fontWeight: 600,
                  cursor: 'pointer',
                  boxShadow: 'var(--shadow-md)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                  transition: 'all var(--transition-fast)',
                }}
                className="hover:opacity-95"
              >
                <CheckIcon />
                <span>Apply Theme</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
