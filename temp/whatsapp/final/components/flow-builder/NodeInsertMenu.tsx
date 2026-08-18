'use client';

import { useEffect, useRef } from 'react';
import {
  MessageSquare,
  SquareMousePointer,
  List,
  FileInput,
  GitBranch,
  Database,
  Globe,
  X,
} from 'lucide-react';

export interface NodeInsertMenuProps {
  x: number;
  y: number;
  onSelect: (type: string, mode?: string) => void;
  onClose: () => void;
}

const INSERT_OPTIONS = [
  {
    type: 'text',
    label: 'Text Message',
    desc: 'Send a regular WhatsApp chat message',
    icon: MessageSquare,
    color: '#3b82f6',
  },
  {
    type: 'buttons',
    label: 'Interactive Buttons',
    desc: 'Quick replies with interactive buttons',
    icon: SquareMousePointer,
    color: '#8b5cf6',
  },
  {
    type: 'list',
    label: 'Interactive List',
    desc: 'Menu with selectable list rows',
    icon: List,
    color: '#10b981',
  },
  {
    type: 'language',
    label: 'Language Selector',
    desc: 'Interactive multi-language list chooser',
    icon: Globe,
    color: '#0ea5e9',
  },
  {
    type: 'form',
    label: 'WhatsApp Form',
    desc: 'Multi-step structured form input',
    icon: FileInput,
    color: '#06b6d4',
  },
  {
    type: 'condition',
    mode: 'if_else',
    label: 'Condition (If / Else)',
    desc: 'Branch path based on variables',
    icon: GitBranch,
    color: '#f97316',
  },
  {
    type: 'condition_multi',
    mode: 'multi',
    label: 'Condition (Multi-Switch)',
    desc: 'Multi-branch decision router',
    icon: GitBranch,
    color: '#6366f1',
  },
  {
    type: 'db_lookup',
    label: 'Database Lookup',
    desc: 'Query database tables and save variable',
    icon: Database,
    color: '#14b8a6',
  },
];

export function NodeInsertMenu({ x, y, onSelect, onClose }: NodeInsertMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('pointerdown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('pointerdown', handleClickOutside);
    };
  }, [onClose]);

  // Ensure menu stays within screen viewport
  const menuWidth = 260;
  const menuHeight = 360;
  const clampedX = Math.max(12, Math.min(x, window.innerWidth - menuWidth - 16));
  const clampedY = Math.max(12, Math.min(y, window.innerHeight - menuHeight - 16));

  return (
    <div
      ref={menuRef}
      className="fixed z-50 w-64 rounded-xl border border-border bg-card/95 backdrop-blur-md shadow-2xl p-1.5 animate-in fade-in zoom-in-95 duration-150 select-none"
      style={{ left: clampedX, top: clampedY }}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center justify-between px-2.5 py-1.5 border-b border-border/60 mb-1">
        <span className="text-[11px] font-bold font-display uppercase tracking-wider text-muted-foreground">
          Connect Next Node
        </span>
        <button
          type="button"
          onClick={onClose}
          className="w-5 h-5 rounded-md flex items-center justify-center hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
        >
          <X size={12} />
        </button>
      </div>

      <div className="space-y-0.5 max-h-[300px] overflow-y-auto">
        {INSERT_OPTIONS.map((opt) => {
          const Icon = opt.icon;
          return (
            <button
              key={`${opt.type}_${opt.mode || ''}`}
              type="button"
              onClick={() => onSelect(opt.type, opt.mode)}
              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left hover:bg-muted/70 transition-colors group cursor-pointer"
            >
              <div
                className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-transform group-hover:scale-105"
                style={{
                  backgroundColor: `${opt.color}18`,
                  color: opt.color,
                  border: `1px solid ${opt.color}33`,
                }}
              >
                <Icon size={14} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-semibold text-foreground group-hover:text-primary transition-colors">
                  {opt.label}
                </div>
                <div className="text-[10px] text-muted-foreground truncate">
                  {opt.desc}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
