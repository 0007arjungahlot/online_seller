import { useState, useEffect } from 'react';

// ── Types ─────────────────────────────────────────────────────────────────────

export type Breakpoint = 'desktop' | 'tablet' | 'smartphone';

// ── Helpers ───────────────────────────────────────────────────────────────────

export function getBreakpoint(width: number): Breakpoint {
  if (width >= 1024) return 'desktop';
  if (width >= 640) return 'tablet';
  return 'smartphone';
}

// ── Hook ──────────────────────────────────────────────────────────────────────

/**
 * Returns the current responsive breakpoint, reactively updating on resize
 * via ResizeObserver on the document element.
 *
 * Used by GridRenderer AND DynamicFormPreset so form grid columns also
 * reflow correctly when the browser window is resized (Fix #1).
 */
export function useBreakpoint(): Breakpoint {
  const [bp, setBp] = useState<Breakpoint>(() => getBreakpoint(window.innerWidth));

  useEffect(() => {
    const observer = new ResizeObserver(() => {
      setBp(getBreakpoint(window.innerWidth));
    });
    observer.observe(document.documentElement);
    return () => observer.disconnect();
  }, []);

  return bp;
}

/**
 * Resolve a ResponsiveColumns value for the given breakpoint,
 * falling back up the chain: smartphone → tablet → desktop → fallback.
 */
export function resolveForBreakpoint(
  config: { desktop?: number; tablet?: number; smartphone?: number } | undefined,
  bp: Breakpoint,
  fallback = 1,
): number {
  if (!config) return fallback;
  if (bp === 'smartphone') return config.smartphone ?? config.tablet ?? config.desktop ?? fallback;
  if (bp === 'tablet')     return config.tablet    ?? config.desktop  ?? fallback;
  return config.desktop ?? fallback;
}
