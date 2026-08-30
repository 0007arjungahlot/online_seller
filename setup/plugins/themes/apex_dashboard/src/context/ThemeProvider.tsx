import React, { createContext, useContext, useEffect, useState } from 'react';

type ColorScheme = 'light' | 'dark' | 'system';

interface ThemeContextValue {
  scheme: ColorScheme;
  resolvedScheme: 'light' | 'dark';
  setScheme: (s: ColorScheme) => void;
}

const ThemeCtx = createContext<ThemeContextValue>({
  scheme: 'system',
  resolvedScheme: 'light',
  setScheme: () => {},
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
 * ThemeProvider — wraps the portal root and manages light/dark mode.
 * Apply `.dark` class to <html> for dark tokens, `.light` for light.
 *
 * @example
 * <ThemeProvider defaultScheme="system">
 *   <App />
 * </ThemeProvider>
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

  const setScheme = (s: ColorScheme) => {
    setSchemeState(s);
    try { localStorage.setItem('apex-theme', s); } catch {}
  };

  return (
    <ThemeCtx.Provider value={{ scheme, resolvedScheme, setScheme }}>
      {children}
    </ThemeCtx.Provider>
  );
}
