'use client';

import { useState, useEffect } from 'react';
import { useFlowStore } from '@/lib/store';
import { X, Keyboard, Plus, Trash2, Command } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const ACTIONS = [
  { key: 'save-to-supabase', label: 'Save Flow to Cloud' },
  { key: 'deploy', label: 'Deploy to Production' },
  { key: 'fetch-flow', label: 'Fetch Saved Cloud Flows' },
  { key: 'export-json', label: 'Export Flow as JSON' },
  { key: 'import-json', label: 'Import Flow from JSON' },
  { key: 'new-flow', label: 'Create Blank Flow' },
  { key: 'validate-flow', label: 'Run Validation Diagnostic' },
  { key: 'undo', label: 'Undo Action' },
  { key: 'redo', label: 'Redo Action' },
  { key: 'tidy-up', label: 'Auto-arrange Layout (Tidy)' },
];

export function ShortcutEditorModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { shortcuts, setShortcuts } = useFlowStore();
  const [recording, setRecording] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      const stored = localStorage.getItem('wafb_shortcuts');
      if (stored) {
        try {
          setShortcuts(JSON.parse(stored));
        } catch {}
      }
    }
  }, [open, setShortcuts]);

  useEffect(() => {
    if (!recording) return;
    function onKey(e: KeyboardEvent) {
      e.preventDefault();
      if (e.key === 'Escape') {
        setRecording(null);
        return;
      }
      const parts: string[] = [];
      if (e.ctrlKey) parts.push('Ctrl');
      if (e.altKey) parts.push('Alt');
      if (e.shiftKey) parts.push('Shift');
      if (e.metaKey) parts.push('Meta');
      const key = e.key.length === 1 ? e.key.toUpperCase() : e.key;
      if (!['Control', 'Alt', 'Shift', 'Meta'].includes(key)) parts.push(key);
      if (parts.length < 2) return;
      const combo = parts.join('+');
      const updated = { ...shortcuts, [recording as string]: combo };
      setShortcuts(updated);
      localStorage.setItem('wafb_shortcuts', JSON.stringify(updated));
      setRecording(null);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [recording, shortcuts, setShortcuts]);

  function clearShortcut(action: string) {
    const updated = { ...shortcuts };
    delete updated[action];
    setShortcuts(updated);
    localStorage.setItem('wafb_shortcuts', JSON.stringify(updated));
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-xs" onClick={onClose} />
      <div className="relative w-full max-w-md rounded-2xl border border-border bg-card shadow-2xl animate-fade-in-up overflow-hidden select-none">
        {/* Header */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-border bg-muted/20">
          <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Keyboard size={17} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-bold font-display text-foreground">
              Keyboard Shortcuts
            </div>
            <div className="text-xs text-muted-foreground">
              Customize key combinations for quick editor workflow
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
          >
            <X size={14} />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 space-y-1.5 max-h-96 overflow-y-auto text-xs">
          {ACTIONS.map((action) => {
            const sc = shortcuts[action.key];
            const isRecording = recording === action.key;
            return (
              <div
                key={action.key}
                className={cn(
                  'flex items-center gap-3 px-3.5 py-2.5 rounded-xl border transition-all',
                  isRecording
                    ? 'border-primary bg-primary/10 shadow-xs'
                    : 'border-border/60 bg-muted/20 hover:border-border'
                )}
              >
                <span className="flex-1 text-foreground font-medium">{action.label}</span>
                <button
                  onClick={() => setRecording(isRecording ? null : action.key)}
                  className={cn(
                    'px-2.5 py-1 rounded-lg text-[11px] font-mono border transition-all min-w-[100px] text-center cursor-pointer',
                    isRecording
                      ? 'bg-primary text-primary-foreground border-primary animate-pulse'
                      : sc
                      ? 'bg-card border-border text-foreground font-semibold shadow-2xs'
                      : 'bg-muted/50 border-border text-muted-foreground hover:text-foreground'
                  )}
                >
                  {isRecording ? '● Press keys...' : sc || 'Set Shortcut'}
                </button>
                {sc && (
                  <button
                    onClick={() => clearShortcut(action.key)}
                    className="p-1 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                    title="Remove shortcut"
                  >
                    <Trash2 size={12} />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-border bg-muted/10 text-[11px] text-muted-foreground">
          Shortcuts are saved locally. Press <kbd className="px-1.5 py-0.5 rounded bg-muted border border-border text-[10px] font-mono">Esc</kbd> to cancel recording.
        </div>
      </div>
    </div>
  );
}
