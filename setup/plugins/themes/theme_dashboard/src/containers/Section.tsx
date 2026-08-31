import React from 'react';

export interface SectionProps {
  /** Section heading */
  title?: string;
  /** Optional sub-heading below the title */
  subtitle?: string;
  /** Right-side slot for actions (buttons, filters, etc.) */
  actions?: React.ReactNode;
  /** Whether the section has a card background + border. Default: false */
  card?: boolean;
  /** Padding inside the section. Default: 'var(--space-6)' */
  padding?: string;
  children: React.ReactNode;
  className?: string;
  id?: string;
}

/**
 * Section — a titled content block. Use as the top-level wrapper for each
 * logical section of a screen.
 *
 * @example
 * // Without card (transparent background):
 * <Section title="Revenue Overview" subtitle="Monthly breakdown">
 *   <AreaChart ... />
 * </Section>
 *
 * // With card (bordered card surface):
 * <Section title="Settings" card>
 *   <Form ... />
 * </Section>
 */
export function Section({
  title,
  subtitle,
  actions,
  card = false,
  padding = 'var(--space-6)',
  children,
  className,
  id,
}: SectionProps): React.JSX.Element {
  return (
    <section
      id={id}
      style={{
        ...(card
          ? {
              background: 'var(--card)',
              border: '1px solid var(--border)',
              borderRadius: 'calc(var(--radius) + 4px)',
              boxShadow: 'var(--shadow-sm)',
              padding,
            }
          : { padding: 0 }),
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-4)',
      }}
      className={className}
    >
      {(title || subtitle || actions) && (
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
            {title && (
              <h2
                style={{
                  fontSize: 'var(--text-lg)',
                  fontWeight: 700,
                  color: 'var(--foreground)',
                  margin: 0,
                  letterSpacing: '-0.02em',
                }}
              >
                {title}
              </h2>
            )}
            {subtitle && (
              <p
                style={{
                  fontSize: 'var(--text-sm)',
                  color: 'var(--muted-foreground)',
                  marginTop: '0.2rem',
                  margin: 0,
                }}
              >
                {subtitle}
              </p>
            )}
          </div>
          {actions && <div style={{ flexShrink: 0 }}>{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}
