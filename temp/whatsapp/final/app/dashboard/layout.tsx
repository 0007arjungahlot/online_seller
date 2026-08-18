'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import { useState, useEffect } from 'react';
import { useFlowStore } from '@/lib/store';
import { useFontSize } from '@/hooks/use-font-size';
import { OnboardConnectionModal } from '@/components/modals/OnboardConnectionModal';
import { OnboardTenantModal } from '@/components/modals/OnboardTenantModal';
import { ShortcutEditorModal } from '@/components/modals/ShortcutEditorModal';
import { PhoneSelector } from '@/components/layout/PhoneSelector';
import { GlobalShortcutListener } from '@/components/layout/GlobalShortcutListener';
import {
  Workflow,
  Play,
  BarChart3,
  Users,
  Sun,
  Moon,
  Keyboard,
  Wifi,
  WifiOff,
  Plus,
  MessageSquare,
  ChevronLeft,
  ChevronRight,
  Menu,
  Sparkles,
  Layers,
  Activity,
  Sliders,
  LogOut,
  Bell,
  HelpCircle,
  LayoutTemplate,
  Languages,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Sheet, SheetContent } from '@/components/ui/sheet';

const NAV_GROUPS = [
  {
    label: 'Flows',
    items: [
      { label: 'Flow Builder', href: '/dashboard/flow-builder', icon: Workflow, badge: 'Editor' },
      { label: 'Test Simulator', href: '/dashboard/test-flow', icon: Play },
      { label: 'Templates', href: '/dashboard/templates', icon: LayoutTemplate, badge: 'Meta' },
      { label: 'Translations', href: '/dashboard/translations', icon: Languages, badge: 'i18n' },
    ],
  },
  {
    label: 'Insights',
    items: [
      { label: 'Analytics', href: '/dashboard/analytics', icon: BarChart3 },
      { label: 'Troubleshoot & Logs', href: '/dashboard/troubleshoot', icon: Activity, badge: 'Live' },
    ],
  },
  {
    label: 'Management',
    items: [
      { label: 'Tenants Overview', href: '/dashboard/tenants', icon: Users },
    ],
  },
];

function NavItem({
  label,
  href,
  icon: Icon,
  badge,
  isActive,
  collapsed,
}: {
  label: string;
  href: string;
  icon: React.ElementType;
  badge?: string;
  isActive: boolean;
  collapsed: boolean;
}) {
  return (
    <Link
      href={href}
      title={collapsed ? label : undefined}
      aria-current={isActive ? 'page' : undefined}
      className={cn(
        'group flex items-center gap-3 rounded-lg px-3 py-2 text-[0.8125rem] font-medium transition-all duration-150 cursor-pointer relative',
        isActive
          ? 'bg-primary/12 text-primary border border-primary/20'
          : 'text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground',
        collapsed && 'justify-center px-2'
      )}
    >
      {isActive && (
        <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 rounded-full bg-primary" />
      )}
      <div className="relative shrink-0">
        <Icon
          size={16}
          className={cn(
            'transition-colors',
            isActive
              ? 'text-primary'
              : 'text-sidebar-foreground/50 group-hover:text-sidebar-foreground'
          )}
        />
      </div>
      {!collapsed && (
        <>
          <span className="flex-1 truncate">{label}</span>
          {badge && (
            <Badge className="text-[0.5625rem] px-1.5 py-0 h-4 bg-primary/15 text-primary border-primary/25 border font-semibold">
              {badge}
            </Badge>
          )}
        </>
      )}
    </Link>
  );
}

