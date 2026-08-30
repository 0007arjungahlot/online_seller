import * as React from "react";
import { cn } from "../primitives/utils";

/* ─── Icons (inline SVG to avoid lucide-react dependency) ───────────────── */

function TrendingUpIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
      <polyline points="16 7 22 7 22 13" />
    </svg>
  );
}

function TrendingDownIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="22 17 13.5 8.5 8.5 13.5 2 7" />
      <polyline points="16 17 22 17 22 11" />
    </svg>
  );
}

function MinusIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}

function DefaultMetricIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 3v18h18" />
      <path d="m19 9-5 5-4-4-3 3" />
    </svg>
  );
}

/* ─── Types ─────────────────────────────────────────────────────────────── */

export interface MetricCardProps {
  title: string;
  value: string;
  /** Percentage change vs previous period. Positive = good. */
  change?: number;
  changeLabel?: string;
  description?: string;
  /** Any React node used as the icon (e.g. a lucide icon or inline SVG). */
  icon?: React.ElementType;
  /**
   * Tailwind / CSS class for the icon color.
   * Must reference a CSS var token — no literal color classes.
   * @default "text-[var(--color-primary)]"
   */
  iconColor?: string;
  /**
   * Tailwind / CSS class for the icon background.
   * Must reference a CSS var token.
   * @default "bg-[color-mix(in_srgb,var(--color-primary)_10%,transparent)]"
   */
  iconBg?: string;
}

/* ─── Component ─────────────────────────────────────────────────────────── */

export function MetricCard({
  title,
  value,
  change,
  changeLabel,
  description,
  icon: Icon = DefaultMetricIcon,
  iconColor = "text-[var(--color-primary)]",
  iconBg = "bg-[color-mix(in_srgb,var(--color-primary)_10%,transparent)]",
}: MetricCardProps) {
  const displayLabel = changeLabel || description || "vs last month";
  const isPositive = change !== undefined && change > 0;
  const isNegative = change !== undefined && change < 0;
  const isNeutral = change === 0;

  return (
    <div
      className={cn(
        "rounded-xl p-6 shadow-sm transition-shadow duration-200 hover:shadow-md",
        "border bg-[var(--color-card)] text-[var(--color-card-foreground)]",
        "[border-color:var(--color-border)]"
      )}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-[var(--color-muted-foreground)]">
            {title}
          </p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-[var(--color-foreground)]">
            {value}
          </p>
          {change !== undefined && (
            <div className="mt-2 flex items-center gap-1.5">
              <div
                className={cn(
                  "flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-xs font-medium",
                  isPositive &&
                    "bg-[color-mix(in_srgb,var(--color-success)_15%,transparent)] text-[var(--color-success)]",
                  isNegative &&
                    "bg-[color-mix(in_srgb,var(--color-destructive)_15%,transparent)] text-[var(--color-destructive)]",
                  isNeutral &&
                    "bg-[color-mix(in_srgb,var(--color-muted-foreground)_15%,transparent)] text-[var(--color-muted-foreground)]"
                )}
              >
                {isPositive && <TrendingUpIcon className="h-3 w-3" />}
                {isNegative && <TrendingDownIcon className="h-3 w-3" />}
                {isNeutral && <MinusIcon className="h-3 w-3" />}
                {isPositive ? "+" : ""}
                {change}%
              </div>
              <span className="text-xs text-[var(--color-muted-foreground)]">
                {displayLabel}
              </span>
            </div>
          )}
        </div>
        <div
          className={cn(
            "flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl",
            iconBg
          )}
        >
          <Icon className={cn("h-6 w-6", iconColor)} />
        </div>
      </div>
    </div>
  );
}
