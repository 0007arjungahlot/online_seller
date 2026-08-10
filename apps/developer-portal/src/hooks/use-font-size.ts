"use client";

import { useState, useEffect } from "react";

const FONT_STEPS_PX = [13, 14, 16, 18, 20] as const;
const DEFAULT_IDX   = 2; // 16px
const STORAGE_KEY   = "os-font-size-index";

export function useFontSize() {
  const [idx, setIdx] = useState(DEFAULT_IDX);

  // Initialise from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    const parsed = stored !== null ? parseInt(stored, 10) : DEFAULT_IDX;
    const clamped = Math.max(0, Math.min(FONT_STEPS_PX.length - 1, isNaN(parsed) ? DEFAULT_IDX : parsed));
    setIdx(clamped);
    document.documentElement.style.fontSize = `${FONT_STEPS_PX[clamped]}px`;
  }, []);

  const applySize = (next: number) => {
    const clamped = Math.max(0, Math.min(FONT_STEPS_PX.length - 1, next));
    setIdx(clamped);
    localStorage.setItem(STORAGE_KEY, String(clamped));
    document.documentElement.style.fontSize = `${FONT_STEPS_PX[clamped]}px`;
  };

  return {
    idx,
    currentPx:   FONT_STEPS_PX[idx],
    canDecrease: idx > 0,
    canIncrease: idx < FONT_STEPS_PX.length - 1,
    decrease:    () => applySize(idx - 1),
    increase:    () => applySize(idx + 1),
  };
}
