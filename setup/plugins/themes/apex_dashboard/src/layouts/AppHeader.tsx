"use client";

import * as React from "react";
import { useTheme } from "../context/ThemeContext";
import { cn } from "../primitives/utils";

/* ─── Inline SVG icons ──────────────────────────────────────────────────── */

type SvgIconProps = {
  className?: string;
  style?: Record<string, string | number>;
};

function BellIcon({ className, style }: SvgIconProps) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  );
}

function SearchIcon({ className, style }: SvgIconProps) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.35-4.35" />
    </svg>
  );
}

function MoonIcon({ className, style }: SvgIconProps) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  );
}

function SunIcon({ className, style }: SvgIconProps) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
    </svg>
  );
}

function MonitorIcon({ className, style }: SvgIconProps) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="3" width="20" height="14" rx="2" />
      <path d="M8 21h8M12 17v4" />
    </svg>
  );
}

function MenuIcon({ className, style }: SvgIconProps) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <line x1="4" x2="20" y1="12" y2="12" />
      <line x1="4" x2="20" y1="6" y2="6" />
      <line x1="4" x2="20" y1="18" y2="18" />
    </svg>
  );
}

function ChevronDownIcon({ className, style }: SvgIconProps) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function LogOutIcon({ className, style }: SvgIconProps) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  );
}

function UserIcon({ className, style }: SvgIconProps) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

