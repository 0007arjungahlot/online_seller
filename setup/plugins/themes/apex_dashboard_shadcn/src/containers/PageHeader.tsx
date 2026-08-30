import React from 'react';

export interface PageHeaderProps {
  /** Page title — rendered as an h1 */
  title: string;
  /** Optional description below the title */
  description?: string;
  /** Breadcrumb trail, rendered left of title */
  breadcrumbs?: { label: string; href?: string }[];
  /** Right-side slot for CTAs (e.g. "Create New" button) */
  actions?: React.ReactNode;
  className?: string;
}

/**
 * PageHeader — standardised top section of every plugin screen.
 * Renders h1, optional description, breadcrumbs, and a right-side actions slot.
 *
 * @example
 * <PageHeader
 *   title="Platform Overview"
 *   description="Real-time metrics and platform health"
 *   breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Overview' }]}
 *   actions={<Button>Export</Button>}
 * />
 */
export function PageHeader({
  title,
  description,
  breadcrumbs,
  actions,
  className,
}: PageHeaderProps): React.JSX.Element {
  return (
    <header
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-2)',
        marginBottom: 'var(--space-6)',
      }}
      className={className}
    >
      {/* Breadcrumbs */}
      {breadcrumbs && breadcrumbs.length > 0 && (
        <nav aria-label="Breadcrumb">
          <ol
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--space-1)',
              listStyle: 'none',
              padding: 0,
              margin: 0,
              fontSize: 'var(--text-xs)',
              color: 'var(--muted-foreground)',
            }}
          >
            {breadcrumbs.map((crumb, i) => (
              <li key={i} style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)' }}>
                {i > 0 && <span style={{ opacity: 0.5 }}>/</span>}
                {crumb.href ? (
                  <a href={crumb.href} style={{ color: 'var(--primary)', textDecoration: 'none' }}>
                    {crumb.label}
                  </a>
                ) : (
                  <span style={{ color: 'var(--foreground)', fontWeight: 500 }}>{crumb.label}</span>
                )}
              </li>
            ))}
          </ol>
        </nav>
      )}

      {/* Title row */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 'var(--space-4)',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <h1
            style={{
              fontSize: 'var(--text-3xl)',
              fontWeight: 800,
              color: 'var(--foreground)',
              letterSpacing: '-0.03em',
              lineHeight: 1.1,
              margin: 0,
            }}
          >
            {title}
          </h1>
          {description && (
            <p
              style={{
                fontSize: 'var(--text-sm)',
                color: 'var(--muted-foreground)',
                marginTop: 'var(--space-1)',
              }}
            >
              {description}
            </p>
          )}
        </div>
        {actions && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', flexShrink: 0 }}>
            {actions}
          </div>
        )}
      </div>
    </header>
  );
}
