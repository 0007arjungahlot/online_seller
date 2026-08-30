import React from 'react';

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
        border: '1px solid var(--border)',
        ...(padding ? { padding } : {}),
        borderRadius: 'calc(var(--radius) + 4px)',
        boxShadow: 'var(--shadow-sm)',
        overflow: 'hidden',
        cursor: onClick ? 'pointer' : undefined,
        ...style,
      }}
      className={className}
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
    >
      <div>
        <h3 style={{ fontSize: 'var(--text-base)', fontWeight: 600, color: 'var(--foreground)', margin: 0 }}>{title}</h3>
        {subtitle && (
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--muted-foreground)', marginTop: '0.15rem' }}>{subtitle}</p>
        )}
      </div>
      {actions && <div style={{ flexShrink: 0 }}>{actions}</div>}
    </div>
  );
}

// ── CardBody ──────────────────────────────────────────────────────────────────

export interface CardBodyProps {
  children: React.ReactNode;
  padding?: string;
}

export function CardBody({ children, padding = 'var(--space-5)' }: CardBodyProps): React.JSX.Element {
  return <div style={{ padding }}>{children}</div>;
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
    >
      {children}
    </div>
  );
}