function FontSizeControls({ collapsed }: { collapsed: boolean }) {
  const { canDecrease, canIncrease, decrease, increase, currentPx } = useFontSize();
  const btnCls =
    'flex items-center justify-center rounded-md w-7 h-7 text-muted-foreground hover:text-foreground hover:bg-sidebar-accent transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed shrink-0';
  return (
    <div
      className={cn('flex items-center gap-0.5', collapsed && 'flex-col')}
      title={`Interface Scale: ${currentPx}px`}
    >
      <button
        onClick={decrease}
        disabled={!canDecrease}
        className={btnCls}
        aria-label="Decrease font size"
        title={`Decrease font (${currentPx}px)`}
      >
        <span className="font-bold leading-none" style={{ fontSize: '0.7rem' }}>A</span>
        <span className="font-bold leading-none" style={{ fontSize: '0.5rem', marginBottom: '3px' }}>-</span>
      </button>
      <button
        onClick={increase}
        disabled={!canIncrease}
        className={btnCls}
        aria-label="Increase font size"
        title={`Increase font (${currentPx}px)`}
      >
        <span className="font-bold leading-none" style={{ fontSize: '0.95rem' }}>A</span>
        <span className="font-bold leading-none" style={{ fontSize: '0.5rem', marginBottom: '3px' }}>+</span>
      </button>
    </div>
  );
}

function ThemeToggle({ collapsed }: { collapsed: boolean }) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return <div className="w-7 h-7" />;
  const isDark = resolvedTheme === 'dark';
  return (
    <button
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className="flex items-center justify-center rounded-md w-7 h-7 text-muted-foreground hover:text-foreground hover:bg-sidebar-accent transition-colors cursor-pointer"
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      {isDark ? (
        <Sun size={15} className="shrink-0 text-warning" />
      ) : (
        <Moon size={15} className="shrink-0 text-primary" />
      )}
    </button>
  );
}

