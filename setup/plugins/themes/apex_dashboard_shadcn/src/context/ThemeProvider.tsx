import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';

type ColorScheme = 'light' | 'dark' | 'system';

export interface ThemeContextValue {
  scheme: ColorScheme;
  resolvedScheme: 'light' | 'dark';
  setScheme: (s: ColorScheme) => void;
  // Aliases for compatibility
  theme: ColorScheme;
  resolvedTheme: 'light' | 'dark';
  setTheme: (s: ColorScheme) => void;
  cycleTheme: () => void;
}

const ThemeCtx = createContext<ThemeContextValue>({
  scheme: 'system',
  resolvedScheme: 'light',
  setScheme: () => {},
  theme: 'system',
  resolvedTheme: 'light',
  setTheme: () => {},
  cycleTheme: () => {},
});

export function useTheme(): ThemeContextValue {
  return useContext(ThemeCtx);
}

export interface ThemeProviderProps {
  /**
   * Initial colour scheme. Default: 'system' (respects OS preference).
   * Persisted to localStorage under key 'apex-theme'.
   */
  defaultScheme?: ColorScheme;
  children: React.ReactNode;
}

/**
 * ThemeProvider — wraps the portal root and manages light/dark mode,
 * color presets, and density settings.
 */
export function ThemeProvider({
  defaultScheme = 'system',
  children,
}: ThemeProviderProps): React.JSX.Element {
  const [scheme, setSchemeState] = useState<ColorScheme>(() => {
    try {
      return (localStorage.getItem('apex-theme') as ColorScheme) ?? defaultScheme;
    } catch {
      return defaultScheme;
    }
  });

  const [resolvedScheme, setResolvedScheme] = useState<'light' | 'dark'>('light');

  // Restore saved color preset & density on mount
  useEffect(() => {
    try {
      const savedPreset = localStorage.getItem('apex-color-preset');
      if (savedPreset) {
        document.documentElement.setAttribute('data-color-preset', savedPreset);
      }
      const savedDensity = localStorage.getItem('apex-density');
      if (savedDensity) {
        document.documentElement.classList.remove('density-compact', 'density-comfortable', 'density-spacious');
        document.documentElement.classList.add(`density-${savedDensity}`);
      }
    } catch {}
  }, []);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

    const resolve = () => {
      const resolved =
        scheme === 'system'
          ? mediaQuery.matches ? 'dark' : 'light'
          : scheme;
      setResolvedScheme(resolved);
      document.documentElement.classList.toggle('dark',  resolved === 'dark');
      document.documentElement.classList.toggle('light', resolved === 'light');
    };

    resolve();
    mediaQuery.addEventListener('change', resolve);
    return () => mediaQuery.removeEventListener('change', resolve);
  }, [scheme]);

  const setScheme = useCallback((s: ColorScheme) => {
    setSchemeState(s);
    try { localStorage.setItem('apex-theme', s); } catch {}
  }, []);

  const cycleTheme = useCallback(() => {
    setSchemeState((prev) => {
      const next = prev === 'light' ? 'dark' : prev === 'dark' ? 'system' : 'light';
      try { localStorage.setItem('apex-theme', next); } catch {}
      return next;
    });
  }, []);

  const value: ThemeContextValue = {
    scheme,
    resolvedScheme,
    setScheme,
    theme: scheme,
    resolvedTheme: resolvedScheme,
    setTheme: setScheme,
    cycleTheme,
  };

  return (
    <ThemeCtx.Provider value={value}>
      {children}
    </ThemeCtx.Provider>
  );
}