function SettingsIcon({ className, style }: SvgIconProps) {
  return (
    <svg className={className} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
      <circle cx="12" cy="12" r="3" />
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
  /** Two-letter initials for the avatar. */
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
  { id: 2, title: "Server alert", desc: "CPU usage above 90% on prod-1", time: "15m ago", unread: true },
  { id: 3, title: "Payment processed", desc: "$2,400 received from Acme Corp", time: "1h ago", unread: false },
];

const defaultUser: UserInfo = {
  name: "John Doe",
  email: "john@apex.io",
  initials: "JD",
  role: "Administrator",
};

/* ─── Component ─────────────────────────────────────────────────────────── */

export function AppHeader({
  onMobileMenuToggle,
  pageTitle = "Dashboard",
  notifications = defaultNotifications,
  user = defaultUser,
  actions,
}: AppHeaderProps) {
  const { theme, cycleTheme } = useTheme();
  const [userMenuOpen, setUserMenuOpen] = React.useState(false);
  const [notifOpen, setNotifOpen] = React.useState(false);
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => setMounted(true), []);

  const ThemeIcon = !mounted
    ? MonitorIcon
    : theme === "dark"
    ? MoonIcon
    : theme === "light"
    ? SunIcon
    : MonitorIcon;

  const unreadCount = notifications.filter((n) => n.unread).length;

  return (
    <header
      className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b px-6 backdrop-blur-sm"
      style={{
        background:
          "color-mix(in srgb, var(--color-background) 95%, transparent)",
        borderColor: "var(--color-border)",
      }}
    >
      {/* Mobile menu button */}
      <button
        onClick={onMobileMenuToggle}
        className="rounded-md p-1.5 transition-colors lg:hidden"
        style={{ color: "var(--color-muted-foreground)" }}
        aria-label="Open mobile menu"
      >
        <MenuIcon className="h-5 w-5" />
      </button>

      {/* Page title */}
      <div className="flex-1">
        <h1
          className="text-lg font-semibold"
          style={{ color: "var(--color-foreground)" }}
        >
          {pageTitle}
        </h1>
      </div>

      {/* Search */}
      <div
        className="hidden items-center gap-2 rounded-lg border px-3 py-2 text-sm md:flex"
        style={{
          borderColor: "var(--color-input)",
          background: "var(--color-background)",
          width: "16rem",
        }}
      >
        <SearchIcon
          className="h-4 w-4"
          style={{ color: "var(--color-muted-foreground)" }}
        />
        <input
          type="text"
          placeholder="Search..."
          className="flex-1 bg-transparent text-sm outline-none"
          style={{
            color: "var(--color-foreground)",
          }}
        />
        <kbd
          className="pointer-events-none rounded border px-1 py-0.5 font-mono text-[10px]"
          style={{
            color: "var(--color-muted-foreground)",
            borderColor: "var(--color-border)",
          }}
        >
          ⌘K
        </kbd>
      </div>

      {/* Theme toggle */}
      <button
        onClick={cycleTheme}
        className="rounded-lg p-2 transition-colors"
        style={{ color: "var(--color-muted-foreground)" }}
        title={`Theme: ${theme}`}
        aria-label="Toggle theme"
      >
        <ThemeIcon className="h-4 w-4" />
      </button>

      {/* Extra actions slot */}
      {actions}

      {/* Notifications */}
      <div className="relative">
        <button
          onClick={() => setNotifOpen(!notifOpen)}
          className="relative rounded-lg p-2 transition-colors"
          style={{ color: "var(--color-muted-foreground)" }}
          aria-label={`Notifications (${unreadCount} unread)`}
        >
          <BellIcon className="h-4 w-4" />
          {unreadCount > 0 && (
            <span
              className="absolute right-1 top-1 h-2 w-2 rounded-full"
              style={{ background: "var(--color-primary)" }}
            />
          )}
        </button>

        {notifOpen && (
          <>
            <div
              className="fixed inset-0 z-40"
              onClick={() => setNotifOpen(false)}
            />
            <div
              className="absolute right-0 top-full z-50 mt-2 w-80 overflow-hidden rounded-xl border shadow-lg"
              style={{
                background: "var(--color-popover)",
                borderColor: "var(--color-border)",
              }}
            >
              <div
                className="flex items-center justify-between border-b px-4 py-3"
                style={{ borderColor: "var(--color-border)" }}
              >
                <span
                  className="text-sm font-semibold"
                  style={{ color: "var(--color-foreground)" }}
                >
                  Notifications
                </span>
                <button
                  className="cursor-pointer text-xs font-medium hover:underline"
                  style={{ color: "var(--color-primary)" }}
                >
                  Mark all read
                </button>
              </div>
              <div className="max-h-72 overflow-y-auto">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className={cn(
                      "cursor-pointer border-b px-4 py-3 transition-colors last:border-0",
                    )}
                    style={{
                      borderColor:
                        "color-mix(in srgb, var(--color-border) 50%, transparent)",
                      background: n.unread
                        ? "color-mix(in srgb, var(--color-primary) 5%, transparent)"
                        : undefined,
                    }}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full"
                        style={{
                          background: n.unread
                            ? "var(--color-primary)"
                            : "transparent",
                        }}
                      />
                      <div className="min-w-0 flex-1">
                        <p
                          className="text-sm font-medium"
                          style={{ color: "var(--color-foreground)" }}
                        >
                          {n.title}
                        </p>
                        <p
                          className="mt-0.5 text-xs"
                          style={{ color: "var(--color-muted-foreground)" }}
                        >
                          {n.desc}
                        </p>
                        <p
                          className="mt-1 text-xs"
                          style={{
                            color:
                              "color-mix(in srgb, var(--color-muted-foreground) 70%, transparent)",
                          }}
                        >
                          {n.time}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <div
                className="border-t px-4 py-3"
                style={{ borderColor: "var(--color-border)" }}
              >
                <button
                  className="w-full text-center text-xs font-medium hover:underline"
                  style={{ color: "var(--color-primary)" }}
                >
                  View all notifications
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* User menu */}
      <div className="relative">
        <button
          onClick={() => setUserMenuOpen(!userMenuOpen)}
          className="flex items-center gap-2 rounded-lg px-2 py-1.5 transition-colors"
          style={{ color: "var(--color-foreground)" }}
        >
          <div
            className="flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold"
            style={{
              background:
                "color-mix(in srgb, var(--color-primary) 10%, transparent)",
              color: "var(--color-primary)",
            }}
          >
            {user.initials}
          </div>
          <div className="hidden flex-col text-left md:flex">
            <span
              className="text-sm font-medium"
              style={{ color: "var(--color-foreground)" }}
            >
              {user.name}
            </span>
            <span
              className="text-xs"
              style={{ color: "var(--color-muted-foreground)" }}
            >
              {user.role ?? user.email}
            </span>
          </div>
          <ChevronDownIcon
            className="hidden h-3 w-3 md:block"
            style={{ color: "var(--color-muted-foreground)" }}
          />
        </button>

        {userMenuOpen && (
          <>
            <div
              className="fixed inset-0 z-40"
              onClick={() => setUserMenuOpen(false)}
            />
            <div
              className="absolute right-0 top-full z-50 mt-2 w-52 overflow-hidden rounded-xl border py-1 shadow-lg"
              style={{
                background: "var(--color-popover)",
                borderColor: "var(--color-border)",
              }}
            >
              <div
                className="border-b px-4 py-3"
                style={{ borderColor: "var(--color-border)" }}
              >
                <p
                  className="text-sm font-medium"
                  style={{ color: "var(--color-foreground)" }}
                >
                  {user.name}
                </p>
                <p
                  className="text-xs"
                  style={{ color: "var(--color-muted-foreground)" }}
                >
                  {user.email}
                </p>
              </div>
              {[
                { icon: UserIcon, label: "Profile" },
                { icon: SettingsIcon, label: "Settings" },
              ].map((item) => (
                <button
                  key={item.label}
                  className="flex w-full items-center gap-2 px-4 py-2 text-sm transition-colors"
                  style={{ color: "var(--color-foreground)" }}
                >
                  <item.icon
                    className="h-4 w-4"
                    style={{ color: "var(--color-muted-foreground)" }}
                  />
                  {item.label}
                </button>
              ))}
              <div
                className="mt-1 border-t pt-1"
                style={{ borderColor: "var(--color-border)" }}
              >
                <button
                  className="flex w-full items-center gap-2 px-4 py-2 text-sm transition-colors"
                  style={{ color: "var(--color-destructive)" }}
                >
                  <LogOutIcon className="h-4 w-4" />
                  Sign out
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </header>
  );
}
