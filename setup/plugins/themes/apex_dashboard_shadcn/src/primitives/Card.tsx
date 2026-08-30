import React from 'react';
import { cn } from './utils';

// ── Card ──────────────────────────────────────────────────────────────────────

export interface CardProps {
  children: React.ReactNode;
  /** Extra padding. Default: 'var(--space-5)' */
  padding?: string;
  className?: string;
  style?: React.CSSProperties;
  onClick?: () => void;
}

export function Card({ children, padding, className, style, onClick }: CardProps): React.JSX.Element {
  return (
    <div
      onClick={onClick}
      style={{
        background: 'var(--card)',
        color: 'var(--card-foreground)',
        border: '1px solid var(--border)',
        borderRadius: 'calc(var(--radius) + 2px)',
        boxShadow: 'var(--shadow-sm)',
        overflow: 'hidden',
        cursor: onClick ? 'pointer' : undefined,
        transition: onClick ? 'box-shadow var(--transition-fast), border-color var(--transition-fast)' : undefined,
        ...(padding ? { padding } : {}),
        ...style,
      }}
      className={cn(
        "rounded-xl border border-[var(--border)] bg-[var(--card)] text-[var(--card-foreground)] shadow-xs",
        onClick && "hover:border-[var(--ring)] hover:shadow-sm cursor-pointer",
        className,
      )}
    >
      {children}
    </div>
  );
}

// ── CardHeader ────────────────────────────────────────────────────────────────

export interface CardHeaderProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  padding?: string;
}

export function CardHeader({ title, subtitle, actions, padding = 'var(--space-5)' }: CardHeaderProps): React.JSX.Element {
  return (
    <div
      style={{
        padding,
        paddingBottom: 0,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        gap: 'var(--space-3)',
      }}
      className="flex flex-row items-center justify-between pb-2"
    >
      <div className="space-y-1">
        <h3 style={{ fontSize: 'var(--text-base)', fontWeight: 600, color: 'var(--foreground)', margin: 0 }} className="font-semibold tracking-tight text-base leading-none">
          {title}
        </h3>
        {subtitle && (
          <p style={{ fontSize: 'var(--text-xs)', color: 'var(--muted-foreground)', marginTop: '0.25rem' }} className="text-xs text-[var(--muted-foreground)]">
            {subtitle}
          </p>
        )}
      </div>
      {actions && <div style={{ flexShrink: 0 }} className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

// ── CardBody ──────────────────────────────────────────────────────────────────

export interface CardBodyProps {
  children: React.ReactNode;
  padding?: string;
}

export function CardBody({ children, padding = 'var(--space-5)' }: CardBodyProps): React.JSX.Element {
  return <div style={{ padding }} className="p-5">{children}</div>;
}

// ── CardFooter ────────────────────────────────────────────────────────────────

export interface CardFooterProps {
  children: React.ReactNode;
  padding?: string;
}

export function CardFooter({ children, padding = 'var(--space-5)' }: CardFooterProps): React.JSX.Element {
  return (
    <div
      style={{
        padding,
        paddingTop: 0,
        borderTop: '1px solid var(--border)',
        marginTop: 'var(--space-3)',
        display: 'flex',
        alignItems: 'center',
        gap: 'var(--space-2)',
      }}
      className="flex items-center pt-3 border-t border-[var(--border)]"
    >
      {children}
    </div>
  );
}
