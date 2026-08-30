import { createContext, useEffect, useState, type ReactNode } from 'react';

/**
 * Add additional theme variant names here as the source theme ships them
 * (e.g. 'brand', 'high-contrast'). Each name added here needs a matching
 * `[data-theme="<name>"]` block in styles/tokens.css with the FULL
 * variable set defined.
 */
export type ThemeName = 'light' | 'dark';

export interface ThemeContextValue {
  theme: ThemeName;
  setTheme: (theme: ThemeName) => void;
}

export const ThemeContext = createContext<ThemeContextValue | null>(null);

export interface ThemeProviderProps {
  children: ReactNode;
  initialTheme?: ThemeName;
}

export function ThemeProvider({ children, initialTheme = 'light' }: ThemeProviderProps) {
  const [theme, setTheme] = useState<ThemeName>(initialTheme);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}
