'use client';

import { useEffect } from 'react';
import { useFlowStore } from '@/lib/store';

// Maps action names to DOM event names dispatched on window
const ACTION_EVENT = 'wa-flow-action';

export function fireAction(action: string) {
  window.dispatchEvent(new CustomEvent(ACTION_EVENT, { detail: { action } }));
}

export function GlobalShortcutListener() {
  const { shortcuts } = useFlowStore();

  useEffect(() => {
    const stored = localStorage.getItem('wafb_shortcuts');
    if (stored) {
      try {
        useFlowStore.getState().setShortcuts(JSON.parse(stored));
      } catch {}
    }
  }, []);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.target as HTMLElement).tagName === 'INPUT' ||
          (e.target as HTMLElement).tagName === 'TEXTAREA') return;

      const combo = buildCombo(e);
      const action = Object.entries(shortcuts).find(([, sc]) => sc === combo)?.[0];
      if (action) {
        e.preventDefault();
        fireAction(action);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [shortcuts]);

  return null;
}

function buildCombo(e: KeyboardEvent): string {
  const parts: string[] = [];
  if (e.ctrlKey) parts.push('Ctrl');
  if (e.altKey) parts.push('Alt');
  if (e.shiftKey) parts.push('Shift');
  if (e.metaKey) parts.push('Meta');
  const key = e.key.length === 1 ? e.key.toUpperCase() : e.key;
  if (!['Control', 'Alt', 'Shift', 'Meta'].includes(key)) parts.push(key);
  return parts.join('+');
}
