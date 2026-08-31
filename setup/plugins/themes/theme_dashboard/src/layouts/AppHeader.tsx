"use client";

import * as React from "react";
import { useTheme } from "../context/ThemeProvider";
import { cn } from "../primitives/utils";

/* ─── Inline SVG Icons ───────────────────────────────────────────────────── */

function MenuIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <line x1="4" x2="20" y1="12" y2="12" /><line x1="4" x2="20" y1="6" y2="6" /><line x1="4" x2="20" y1="18" y2="18" />
    </svg>
  );
}

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" /><line x1="21" x2="16.65" y1="21" y2="16.65" />
    </svg>
  );
}

function SunIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2" /><path d="M12 20v2" /><path d="m4.93 4.93 1.41 1.41" /><path d="m17.66 17.66 1.41 1.41" /><path d="M2 12h2" /><path d="M20 12h2" /><path d="m6.34 17.66-1.41 1.41" /><path d="m19.07 4.93-1.41 1.41" />
    </svg>
  );
}

function MoonIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  );
}

function PaletteIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z" />
      <circle cx="13.5" cy="6.5" r=".5" fill="currentColor" />
      <circle cx="17.5" cy="10.5" r=".5" fill="currentColor" />
      <circle cx="6.5" cy="12.5" r=".5" fill="currentColor" />
      <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" />
    </svg>
  );
}

function BellIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </svg>
  );
}

function CloseIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 6 6 18" /><path d="m6 6 12 12" />
    </svg>
  );
}

/* ─── Types ─────────────────────────────────────────────────────────────── */

export interface Notification {
  id: number;
  title: string;
  desc: string;
  time: string;
  unread: boolean;
}

export interface UserInfo {
  name: string;
  email: string;
  initials: string;
  role?: string;
}

export interface AppHeaderProps {
  onMobileMenuToggle: () => void;
  /** Page title string — replaces next/navigation usePathname(). */
  pageTitle?: string | undefined;
  notifications?: Notification[] | undefined;
  user?: UserInfo | undefined;
  /** Slot for extra right-side actions before the user menu. */
  actions?: React.ReactNode;
}

/* ─── Defaults ──────────────────────────────────────────────────────────── */

const defaultNotifications: Notification[] = [
  { id: 1, title: "New order received", desc: "Order #1234 placed by Sarah K.", time: "2m ago", unread: true },
  { id: 2, title: "Server alert", desc: "CPU usage at 45% (optimal)", time: "15m ago", unread: true },
  { id: 3, title: "Payment processed", desc: "$2,400 received from Acme Corp", time: "1h ago", unread: false },
];

const defaultUser: UserInfo = {
  name: "Aigars S.",
  email: "aigars@apex.io",
  initials: "AS",
  role: "Admin",
};

const COLOR_PRESETS = [
  { key: "emerald", label: "Emerald", swatch: "oklch(55% .175 160)" },
  { key: "blue",    label: "Blue",    swatch: "oklch(55% .19 240)" },
  { key: "violet",  label: "Violet",  swatch: "oklch(55% .19 280)" },
  { key: "rose",    label: "Rose",    swatch: "oklch(55% .19 350)" },
  { key: "orange",  label: "Orange",  swatch: "oklch(55% .19 50)" },
  { key: "slate",   label: "Slate",   swatch: "oklch(55% .02 260)" },
];

const DENSITY_OPTIONS = [
  { key: "compact", label: "Compact" },
  { key: "comfortable", label: "Comfortable" },
  { key: "spacious", label: "Spacious" },
];

/* ─── Component ─────────────────────────────────────────────────────────── */