function SidebarContent({
  collapsed,
  pathname,
  onNavigate,
  onOpenConnect,
  onOpenShortcuts,
}: {
  collapsed: boolean;
  pathname: string;
  onNavigate?: () => void;
  onOpenConnect: () => void;
  onOpenShortcuts: () => void;
}) {
  const { supabaseConfig } = useFlowStore();
  const isConnected = !!supabaseConfig;

  return (
    <div className="flex flex-col h-full bg-sidebar select-none">
      {/* Brand Header */}
      <div
        className={cn(
          'flex items-center gap-3 px-4 py-3.5 border-b border-sidebar-border shrink-0',
          collapsed && 'justify-center px-2'
        )}
      >
        <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shrink-0 shadow-[0_0_0.875rem_oklch(0.60_0.20_255/0.45)]">
          <MessageSquare size={16} className="text-primary-foreground" />
        </div>
        {!collapsed && (
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-sidebar-foreground truncate font-display">
              WA Flow Engine
            </p>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span
                className={cn(
                  'w-1.5 h-1.5 rounded-full shrink-0',
                  isConnected ? 'bg-accent' : 'bg-destructive'
                )}
              />
              <span className="text-[0.625rem] font-semibold text-muted-foreground truncate">
                {isConnected ? 'Supabase Live' : 'Demo Mode'}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Nav List */}
      <nav
        className="flex-1 overflow-y-auto px-2 py-3 space-y-4"
        role="navigation"
        aria-label="Main navigation"
      >
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            {!collapsed && (
              <p className="text-[0.625rem] font-semibold text-muted-foreground uppercase tracking-widest px-3 mb-1.5">
                {group.label}
              </p>
            )}
            {collapsed && <Separator className="my-1 mx-1 bg-sidebar-border" />}
            <div className="space-y-0.5">
              {group.items.map((item) => (
                <div key={item.href} onClick={onNavigate}>
                  <NavItem
                    {...item}
                    isActive={pathname.startsWith(item.href)}
                    collapsed={collapsed}
                  />
                </div>
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="shrink-0 border-t border-sidebar-border">
        {/* User Block */}
        <div
          className={cn(
            'flex items-center gap-3 px-3 py-3',
            collapsed && 'justify-center px-2'
          )}
        >
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary/30 to-primary/10 border border-primary/20 flex items-center justify-center shrink-0 text-primary font-bold text-xs font-display">
            WA
          </div>
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-sidebar-foreground truncate">
                WhatsApp Admin
              </p>
              <p className="text-[0.625rem] text-muted-foreground truncate">
                {isConnected ? supabaseConfig?.url.replace('https://', '').split('.')[0] : 'Offline'}
              </p>
            </div>
          )}
        </div>

        {/* Controls Row: Font Scaler | Spacer | Shortcuts | Theme */}
        <div
          className={cn(
            'flex items-center gap-1 px-2 pb-3',
            collapsed ? 'flex-col items-center' : 'flex-row'
          )}
        >
          <FontSizeControls collapsed={collapsed} />
          {!collapsed && <div className="flex-1" />}
          <button
            onClick={onOpenShortcuts}
            title="Keyboard Shortcuts"
            className="flex items-center justify-center rounded-md w-7 h-7 text-muted-foreground hover:text-foreground hover:bg-sidebar-accent transition-colors cursor-pointer"
            aria-label="Shortcuts"
          >
            <Keyboard size={15} className="shrink-0" />
          </button>
          <ThemeToggle collapsed={collapsed} />
          <button
            onClick={onOpenConnect}
            title={isConnected ? 'Supabase Settings' : 'Connect to Supabase'}
            className={cn(
              'flex items-center justify-center rounded-md w-7 h-7 transition-colors cursor-pointer',
              isConnected
                ? 'text-muted-foreground hover:text-primary hover:bg-primary/10'
                : 'text-destructive hover:bg-destructive/10'
            )}
            aria-label="Supabase Connection"
          >
            {isConnected ? <Wifi size={15} /> : <WifiOff size={15} />}
          </button>
        </div>
      </div>
    </div>
  );
}

function HeaderBar({
  collapsed,
  onToggleCollapsed,
  onMobileOpen,
  onOpenConnect,
  onOpenOnboard,
  onOpenShortcuts,
}: {
  collapsed: boolean;
  onToggleCollapsed: () => void;
  onMobileOpen: () => void;
  onOpenConnect: () => void;
  onOpenOnboard: () => void;
  onOpenShortcuts: () => void;
}) {
  const pathname = usePathname();
  const { supabaseConfig, activePhone, currentFlowName, isDirty } = useFlowStore();
  const isConnected = !!supabaseConfig;

  let currentTitle = 'Overview';
  if (pathname.includes('/flow-builder')) currentTitle = 'Flow Builder';
  else if (pathname.includes('/test-flow')) currentTitle = 'Test Simulator';
  else if (pathname.includes('/analytics')) currentTitle = 'Analytics';
  else if (pathname.includes('/tenants')) currentTitle = 'Tenants';

  return (
    <header className="sticky top-0 z-30 h-12 shrink-0 flex items-center justify-between px-4 bg-background/80 backdrop-blur-md border-b border-border/60">
      {/* Left: Collapse Button + Breadcrumbs */}
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleCollapsed}
          className="hidden md:flex items-center justify-center w-7 h-7 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
        </button>
        <button
          onClick={onMobileOpen}
          className="md:hidden flex items-center justify-center w-7 h-7 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
          aria-label="Open navigation"
        >
          <Menu size={18} />
        </button>
        <Separator orientation="vertical" className="h-4 hidden md:block" />
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <MessageSquare size={12} className="text-primary shrink-0" />
          <span className="hidden sm:inline">WA Flow</span>
          <ChevronRight size={12} className="text-muted-foreground/60" />
          <span className="text-foreground font-semibold font-display">{currentTitle}</span>
        </div>

        {pathname.includes('/flow-builder') && (
          <div className="hidden lg:flex items-center gap-2 pl-2 text-xs border-l border-border ml-2">
            <span className="font-medium text-foreground truncate max-w-[160px]">
              {currentFlowName}
            </span>
            {isDirty && (
              <Badge variant="warning" className="text-[0.5625rem] px-1.5 py-0 h-4">
                Unsaved
              </Badge>
            )}
          </div>
        )}
      </div>

      {/* Right: Phone Selector + Live Pill + Actions + Avatar */}
      <div className="flex items-center gap-2">
        {isConnected && <PhoneSelector />}

        {/* Supabase Connection Pill */}
        <button
          onClick={onOpenConnect}
          title={
            isConnected
              ? `Connected: ${supabaseConfig?.url.replace('https://', '').split('.')[0]}`
              : 'Supabase Offline — Click to configure'
          }
          className={cn(
            'flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border transition-all cursor-pointer',
            isConnected
              ? 'bg-accent/10 border-accent/25 text-accent hover:bg-accent/20'
              : 'bg-destructive/10 border-destructive/25 text-destructive hover:bg-destructive/20'
          )}
        >
          {isConnected ? <Wifi size={11} /> : <WifiOff size={11} />}
          <span className="hidden md:inline">{isConnected ? 'Live' : 'Connect'}</span>
        </button>

        {/* Onboard New Tenant */}
        <button
          onClick={onOpenOnboard}
          title="Onboard new tenant / WhatsApp number"
          className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border border-border bg-card hover:bg-muted text-foreground transition-all cursor-pointer"
        >
          <Plus size={12} className="text-primary" />
          <span className="hidden sm:inline">Onboard</span>
        </button>

        {/* Shortcuts */}
        <button
          onClick={onOpenShortcuts}
          title="Keyboard shortcuts"
          className="hidden sm:flex items-center justify-center w-7 h-7 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
          aria-label="Shortcuts"
        >
          <Keyboard size={14} />
        </button>

        {/* User avatar */}
        <div
          onClick={onOpenConnect}
          className="w-7 h-7 rounded-md bg-gradient-to-br from-primary/30 to-primary/10 border border-primary/20 flex items-center justify-center text-primary font-bold text-xs font-display cursor-pointer hover:border-primary/40 transition-colors"
          aria-label="Account details"
        >
          W
        </div>
      </div>
    </header>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { supabaseConfig, isFullscreen, setIsFullscreen } = useFlowStore();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [connectOpen, setConnectOpen] = useState(false);
  const [onboardOpen, setOnboardOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  // Exit fullscreen on Escape
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFullscreen, setIsFullscreen]);

  const isFullBleedPage = pathname.includes('/flow-builder');

  return (
    <div className="flex h-dvh overflow-hidden bg-background">
      <GlobalShortcutListener />

      {/* Desktop Sidebar (hidden when in Fullscreen mode) */}
      <aside
        className={cn(
          isFullscreen ? 'hidden' : 'hidden md:flex',
          'flex-col border-r border-sidebar-border bg-sidebar transition-all duration-300 ease-in-out shrink-0 relative',
          collapsed ? 'w-[3.75rem]' : 'w-[14.25rem]'
        )}
      >
        <SidebarContent
          collapsed={collapsed}
          pathname={pathname}
          onOpenConnect={() => setConnectOpen(true)}
          onOpenShortcuts={() => setShortcutsOpen(true)}
        />
        <div className="absolute inset-y-0 right-0 w-px bg-gradient-to-b from-transparent via-primary/20 to-transparent pointer-events-none" />
      </aside>

      {/* Mobile Drawer */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="p-0 w-[14.25rem] bg-sidebar border-sidebar-border">
          <SidebarContent
            collapsed={false}
            pathname={pathname}
            onNavigate={() => setMobileOpen(false)}
            onOpenConnect={() => { setMobileOpen(false); setConnectOpen(true); }}
            onOpenShortcuts={() => { setMobileOpen(false); setShortcutsOpen(true); }}
          />
        </SheetContent>
      </Sheet>

      {/* Main App Container */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <HeaderBar
          collapsed={collapsed}
          onToggleCollapsed={() => setCollapsed((c) => !c)}
          onMobileOpen={() => setMobileOpen(true)}
          onOpenConnect={() => setConnectOpen(true)}
          onOpenOnboard={() => setOnboardOpen(true)}
          onOpenShortcuts={() => setShortcutsOpen(true)}
        />
        <main
          id="main-content"
          role="main"
          className={cn(
            'flex-1 min-w-0 overflow-hidden flex flex-col',
            !isFullBleedPage && 'overflow-y-auto'
          )}
        >
          <div key={pathname} className="flex-1 flex flex-col min-w-0 min-h-0 animate-in fade-in zoom-in-[0.99] duration-150 ease-out">
            {isFullBleedPage ? (
              children
            ) : (
              <div className="p-4 md:p-6 pb-8 max-w-[87.5rem] mx-auto w-full flex-1">
                {children}
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Modals */}
      <OnboardConnectionModal open={connectOpen} onClose={() => setConnectOpen(false)} />
      <OnboardTenantModal open={onboardOpen} onClose={() => setOnboardOpen(false)} />
      <ShortcutEditorModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
    </div>
  );
}
