import type { ReactNode } from 'react';
import { Card } from '../primitives/Card';

export interface StatCardProps {
  title: string;
  value: string | number;
  trend?: { value: number; isPositive: boolean };
  icon?: ReactNode;
}

export function StatCard({ title, value, trend, icon }: StatCardProps) {
  return (
    <Card className="flex items-start justify-between">
      <div>
        <p className="text-sm text-[var(--theme-text-muted)]">{title}</p>
        <p className="mt-1 text-2xl font-semibold text-[var(--theme-text-primary)]">{value}</p>
        {trend && (
          <p
            className={
              trend.isPositive
                ? 'mt-1 text-sm text-[var(--theme-success)]'
                : 'mt-1 text-sm text-[var(--theme-danger)]'
            }
          >
            {trend.isPositive ? '+' : ''}
            {trend.value}%
          </p>
        )}
      </div>
      {icon && <div className="text-[var(--theme-primary)]">{icon}</div>}
    </Card>
  );
}