export function AppHeader({
  onMobileMenuToggle,
  pageTitle = "Dashboard",
  notifications: initialNotifications = defaultNotifications,
  user = defaultUser,
  actions,
}: AppHeaderProps) {
  const { scheme, resolvedScheme, setScheme, template, setTemplate } = useTheme();
  const [notifications, setNotifications] = React.useState<Notification[]>(initialNotifications);
  const [userMenuOpen, setUserMenuOpen] = React.useState(false);
  const [notifOpen, setNotifOpen] = React.useState(false);
  const [customizerOpen, setCustomizerOpen] = React.useState(false);
  const [currentColorPreset, setCurrentColorPreset] = React.useState<string>(() => {
    try { return localStorage.getItem("apex-color-preset") || "emerald"; } catch { return "emerald"; }
  });
  const [currentDensity, setCurrentDensity] = React.useState<string>(() => {
    try { return localStorage.getItem("apex-density") || "comfortable"; } catch { return "comfortable"; }
  });

  const isDark = resolvedScheme === "dark";

  // Apply color preset
  const selectColorPreset = (preset: string) => {
    setCurrentColorPreset(preset);
    if (typeof document !== "undefined") {
      document.documentElement.setAttribute("data-color-preset", preset);
      try { localStorage.setItem("apex-color-preset", preset); } catch {}
    }
  };

  // Apply density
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

  return (
    <>
      <header
        className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[var(--border)] bg-[var(--background)]/80 px-4 backdrop-blur-xl sm:px-6"
      >
        <div className="flex items-center gap-3">
          {/* Mobile menu trigger */}
          <button
            onClick={onMobileMenuToggle}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--muted-foreground)] transition-colors hover:bg-[var(--accent)] hover:text-[var(--foreground)] lg:hidden"
            aria-label="Open menu"
          >
            <MenuIcon className="h-5 w-5" />
          </button>

          {/* Page Title */}
          <div className="flex items-center gap-3">
            <h1 className="text-base font-semibold tracking-tight text-[var(--foreground)] sm:text-lg">
              {pageTitle}
            </h1>
          </div>

          {/* Search Trigger */}
          <div className="relative hidden items-center ps-4 sm:flex">
            <div className="relative flex h-9 w-64 items-center rounded-lg border border-[var(--input)] bg-[var(--muted)]/40 ps-9 pe-4 text-start text-sm text-[var(--muted-foreground)] transition-colors hover:bg-[var(--muted)]/60">
              <SearchIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
              <input
                type="text"
                placeholder="Search anything..."
                className="w-full bg-transparent text-xs outline-none text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]"
              />
              <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-[var(--border)] bg-[var(--muted)] px-1.5 text-[10px] font-medium text-[var(--muted-foreground)]">
                ⌘K
              </kbd>
            </div>
          </div>
        </div>

        {/* Right side controls */}
        <div className="flex items-center gap-2">
          {/* Extra actions slot */}
          {actions}

          {/* Quick theme toggle */}
          {/* Theme Template Selector Dropdown */}
          <div className="flex items-center">
            <select
              value={template}
              onChange={(e) => setTemplate(e.target.value as any)}
              className="h-8 px-2 text-xs font-semibold rounded-lg border border-[var(--border)] bg-[var(--muted)] text-[var(--foreground)] cursor-pointer outline-none hover:border-[var(--primary)] transition-colors"
              title="Select Theme Template"
              aria-label="Select Theme Template"
            >
              <option value="apex-dashboard">Apex Dashboard</option>
              <option value="apexdashboard-shadcn">Apex Dashboard Shadcn</option>
            </select>
          </div>

          <button
            onClick={() => setScheme(isDark ? "light" : "dark")}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--muted-foreground)] transition-colors hover:bg-[var(--accent)] hover:text-[var(--foreground)]"
            title={`Toggle theme (current: ${scheme})`}
            aria-label="Toggle theme"
          >
            {isDark ? <SunIcon className="h-4 w-4" /> : <MoonIcon className="h-4 w-4" />}
          </button>

          {/* Theme Customizer Trigger */}
          <button
            onClick={() => setCustomizerOpen(true)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--muted-foreground)] transition-colors hover:bg-[var(--accent)] hover:text-[var(--foreground)]"
            title="Customize theme"
            aria-label="Customize theme"
          >
            <PaletteIcon className="h-4 w-4" />
          </button>

          {/* Notifications Button & Dropdown */}
          <div className="relative">
            <button
              onClick={() => setNotifOpen(!notifOpen)}
              className="relative flex h-8 w-8 items-center justify-center rounded-lg text-[var(--muted-foreground)] transition-colors hover:bg-[var(--accent)] hover:text-[var(--foreground)]"
              aria-label={`Notifications, ${unreadCount} unread`}
              aria-expanded={notifOpen}
            >
              <BellIcon className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[var(--destructive)]" />
              )}
            </button>

            {notifOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} />
                <div
                  className="absolute right-0 top-full z-50 mt-2 w-80 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--popover)] text-[var(--popover-foreground)] shadow-lg animate-in fade-in-0 zoom-in-95 duration-100"
                >
                  <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
                    <span className="text-sm font-semibold text-[var(--foreground)]">
                      Notifications
                    </span>
                    {unreadCount > 0 && (
                      <button
                        onClick={markAllRead}
                        className="text-xs font-medium text-[var(--primary)] hover:underline cursor-pointer"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="p-4 text-center text-xs text-[var(--muted-foreground)]">
                        No notifications
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className={cn(
                            "cursor-pointer border-b border-[var(--border)] px-4 py-3 transition-colors last:border-0 hover:bg-[var(--accent)]/50",
                            n.unread && "bg-[var(--accent)]/30"
                          )}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="space-y-0.5">
                              <p className="text-xs font-medium text-[var(--foreground)]">{n.title}</p>
                              <p className="text-[11px] text-[var(--muted-foreground)]">{n.desc}</p>
                            </div>
                            {n.unread && (
                              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--primary)] mt-1" />
                            )}
                          </div>
                          <span className="mt-1 block text-[10px] text-[var(--muted-foreground)]">{n.time}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="mx-1 h-6 w-px bg-[var(--border)]" />

          {/* User profile dropdown */}
          <div className="relative">
            <button
              onClick={() => setUserMenuOpen(!userMenuOpen)}
              className="ms-1 flex h-8 w-8 items-center justify-center rounded-full bg-[var(--primary)]/10 text-xs font-semibold text-[var(--primary)] transition-colors hover:bg-[var(--primary)]/20 cursor-pointer"
              aria-label="User menu"
              aria-expanded={userMenuOpen}
            >
              {user.initials}
            </button>

            {userMenuOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setUserMenuOpen(false)} />
                <div
                  className="absolute right-0 top-full z-50 mt-2 w-56 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--popover)] text-[var(--popover-foreground)] shadow-lg p-1 animate-in fade-in-0 zoom-in-95 duration-100"
                >
                  <div className="border-b border-[var(--border)] px-3 py-2.5">
                    <p className="text-xs font-semibold text-[var(--foreground)]">{user.name}</p>
                    <p className="text-[11px] text-[var(--muted-foreground)] truncate">{user.email}</p>
                  </div>
                  <div className="p-1 space-y-0.5">
                    <button
                      onClick={() => setUserMenuOpen(false)}
                      className="flex w-full items-center rounded-md px-2.5 py-1.5 text-xs text-[var(--foreground)] hover:bg-[var(--accent)] transition-colors cursor-pointer"
                    >
                      Profile & Account
                    </button>
                    <button
                      onClick={() => setUserMenuOpen(false)}
                      className="flex w-full items-center rounded-md px-2.5 py-1.5 text-xs text-[var(--foreground)] hover:bg-[var(--accent)] transition-colors cursor-pointer"
                    >
                      Settings
                    </button>
                    <div className="my-1 border-t border-[var(--border)]" />
                    <button
                      onClick={() => setUserMenuOpen(false)}
                      className="flex w-full items-center rounded-md px-2.5 py-1.5 text-xs text-[var(--destructive)] hover:bg-[var(--destructive)]/10 transition-colors cursor-pointer"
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

      {/* ── Slide-over Theme Customizer Drawer ── */}
      {customizerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity animate-in fade-in-0"
            onClick={() => setCustomizerOpen(false)}
          />
          <div
            className="relative z-50 flex h-full w-full max-w-sm flex-col border-s border-[var(--border)] bg-[var(--card)] text-[var(--card-foreground)] shadow-2xl p-6 overflow-y-auto animate-in slide-in-from-right duration-200"
          >
            <div className="flex items-center justify-between pb-4 border-b border-[var(--border)]">
              <div>
                <h3 className="text-base font-semibold text-[var(--foreground)]">Theme Customizer</h3>
                <p className="text-xs text-[var(--muted-foreground)]">Personalize colors, density, and mode.</p>
              </div>
              <button
                onClick={() => setCustomizerOpen(false)}
                className="rounded-md p-1.5 text-[var(--muted-foreground)] hover:bg-[var(--accent)] hover:text-[var(--foreground)]"
              >
                <CloseIcon className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-6 py-4">
              {/* Theme Mode */}
              <div className="space-y-2">
                <span className="text-xs font-semibold text-[var(--foreground)]">Mode</span>
                <div className="grid grid-cols-3 gap-2">
                  {(["light", "dark", "system"] as const).map((m) => (
                    <button
                      key={m}
                      onClick={() => setScheme(m)}
                      className={cn(
                        "flex flex-col items-center gap-1.5 rounded-lg border-2 p-2.5 text-xs font-medium capitalize transition-all cursor-pointer",
                        scheme === m
                          ? "border-[var(--primary)] bg-[var(--primary)]/5 text-[var(--primary)] font-semibold"
                          : "border-[var(--border)] text-[var(--muted-foreground)] hover:border-[var(--border)]/80"
                      )}
                    >
                      {m === "light" && <SunIcon className="h-4 w-4" />}
                      {m === "dark" && <MoonIcon className="h-4 w-4" />}
                      {m === "system" && <PaletteIcon className="h-4 w-4" />}
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              {/* Color Presets */}
              <div className="space-y-2">
                <span className="text-xs font-semibold text-[var(--foreground)]">Color Palette</span>
                <div className="grid grid-cols-3 gap-2">
                  {COLOR_PRESETS.map((preset) => (
                    <button
                      key={preset.key}
                      onClick={() => selectColorPreset(preset.key)}
                      className={cn(
                        "flex flex-col items-center gap-1.5 rounded-lg border-2 p-2.5 text-xs font-medium transition-all cursor-pointer",
                        currentColorPreset === preset.key
                          ? "border-[var(--primary)] bg-[var(--primary)]/5 text-[var(--primary)] font-semibold"
                          : "border-[var(--border)] text-[var(--muted-foreground)] hover:border-[var(--border)]/80"
                      )}
                    >
                      <span
                        className={cn(
                          "h-5 w-5 rounded-full",
                          currentColorPreset === preset.key && "ring-2 ring-[var(--primary)] ring-offset-2 ring-offset-[var(--background)]"
                        )}
                        style={{ backgroundColor: preset.swatch }}
                      />
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Density */}
              <div className="space-y-2">
                <span className="text-xs font-semibold text-[var(--foreground)]">Density</span>
                <div className="grid grid-cols-3 gap-2">
                  {DENSITY_OPTIONS.map((d) => (
                    <button
                      key={d.key}
                      onClick={() => selectDensity(d.key)}
                      className={cn(
                        "rounded-lg border-2 p-2 text-center text-xs font-medium transition-all cursor-pointer",
                        currentDensity === d.key
                          ? "border-[var(--primary)] bg-[var(--primary)]/5 text-[var(--primary)] font-semibold"
                          : "border-[var(--border)] text-[var(--muted-foreground)] hover:border-[var(--border)]/80"
                      )}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
