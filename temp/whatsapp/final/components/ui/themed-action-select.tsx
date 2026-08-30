'use client';

import { useState } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ActionOption {
  value: string;
  label: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  icon: React.ComponentType<{ size?: number; className?: string }>;
  color?: string;
}

export function ThemedActionSelect({
  value,
  onChange,
  options,
  className,
  size = 'default',
}: {
  value: string;
  onChange: (val: string) => void;
  options: ActionOption[];
  className?: string;
  size?: 'default' | 'sm';
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value) || options[0];
  const Icon = selected?.icon;

  return (
    <div className={cn('relative inline-block', className)}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          'rounded-lg border border-border bg-card hover:bg-muted/80 text-foreground flex items-center justify-between gap-1.5 font-semibold shadow-2xs transition-all cursor-pointer select-none',
          size === 'sm' ? 'h-6.5 px-2 text-[11px]' : 'h-7.5 px-2.5 text-xs'
        )}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          {Icon && <Icon size={size === 'sm' ? 12 : 13} className={selected.color || 'text-primary'} />}
          <span className="truncate">{selected?.label || value}</span>
        </div>
        <ChevronDown
          size={11}
          className={cn('text-muted-foreground transition-transform opacity-70 ml-0.5 shrink-0', open && 'rotate-180')}
        />
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-[9990] bg-transparent"
            onClick={() => setOpen(false)}
          />
          <div className="absolute left-0 top-full mt-1.5 z-[9999] min-w-[190px] rounded-xl border border-border bg-popover/98 backdrop-blur-md shadow-2xl p-1 animate-in fade-in zoom-in-95 duration-150">
            {options.map((opt) => {
              const OptIcon = opt.icon;
              const isSelected = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={cn(
                    'w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors text-left cursor-pointer group',
                    isSelected
                      ? 'bg-primary/10 text-primary font-semibold'
                      : 'hover:bg-muted text-foreground'
                  )}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <OptIcon size={13} className={opt.color || 'text-muted-foreground'} />
                    <span className="truncate">{opt.label}</span>
                  </div>
                  {isSelected && <Check size={12} className="text-primary shrink-0" />}
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
