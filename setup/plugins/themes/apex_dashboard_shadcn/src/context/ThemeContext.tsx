"use client";

import * as React from "react";

/* ─── Types ─────────────────────────────────────────────────────────────── */

export type Theme = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

export interface ThemeContextValue {
  /** The currently selected preference ("system" | "light" | "dark"). */
  theme: Theme;
  /** The effective applied theme after resolving "system". */
  resolvedTheme: ResolvedTheme;
  /** Set an explicit theme preference. */
  setTheme: (theme: Theme) => void;
  /** Cycle: light → dark → system → light. */
  cycleTheme: () => void;
}

/* ─── Context ───────────────────────────────────────────────────────────── */

const ThemeContext = React.createContext<ThemeContextValue | null>(null);
ThemeContext.displayName = "ApexThemeContext";

const STORAGE_KEY = "apex-theme";
const DATA_ATTR = "data-theme";

function getSystemTheme(): ResolvedTheme {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function resolveTheme(theme: Theme): ResolvedTheme {
  return theme === "system" ? getSystemTheme() : theme;
}

function applyTheme(resolved: ResolvedTheme): void {
  const root = document.documentElement;
  if (resolved === "dark") {
    root.setAttribute(DATA_ATTR, "dark");
  } else {
    root.removeAttribute(DATA_ATTR);
  }
}

/* ─── Provider ──────────────────────────────────────────────────────────── */

export interface ThemeProviderProps {
  children: React.ReactNode;
  /** Default theme when no localStorage value exists. @default "system" */
  defaultTheme?: Theme;
  /** Storage key override. @default "apex-theme" */
  storageKey?: string;
}

export function ThemeProvider({
  children,
  defaultTheme = "system",
  storageKey = STORAGE_KEY,
}: ThemeProviderProps) {
  const [theme, setThemeState] = React.useState<Theme>(() => {
    if (typeof window === "undefined") return defaultTheme;
    return (localStorage.getItem(storageKey) as Theme | null) ?? defaultTheme;
  });

  const [resolvedTheme, setResolvedTheme] = React.useState<ResolvedTheme>(
    () => resolveTheme(theme)
  );

  // Apply theme to DOM whenever it changes.
  React.useEffect(() => {
    const resolved = resolveTheme(theme);
    setResolvedTheme(resolved);
    applyTheme(resolved);
  }, [theme]);

  // Track system preference changes when theme === "system".
  React.useEffect(() => {
    if (theme !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = (e: MediaQueryListEvent) => {
      const resolved: ResolvedTheme = e.matches ? "dark" : "light";
      setResolvedTheme(resolved);
      applyTheme(resolved);
    };
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, [theme]);

  const setTheme = React.useCallback(
    (next: Theme) => {
      localStorage.setItem(storageKey, next);
      setThemeState(next);
    },
    [storageKey]
  );

  const cycleTheme = React.useCallback(() => {
    const cycle: Theme[] = ["light", "dark", "system"];
    const idx = cycle.indexOf(theme);
    setTheme(cycle[(idx + 1) % cycle.length]);
  }, [theme, setTheme]);

  const value = React.useMemo<ThemeContextValue>(
    () => ({ theme, resolvedTheme, setTheme, cycleTheme }),
    [theme, resolvedTheme, setTheme, cycleTheme]
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

/* ─── Hook ──────────────────────────────────────────────────────────────── */

export function useTheme(): ThemeContextValue {
  const ctx = React.useContext(ThemeContext);
  if (!ctx) {
    throw new Error(
      "[apex-theme-plugin] useTheme must be used inside <ThemeProvider>"
    );
  }
  return ctx;
}
