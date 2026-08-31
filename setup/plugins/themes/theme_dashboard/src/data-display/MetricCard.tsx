import * as React from "react";

/* ─── Icons (inline SVG to avoid lucide-react dependency) ───────────────── */

function TrendingUpIcon({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg
      className={className}
      style={style}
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

function TrendingDownIcon({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg
      className={className}
      style={style}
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

function MinusIcon({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg
      className={className}
      style={style}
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

function DefaultMetricIcon({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg
      className={className}
      style={style}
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
  iconColor?: string;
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
  iconColor,
  iconBg,
}: MetricCardProps) {
  const displayLabel = changeLabel || description || "vs last month";
  const isPositive = change !== undefined && change > 0;
  const isNegative = change !== undefined && change < 0;
  const isNeutral = change === 0;

  return (
    <div
      style={{
        background: "var(--card)",
        color: "var(--card-foreground)",
        border: "1px solid var(--border)",
        borderRadius: "calc(var(--radius) + 6px)",
        padding: "var(--card-padding, 1.35rem 1.5rem)",
        boxShadow: "var(--shadow-sm)",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "1rem",
        boxSizing: "border-box",
        minHeight: "125px",
        transition: "box-shadow var(--transition-fast), border-color var(--transition-fast)",
      }}
      className="hover:shadow-md transition-all"
    >
      <div style={{ display: "flex", flexDirection: "column", gap: "0.3rem", flex: 1, minWidth: 0 }}>
        <span style={{ fontSize: "0.8125rem", fontWeight: 500, color: "var(--muted-foreground)", letterSpacing: "0.01em" }}>
          {title}
        </span>
        <span style={{ fontSize: "1.875rem", fontWeight: 700, color: "var(--foreground)", letterSpacing: "-0.03em", lineHeight: 1.15 }}>
          {value}
        </span>
        {change !== undefined && (
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginTop: "0.2rem" }}>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.25rem",
                padding: "2px 8px",
                borderRadius: "9999px",
                fontSize: "0.75rem",
                fontWeight: 600,
                background: isPositive
                  ? "color-mix(in oklch, var(--success) 14%, transparent)"
                  : isNegative
                  ? "color-mix(in oklch, var(--destructive) 14%, transparent)"
                  : "color-mix(in oklch, var(--muted-foreground) 14%, transparent)",
                color: isPositive
                  ? "var(--success)"
                  : isNegative
                  ? "var(--destructive)"
                  : "var(--muted-foreground)",
              }}
            >
              {isPositive && <TrendingUpIcon style={{ width: 12, height: 12 }} />}
              {isNegative && <TrendingDownIcon style={{ width: 12, height: 12 }} />}
              {isNeutral && <MinusIcon style={{ width: 12, height: 12 }} />}
              {isPositive ? "+" : ""}
              {change}%
            </span>
            <span style={{ fontSize: "0.75rem", color: "var(--muted-foreground)" }}>
              {displayLabel}
            </span>
          </div>
        )}
      </div>

      <div
        style={{
          width: "3.25rem",
          height: "3.25rem",
          borderRadius: "calc(var(--radius) + 4px)",
          background: iconBg ?? "color-mix(in oklch, var(--primary) 14%, transparent)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: iconColor ?? "var(--primary)",
          flexShrink: 0,
          boxShadow: "0 2px 10px color-mix(in oklch, var(--primary) 15%, transparent)",
        }}
      >
        <div style={{ width: "1.5rem", height: "1.5rem", display: "flex", alignItems: "center", justifyContent: "center" }}>
          {React.isValidElement(Icon) ? (
            Icon
          ) : typeof Icon === "function" ? (
            <Icon className="w-6 h-6" style={{ width: "1.5rem", height: "1.5rem" }} />
          ) : (
            <DefaultMetricIcon style={{ width: "1.5rem", height: "1.5rem" }} />
          )}
        </div>
      </div>
    </div>
  );
}

