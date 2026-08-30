import * as react from 'react';
import react__default, { ReactNode, ButtonHTMLAttributes, HTMLAttributes } from 'react';
import { ClassValue } from 'clsx';

/**
 * Add additional theme variant names here as the source theme ships them
 * (e.g. 'brand', 'high-contrast'). Each name added here needs a matching
 * `[data-theme="<name>"]` block in styles/tokens.css with the FULL
 * variable set defined.
 */
type ThemeName = 'light' | 'dark';
interface ThemeContextValue {
    theme: ThemeName;
    setTheme: (theme: ThemeName) => void;
}
interface ThemeProviderProps {
    children: ReactNode;
    initialTheme?: ThemeName;
}
declare function ThemeProvider({ children, initialTheme }: ThemeProviderProps): react.JSX.Element;

declare function useTheme(): ThemeContextValue;

/**
 * Base variants are fixed by the theme contract. If the source theme has
 * extra styles (e.g. "outline", "solid"), ADD them as extra union members
 * here — never remove or rename primary/secondary/ghost/danger.
 */
interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
    size?: 'sm' | 'md' | 'lg';
}
declare const Button: react.ForwardRefExoticComponent<ButtonProps & react.RefAttributes<HTMLButtonElement>>;

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
    variant?: 'default' | 'success' | 'warning' | 'danger';
}
declare function Badge({ variant, className, ...props }: BadgeProps): react.JSX.Element;

type CardProps = HTMLAttributes<HTMLDivElement>;
declare function Card({ className, ...props }: CardProps): react.JSX.Element;

interface LoadingSkeletonProps {
    className?: string;
    width?: string | number;
    height?: string | number;
}
declare function LoadingSkeleton({ className, width, height, }: LoadingSkeletonProps): react__default.JSX.Element;

interface DashboardLayoutProps {
    sidebar: ReactNode;
    header: ReactNode;
    children: ReactNode;
}
declare function DashboardLayout({ sidebar, header, children }: DashboardLayoutProps): react.JSX.Element;

interface Breadcrumb {
    label: string;
    href?: string;
}
interface PageContainerProps {
    title: string;
    breadcrumbs?: Breadcrumb[];
    actions?: ReactNode;
    children: ReactNode;
}
declare function PageContainer({ title, breadcrumbs, actions, children }: PageContainerProps): react.JSX.Element;

interface StatCardProps {
    title: string;
    value: string | number;
    trend?: {
        value: number;
        isPositive: boolean;
    };
    icon?: ReactNode;
}
declare function StatCard({ title, value, trend, icon }: StatCardProps): react.JSX.Element;

interface MetricCardProps {
    title: string;
    value: string;
    /** Percentage change vs previous period. Positive = good. */
    change?: number;
    changeLabel?: string;
    /** Any React node used as the icon (e.g. a lucide icon or inline SVG). */
    icon: react.ElementType;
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
declare function MetricCard({ title, value, change, changeLabel, icon: Icon, iconColor, iconBg, }: MetricCardProps): react.JSX.Element;

interface DataChartSeries {
    key: string;
    label?: string;
    /** Falls back to --theme-primary if omitted. */
    color?: string;
}
interface DataChartProps {
    variant: 'line' | 'bar';
    data: Record<string, string | number>[];
    xAxisKey: string;
    series: DataChartSeries[];
    height?: number;
}
declare function DataChart({ variant, data, xAxisKey, series, height }: DataChartProps): react.JSX.Element;

/**
 * DashboardCharts — Revenue (area) and Sales (bar) charts.
 *
 * LITERAL COLOR FIX (from apex-dashboard):
 *   Before: stroke="hsl(221.2 83.2% 53.3%)"   ← hardcoded primary
 *   After:  stroke="var(--color-primary)"       ← CSS token
 *
 *   Before: stroke="hsl(142.1 76.2% 36.3%)"    ← hardcoded green
 *   After:  stroke="var(--color-success)"       ← CSS token
 *
 * These are the only two literal colors that existed in the apex-dashboard.
 * Both are now resolved through the token system.
 */

declare function RevenueChart(): react.JSX.Element;
declare function SalesChart(): react.JSX.Element;

interface DataTableColumn<T> {
    key: string;
    header: string;
    render?: (row: T) => ReactNode;
}
interface DataTableProps<T> {
    columns: DataTableColumn<T>[];
    data: T[];
    pageSize?: number;
    getRowId?: (row: T) => string | number;
}
declare function DataTable<T extends Record<string, unknown>>({ columns, data, pageSize, getRowId, }: DataTableProps<T>): react.JSX.Element;

/**
 * Merge Tailwind class names, resolving conflicts correctly.
 * Requires `clsx` and `tailwind-merge` as (dev/peer) dependencies.
 */
declare function cn(...inputs: ClassValue[]): string;

export { Badge, type BadgeProps, type Breadcrumb, Button, type ButtonProps, Card, type CardProps, DashboardLayout, type DashboardLayoutProps, DataChart, type DataChartProps, type DataChartSeries, DataTable, type DataTableColumn, type DataTableProps, LoadingSkeleton, type LoadingSkeletonProps, MetricCard, type MetricCardProps, PageContainer, type PageContainerProps, RevenueChart, SalesChart, StatCard, type StatCardProps, type ThemeContextValue, type ThemeName, ThemeProvider, cn, useTheme };
