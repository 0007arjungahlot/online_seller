// Curated exports only — every consuming app across every project imports
// from this one entry point. Add new components here explicitly; never
// switch this file to `export *`.

export { ThemeProvider } from './context/ThemeProvider';
export type { ThemeName, ThemeContextValue } from './context/ThemeProvider';
export { useTheme } from './context/useTheme';

export { Button } from './primitives/Button';
export type { ButtonProps } from './primitives/Button';
export { Badge } from './primitives/Badge';
export type { BadgeProps } from './primitives/Badge';
export { Card } from './primitives/Card';
export type { CardProps } from './primitives/Card';
export { LoadingSkeleton } from './primitives/LoadingSkeleton';
export type { LoadingSkeletonProps } from './primitives/LoadingSkeleton';

export { DashboardLayout } from './layouts/DashboardLayout';
export type { DashboardLayoutProps } from './layouts/DashboardLayout';
export { PageContainer } from './layouts/PageContainer';
export type { PageContainerProps, Breadcrumb } from './layouts/PageContainer';

export { StatCard } from './data-display/StatCard';
export type { StatCardProps } from './data-display/StatCard';
export { DataChart } from './data-display/DataChart';
export type { DataChartProps, DataChartSeries } from './data-display/DataChart';
export { DataTable } from './data-display/DataTable';
export type { DataTableProps, DataTableColumn } from './data-display/DataTable';
