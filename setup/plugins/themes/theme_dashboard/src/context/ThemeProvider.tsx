import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';

export type ThemeTemplate = 'apex-dashboard' | 'apexdashboard-shadcn';
export type ColorScheme = 'light' | 'dark' | 'system' | 'default';

export interface ThemeContextValue {
  scheme: ColorScheme;
  resolvedScheme: 'light' | 'dark';
  setScheme: (s: ColorScheme) => void;
  // Template management (Apex Dashboard vs Apex Dashboard Shadcn)
  template: ThemeTemplate;
  setTemplate: (t: ThemeTemplate) => void;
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
  template: 'apexdashboard-shadcn',
  setTemplate: () => {},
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
  defaultTemplate?: ThemeTemplate;
  children: React.ReactNode;
}

/**
 * ThemeProvider — wraps the portal root and manages template selection (Apex Dashboard vs Apex Dashboard Shadcn),
 * light/dark mode, and color presets.
 */
export function ThemeProvider({
  defaultScheme = 'system',
  defaultTemplate = 'apexdashboard-shadcn',
  children,
}: ThemeProviderProps): React.JSX.Element {
  const [scheme, setSchemeState] = useState<ColorScheme>(() => {
    try {
      return (localStorage.getItem('apex-theme') as ColorScheme) ?? defaultScheme;
    } catch {
      return defaultScheme;
    }
  });

  const [template, setTemplateState] = useState<ThemeTemplate>(() => {
    try {
      return (localStorage.getItem('apex-template') as ThemeTemplate) ?? defaultTemplate;
    } catch {
      return defaultTemplate;
    }
  });

  const [resolvedScheme, setResolvedScheme] = useState<'light' | 'dark'>('light');

  // Apply template attribute to document
  useEffect(() => {
    const applyTemplate = (tpl: ThemeTemplate) => {
      const engine = tpl === 'apex-dashboard' ? 'apex' : 'shadcn';
      document.documentElement.setAttribute('data-template', tpl);
      document.documentElement.setAttribute('data-theme-engine', engine);
      if (document.body) {
        document.body.setAttribute('data-template', tpl);
        document.body.setAttribute('data-theme-engine', engine);
      }
    };
    applyTemplate(template);
  }, [template]);

  // Restore saved color preset & density on mount
  useEffect(() => {
    try {
      const savedPreset = localStorage.getItem('apex-color-preset');
      if (savedPreset) {
        document.documentElement.setAttribute('data-color-preset', savedPreset);
        if (document.body) document.body.setAttribute('data-color-preset', savedPreset);
      }
      const savedDensity = localStorage.getItem('apex-density');
      if (savedDensity) {
        document.documentElement.classList.remove('density-compact', 'density-comfortable', 'density-spacious');
        document.documentElement.classList.add(`density-${savedDensity}`);
      }
      const savedLayout = localStorage.getItem('apex-layout');
      if (savedLayout && ["sidebar", "sidebar-mini", "sidebar-compact", "sidebar-float", "topnav", "topnav-hybrid"].includes(savedLayout)) {
        document.documentElement.classList.remove('layout-sidebar', 'layout-sidebar-mini', 'layout-sidebar-compact', 'layout-sidebar-float', 'layout-topnav', 'layout-topnav-hybrid');
        document.documentElement.classList.add(`layout-${savedLayout}`);
        if (document.body) {
          document.body.classList.remove('layout-sidebar', 'layout-sidebar-mini', 'layout-sidebar-compact', 'layout-sidebar-float', 'layout-topnav', 'layout-topnav-hybrid');
          document.body.classList.add(`layout-${savedLayout}`);
        }
      } else {
        document.documentElement.classList.add('layout-sidebar');
        if (document.body) document.body.classList.add('layout-sidebar');
      }
    } catch {}
  }, []);

  useEffect(() => {
    const getSystemOSScheme = (): 'light' | 'dark' => {
      if (typeof window !== 'undefined' && window.matchMedia) {
        return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      }
      return 'light';
    };

    const getDayNightScheme = (): 'light' | 'dark' => {
      const hour = new Date().getHours();
      return hour >= 6 && hour < 18 ? 'light' : 'dark';
    };

    const resolve = () => {
      let resolved: 'light' | 'dark';
      if (scheme === 'default') {
        resolved = getDayNightScheme();
      } else if (scheme === 'system') {
        resolved = getSystemOSScheme();
      } else if (scheme === 'dark') {
        resolved = 'dark';
      } else {
        resolved = 'light';
      }

      setResolvedScheme(resolved);
      document.documentElement.classList.toggle('dark',  resolved === 'dark');
      document.documentElement.classList.toggle('light', resolved === 'light');
      document.documentElement.setAttribute('data-theme', resolved);
      if (document.body) {
        document.body.classList.toggle('dark',  resolved === 'dark');
        document.body.classList.toggle('light', resolved === 'light');
        document.body.setAttribute('data-theme', resolved);
      }
    };

    resolve();

    let mql: MediaQueryList | null = null;
    let mqlListener: ((e: MediaQueryListEvent) => void) | null = null;

    if (typeof window !== 'undefined' && window.matchMedia) {
      mql = window.matchMedia('(prefers-color-scheme: dark)');
      mqlListener = () => {
        if (scheme === 'system') {
          resolve();
        }
      };
      mql.addEventListener('change', mqlListener);
    }

    const interval = setInterval(resolve, 30000);
    return () => {
      clearInterval(interval);
      if (mql && mqlListener) {
        mql.removeEventListener('change', mqlListener);
      }
    };
  }, [scheme]);

  const setScheme = useCallback((s: ColorScheme) => {
    setSchemeState(s);
    try { localStorage.setItem('apex-theme', s); } catch {}
  }, []);

  const setTemplate = useCallback((t: ThemeTemplate) => {
    setTemplateState(t);
    try { localStorage.setItem('apex-template', t); } catch {}
  }, []);

  const cycleTheme = useCallback(() => {
    setSchemeState((prev) => {
      const next: ColorScheme = prev === 'light' ? 'dark' : prev === 'dark' ? 'system' : prev === 'system' ? 'default' : 'light';
      try { localStorage.setItem('apex-theme', next); } catch {}
      return next;
    });
  }, []);

  const value: ThemeContextValue = {
    scheme,
    resolvedScheme,
    setScheme,
    template,
    setTemplate,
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

