import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

export type ThemeChoice = 'shadcn' | 'apex';

interface ThemeChoiceContextValue {
  themeChoice: ThemeChoice;
  setThemeChoice: (choice: ThemeChoice) => void;
  toggleThemeChoice: () => void;
}

const STORAGE_KEY = 'platform_portal_theme_choice';

const ThemeChoiceContext = createContext<ThemeChoiceContextValue>({
  themeChoice: 'shadcn',
  setThemeChoice: () => {},
  toggleThemeChoice: () => {},
});

export function useThemeChoice(): ThemeChoiceContextValue {
  return useContext(ThemeChoiceContext);
}

export function ThemeChoiceProvider({ children }: { children: React.ReactNode }): React.JSX.Element {
  const [themeChoice, setThemeChoiceState] = useState<ThemeChoice>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'apex' || saved === 'shadcn') return saved;
    } catch {}
    return 'shadcn'; // Default to modern Shadcn theme
  });

  const setThemeChoice = useCallback((choice: ThemeChoice) => {
    setThemeChoiceState(choice);
    try {
      localStorage.setItem(STORAGE_KEY, choice);
    } catch {}
  }, []);

  const toggleThemeChoice = useCallback(() => {
    setThemeChoiceState((prev) => {
      const next = prev === 'shadcn' ? 'apex' : 'shadcn';
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch {}
      return next;
    });
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme-engine', themeChoice);

    if (themeChoice === 'apex') {
      root.removeAttribute('data-color-preset');
      root.classList.remove('density-compact', 'density-comfortable', 'density-spacious');
    } else {
      const savedPreset = localStorage.getItem('apex-color-preset') || 'emerald';
      root.setAttribute('data-color-preset', savedPreset);
      const savedDensity = localStorage.getItem('apex-density') || 'comfortable';
      root.classList.remove('density-compact', 'density-comfortable', 'density-spacious');
      root.classList.add(`density-${savedDensity}`);
    }
  }, [themeChoice]);

  return (
    <ThemeChoiceContext.Provider value={{ themeChoice, setThemeChoice, toggleThemeChoice }}>
      {children}
    </ThemeChoiceContext.Provider>
  );
}
