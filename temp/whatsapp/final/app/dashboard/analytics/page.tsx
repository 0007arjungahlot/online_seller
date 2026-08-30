'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  getAnalyticsSummary,
  getAnalyticsTimeSeries,
  getAnalyticsBreakdown,
  getMetaCostAnalytics,
} from '@/lib/service';
import { useFlowStore } from '@/lib/store';
import {
  BarChart3,
  MessageSquare,
  DollarSign,
  Activity,
  Info,
  X,
  Send,
  Inbox,
  ShieldCheck,
  LayoutTemplate,
  Workflow,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  RefreshCw,
  Zap,
  Tag,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { formatNumber, formatCurrency, cn, formatDate } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { AnalyticsSummary } from '@/lib/types';

// Default zero-state summary
const EMPTY_SUMMARY: AnalyticsSummary = {
  total_messages_sent: 0,
  total_messages_received: 0,
  active_conversations: 0,
  completed_conversations: 0,
  templates_approved: 0,
  templates_pending: 0,
  templates_rejected: 0,
  cost_estimate_usd: 0,
};

// ── KPI Card Component ───────────────────────────────────────────────────────
function KPICard({
  title,
  value,
  sub,
  icon: Icon,
  iconBg,
  iconColor = 'text-white',
  delay,
}: {
  title: string;
  value: string | number;
  sub?: string;
  icon: React.ElementType;
  iconBg: string;
  iconColor?: string;
  delay?: string;
}) {
  return (
    <Card
      className={cn(
        'relative overflow-hidden bg-card border-border p-4 rounded-xl group hover:border-border/80 transition-all duration-200 animate-fade-in-up',
        delay
      )}
    >
      <div className="absolute inset-0 opacity-[0.03] bg-gradient-to-br from-primary via-transparent to-transparent pointer-events-none rounded-xl" />
      <div className="relative z-10 flex flex-col gap-2.5">
        <div className="flex items-start justify-between">
          <p className="text-xs font-medium text-muted-foreground">{title}</p>
          <div
            className={cn(
              'w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-110 shadow-xs',
              iconBg
            )}
          >
            <Icon size={15} className={iconColor} />
          </div>
        </div>
        <p className="text-2xl font-bold text-foreground font-display leading-none">{value}</p>
        {sub && <p className="text-[11px] font-medium text-muted-foreground">{sub}</p>}
      </div>
    </Card>
  );
}

// ── Info Popover Component ──────────────────────────────────────────────────
function InfoPopover({ description }: { description: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-5 h-5 rounded-full bg-muted/60 border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-primary/40 transition-all cursor-pointer text-[10px] font-bold"
        aria-label="Chart information"
      >
        <Info size={11} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-7 z-50 w-64 bg-popover border border-border rounded-xl shadow-xl p-3 animate-fade-in-up">
            <div className="flex items-start justify-between gap-2 mb-1.5">
              <p className="text-xs font-semibold text-foreground font-display">About this metric</p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-muted-foreground hover:text-foreground shrink-0 cursor-pointer"
              >
                <X size={12} />
              </button>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">{description}</p>
          </div>
        </>
      )}
    </div>
  );
}

// ── Custom Tooltip ───────────────────────────────────────────────────────────
function CustomChartTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ name?: string; value?: number | string; color?: string; fill?: string }>; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-popover border border-border rounded-xl px-3 py-2.5 text-xs shadow-xl min-w-[130px]">
      <p className="text-muted-foreground mb-1.5 font-medium border-b border-border/50 pb-1">{label}</p>
      {payload.map((entry, index) => (
        <div key={index} className="flex items-center justify-between gap-3 py-0.5">
          <span className="flex items-center gap-1.5 text-muted-foreground text-[11px]">
            <span className="w-2 h-2 rounded-full" style={{ background: entry.color || entry.fill }} />
            {entry.name || 'Value'}:
          </span>
          <span className="font-bold text-foreground">
            {typeof entry.value === 'number' ? entry.value.toLocaleString('en-US') : entry.value}
          </span>
        </div>
      ))}
    </div>
  );
}

export default function AnalyticsPage() {
  const { activePhone, supabaseConfig } = useFlowStore();
  const [days, setDays] = useState(30);
  const [refreshing, setRefreshing] = useState(false);
  const [lastSyncedTime, setLastSyncedTime] = useState<string>('Just now');

  // 1. Fetch Real Summary from Supabase
  const {
    data: summary = EMPTY_SUMMARY,
    isLoading: isSummaryLoading,
    refetch: refetchSummary,
  } = useQuery({
    queryKey: ['analytics-summary', activePhone?.phone_number_id, days],
    queryFn: () => getAnalyticsSummary(supabaseConfig!, activePhone!.phone_number_id, days),
    enabled: !!activePhone && !!supabaseConfig,
  });

  // 2. Fetch Real TimeSeries from Supabase
  const {
    data: timeSeries = [],
    isLoading: isTimeSeriesLoading,
    refetch: refetchTimeSeries,
  } = useQuery({
    queryKey: ['analytics-timeseries', activePhone?.phone_number_id, days],
    queryFn: () => getAnalyticsTimeSeries(supabaseConfig!, activePhone!.phone_number_id, days),
    enabled: !!activePhone && !!supabaseConfig,
  });

  // 3. Fetch Real Breakdown (Message Types, Templates, Flow Runs)
  const {
    data: breakdown,
    isLoading: isBreakdownLoading,
    refetch: refetchBreakdown,
  } = useQuery({
    queryKey: ['analytics-breakdown', activePhone?.phone_number_id, days],
    queryFn: () => getAnalyticsBreakdown(supabaseConfig!, activePhone!.phone_number_id, days),
    enabled: !!activePhone && !!supabaseConfig,
  });

  // 4. Fetch Real Meta Conversation & Cost Billing Analytics
  const {
    data: metaCost,
    isLoading: isMetaCostLoading,
    refetch: refetchMetaCost,
  } = useQuery({
    queryKey: ['analytics-meta-cost', activePhone?.phone_number_id, days],
    queryFn: () => getMetaCostAnalytics(supabaseConfig!, activePhone!.phone_number_id, days),
    enabled: !!activePhone && !!supabaseConfig,
  });

  const msgTypes = breakdown?.msgTypes || [];
  const templates = breakdown?.templates || [];
  const runCounts = breakdown?.runCounts || { total: 0, completed: 0, active: 0, failed: 0 };
  const totalPieVolume = msgTypes.reduce((sum, item) => sum + item.value, 0);

  const hasTraffic = summary.total_messages_sent > 0 || summary.total_messages_received > 0;

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([
      refetchSummary(),
      refetchTimeSeries(),
      refetchBreakdown(),
      refetchMetaCost(),
    ]);
    setLastSyncedTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    setRefreshing(false);
  };

  return (
    <div className="space-y-6 animate-fade-in p-6">
      {/* Top Header Card Container */}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <BarChart3 size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold font-display text-foreground">
                Analytics
              </h1>
              {activePhone && (
                <Badge
                  variant={
                    activePhone.quality_rating === 'GREEN'
                      ? 'accent'
                      : activePhone.quality_rating === 'YELLOW'
                      ? 'warning'
                      : 'destructive'
                  }
                  className="text-[10px] px-2 py-0.5"
                >
                  <ShieldCheck size={11} className="mr-1 inline" />
                  {activePhone.quality_rating} Quality
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              {activePhone
                ? `${activePhone.display_phone_number} — ${activePhone.verified_name || 'Connected Channel'}`
                : 'Select a phone number to view live analytics'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap shrink-0">
          {/* Last Synced Time Badge */}
          <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-muted/30 border border-border/50 text-[11px] text-muted-foreground">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>Last Synced: <strong className="text-foreground">{lastSyncedTime}</strong></span>
          </div>

          {/* Timeframe selector tabs */}
          <div className="inline-flex items-center rounded-lg border border-border bg-muted/40 p-0.5 text-xs shadow-xs">
            {[7, 14, 30, 90].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDays(d)}
                className={cn(
                  'px-3 py-1 rounded-md font-medium transition-all cursor-pointer',
                  days === d
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {d}d
              </button>
            ))}
          </div>

          {/* Top-Right Manual Sync Button */}
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="flex items-center gap-1.5 text-xs font-semibold text-primary-foreground bg-primary hover:bg-primary/90 rounded-lg px-3 py-2 transition-all cursor-pointer disabled:opacity-50 shrink-0 shadow-xs"
            aria-label="Sync analytics from Meta"
          >
            <RefreshCw size={13} className={refreshing ? 'animate-spin' : ''} />
            <span>{refreshing ? 'Syncing with Meta…' : 'Sync Meta Data'}</span>
          </button>
        </div>
      </div>

      {/* Content vs Skeletal Loadout */}
      {refreshing || (isSummaryLoading && isTimeSeriesLoading) ? (
        /* ── Skeleton matching tenant-portal ─────────────────────────────────────────────────── */
        <div className="space-y-6 animate-fade-in">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-24 bg-muted/50 animate-pulse rounded-xl border border-border/40" />
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 h-[340px] bg-muted/50 animate-pulse rounded-xl border border-border/40" />
            <div className="h-[340px] bg-muted/50 animate-pulse rounded-xl border border-border/40" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="h-[220px] bg-muted/50 animate-pulse rounded-xl border border-border/40" />
            <div className="h-[220px] bg-muted/50 animate-pulse rounded-xl border border-border/40" />
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* KPI Cards Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <KPICard
              title="Messages Sent"
              value={formatNumber(summary.total_messages_sent)}
              sub={`Last ${days} days (Outbound)`}
              icon={Send}
              iconBg="bg-primary text-primary-foreground"
              delay="animate-delay-100"
            />
            <KPICard
              title="Messages Received"
              value={formatNumber(summary.total_messages_received)}
              sub={`Last ${days} days (Inbound)`}
              icon={Inbox}
              iconBg="bg-accent text-accent-foreground"
              delay="animate-delay-150"
            />
            <KPICard
              title="Active Sessions"
              value={formatNumber(summary.active_conversations)}
              sub="Live flow run states"
              icon={Activity}
              iconBg="bg-warning text-warning-foreground"
              delay="animate-delay-200"
            />
            <KPICard
              title={metaCost?.is_meta_source ? `Meta Spend (${metaCost.currency || 'INR'})` : "Meta Graph API Spend"}
              value={metaCost?.is_meta_source ? formatCurrency(metaCost.total_cost_usd, metaCost.currency || 'INR') : "Unavailable"}
              sub={metaCost?.is_meta_source ? `✓ Live from Meta Graph API (${metaCost.currency || 'INR'})` : "Meta API sync required"}
              icon={DollarSign}
              iconBg={metaCost?.is_meta_source ? "bg-emerald-500 text-white" : "bg-destructive/10 text-destructive"}
              iconColor={metaCost?.is_meta_source ? "text-white" : "text-destructive"}
              delay="animate-delay-250"
            />
          </div>

          {/* Main Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Line / Area Chart - Inbound vs Outbound */}
            <Card className="lg:col-span-2">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <div>
                  <CardTitle className="text-base font-display">Traffic & Volume Trends</CardTitle>
                  <CardDescription>Daily messages sent and received across the selected {days}-day period</CardDescription>
                </div>
                <InfoPopover description="Tracks daily outbound bot responses and inbound user inquiries flowing through your WhatsApp webhook endpoints." />
              </CardHeader>
              <CardContent>
                {!hasTraffic ? (
                  <div className="h-[280px] w-full flex flex-col items-center justify-center text-center p-6 space-y-2">
                    <div className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center text-muted-foreground">
                      <BarChart3 size={20} />
                    </div>
                    <p className="text-xs font-semibold text-foreground">No message traffic in this period</p>
                    <p className="text-[11px] text-muted-foreground max-w-xs">
                      Once users trigger keyword flows or broadcast templates are sent, real-time volume graphs will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="h-[280px] w-full pt-4">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={timeSeries} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <defs>
                          <linearGradient id="gradientSent" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.35} />
                            <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0} />
                          </linearGradient>
                          <linearGradient id="gradientRecv" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                            <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-border/40" />
                        <XAxis
                          dataKey="date"
                          tickLine={false}
                          axisLine={false}
                          className="text-[10px] fill-muted-foreground"
                          tickFormatter={(d) => {
                            const parts = d.split('-');
                            return parts.length >= 3 ? `${parts[1]}/${parts[2]}` : d;
                          }}
                        />
                        <YAxis tickLine={false} axisLine={false} className="text-[10px] fill-muted-foreground" />
                        <Tooltip content={<CustomChartTooltip />} />
                        <Area
                          type="monotone"
                          dataKey="sent"
                          name="Outbound (Bot)"
                          stroke="#3b82f6"
                          strokeWidth={2.5}
                          fillOpacity={1}
                          fill="url(#gradientSent)"
                        />
                        <Area
                          type="monotone"
                          dataKey="received"
                          name="Inbound (User)"
                          stroke="#10b981"
                          strokeWidth={2.5}
                          fillOpacity={1}
                          fill="url(#gradientRecv)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Donut Chart - Message Types */}
            <Card className="flex flex-col">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <div>
                  <CardTitle className="text-base font-display">Interaction Mix</CardTitle>
                  <CardDescription>Breakdown by message format</CardDescription>
                </div>
                <InfoPopover description="Categorizes how users interact with your chatbot—comparing plain text, interactive buttons, list selectors, and media." />
              </CardHeader>
              <CardContent className="flex-1 flex flex-col justify-between">
                {totalPieVolume === 0 ? (
                  <div className="h-[180px] w-full flex flex-col items-center justify-center text-center p-4">
                    <p className="text-xs text-muted-foreground">No message interactions recorded yet</p>
                  </div>
                ) : (
                  <div className="h-[180px] w-full relative flex items-center justify-center">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={msgTypes}
                          cx="50%"
                          cy="50%"
                          innerRadius={52}
                          outerRadius={78}
                          paddingAngle={3}
                          dataKey="value"
                          stroke="none"
                        >
                          {msgTypes.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                          ))}
                        </Pie>
                        <Tooltip content={<CustomChartTooltip />} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <span className="text-xl font-bold font-display text-foreground">{totalPieVolume}</span>
                      <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">Total</span>
                    </div>
                  </div>
                )}

                <div className="space-y-2 mt-4 pt-3 border-t border-border/50">
                  {msgTypes.slice(0, 4).map((item) => (
                    <div key={item.name} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                        <span className="text-muted-foreground capitalize">{item.name}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-foreground">{item.value}</span>
                        <span className="text-[10px] text-muted-foreground w-8 text-right">
                          {totalPieVolume > 0 ? Math.round((item.value / totalPieVolume) * 100) : 0}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Bottom Grid: Templates Status & Flow Executions */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Meta Templates Status */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                    <LayoutTemplate size={16} />
                  </div>
                  <div>
                    <CardTitle className="text-base font-display">Meta Template Approvals</CardTitle>
                    <CardDescription>Live sync with Meta Business Manager</CardDescription>
                  </div>
                </div>
                <Badge variant="outline" className="text-xs">
                  {templates.length} Registered
                </Badge>
              </CardHeader>
              <CardContent>
                {templates.length === 0 ? (
                  <div className="py-8 text-center text-xs text-muted-foreground">
                    No templates created yet. Visit the Templates tab to create and submit message templates to Meta.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {templates.map((tpl) => (
                      <div
                        key={tpl.id}
                        className="flex items-center justify-between p-2.5 rounded-xl bg-muted/30 border border-border/50 text-xs"
                      >
                        <div className="space-y-0.5">
                          <p className="font-semibold text-foreground font-mono">{tpl.name}</p>
                          <p className="text-[10px] text-muted-foreground">
                            {tpl.category} · {tpl.language} · Updated {formatDate(tpl.updated_at)}
                          </p>
                        </div>
                        <Badge
                          variant={
                            tpl.status === 'APPROVED'
                              ? 'accent'
                              : tpl.status === 'PENDING'
                              ? 'warning'
                              : tpl.status === 'REJECTED'
                              ? 'destructive'
                              : 'secondary'
                          }
                        >
                          {tpl.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Flow Run Funnel & Performance */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
                    <Workflow size={16} />
                  </div>
                  <div>
                    <CardTitle className="text-base font-display">Flow Execution Funnel</CardTitle>
                    <CardDescription>Chatbot completion & drop-off metrics</CardDescription>
                  </div>
                </div>
                <Badge variant="accent">
                  {runCounts.total > 0
                    ? `${Math.round((runCounts.completed / runCounts.total) * 100)}% Success`
                    : '100% Ready'}
                </Badge>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-2.5 rounded-xl bg-muted/40 border border-border/60">
                    <p className="text-muted-foreground text-[10px] font-semibold uppercase">Total Triggered</p>
                    <p className="text-lg font-bold text-foreground font-display mt-0.5">{runCounts.total}</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                    <p className="text-emerald-500 text-[10px] font-semibold uppercase">Completed</p>
                    <p className="text-lg font-bold text-emerald-500 font-display mt-0.5">{runCounts.completed}</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20">
                    <p className="text-amber-500 text-[10px] font-semibold uppercase">Active / In-Flight</p>
                    <p className="text-lg font-bold text-amber-500 font-display mt-0.5">{runCounts.active}</p>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-muted/20 border border-border/60 text-xs space-y-2">
                  <div className="flex items-center justify-between font-medium">
                    <span className="text-muted-foreground">Session Completion Rate</span>
                    <span className="font-bold text-foreground">
                      {runCounts.total > 0
                        ? `${Math.round((runCounts.completed / runCounts.total) * 100)}%`
                        : '0%'}
                    </span>
                  </div>
                  <div className="w-full bg-muted h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${runCounts.total > 0 ? (runCounts.completed / runCounts.total) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Meta Official Conversation Billing Breakdown Card */}
          <Card className="border border-border/80 bg-card">
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                  <Tag size={16} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <CardTitle className="text-base font-display">Meta Official Conversation Billing</CardTitle>
                    <Badge variant={metaCost?.is_meta_source ? 'accent' : 'destructive'} className="text-[10px] uppercase">
                      {metaCost?.is_meta_source ? 'Live Meta Sync' : 'Meta API Unavailable'}
                    </Badge>
                  </div>
                  <CardDescription>
                    Official 24-hour conversation windows charged by Meta Cloud API
                  </CardDescription>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleRefresh}
                  disabled={refreshing}
                  className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground bg-muted/40 border border-border rounded-lg px-2.5 py-1.5 transition-all hover:border-primary/40 cursor-pointer disabled:opacity-50 shadow-xs"
                >
                  <RefreshCw size={12} className={refreshing ? 'animate-spin text-primary' : ''} />
                  <span>{refreshing ? 'Syncing…' : 'Sync Meta Billing'}</span>
                </button>
                <div className={cn(
                  "px-2.5 py-1 rounded-lg border text-xs font-semibold font-mono",
                  metaCost?.is_meta_source
                    ? "bg-muted/30 border-border/50 text-foreground"
                    : "bg-destructive/10 border-destructive/20 text-destructive"
                )}>
                  {metaCost?.is_meta_source
                    ? `${formatCurrency(metaCost.total_cost_usd, metaCost.currency || 'INR')} ${metaCost.currency || 'INR'}`
                    : 'Error / Unavailable'}
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {!metaCost?.is_meta_source && (
                <div className="p-3.5 rounded-xl bg-destructive/10 border border-destructive/20 flex items-start gap-2.5 text-xs animate-fade-in">
                  <AlertCircle size={16} className="text-destructive shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <p className="font-semibold text-destructive">Meta Graph API Billing Unavailable</p>
                    <p className="text-muted-foreground leading-relaxed">
                      {metaCost?.notice || 'Could not fetch live conversation billing metrics from Meta Cloud API. Check your WABA permissions or Meta System User Access Token in Supabase Vault.'}
                    </p>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {/* Marketing Category */}
                <div className="p-3.5 rounded-xl bg-muted/30 border border-border/50 flex flex-col justify-between space-y-2">
                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-semibold text-muted-foreground uppercase">Marketing</span>
                      <span className="text-[10px] font-mono text-primary font-bold">
                        {metaCost?.categories?.marketing?.cost_per_conv
                          ? `${formatCurrency(metaCost.categories.marketing.cost_per_conv, metaCost.currency || 'INR')} / conv`
                          : metaCost?.currency === 'INR' ? '~₹0.78 / conv' : '~$0.0128 / conv'}
                      </span>
                    </div>
                    <p className="text-xl font-bold text-foreground font-display mt-1">
                      {metaCost?.is_meta_source ? metaCost.categories?.marketing?.conversations : '—'}
                    </p>
                    <p className="text-[11px] text-muted-foreground font-mono">
                      {metaCost?.is_meta_source
                        ? `${formatCurrency(metaCost.categories?.marketing?.cost_usd || 0, metaCost.currency || 'INR')} spent`
                        : 'Meta Sync Required'}
                    </p>
                  </div>
                  <div className="pt-2 border-t border-border/40 flex items-center gap-1.5 text-[10px] text-muted-foreground">
                    <LayoutTemplate size={12} className="text-primary shrink-0" />
                    <span>
                      {metaCost?.is_meta_source
                        ? `${metaCost.categories?.marketing?.templates_count || 0} templates synced`
                        : '—'}
                    </span>
                  </div>
                </div>

                {/* Utility Category */}
                <div className="p-3.5 rounded-xl bg-muted/30 border border-border/50 flex flex-col justify-between space-y-2">
                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-semibold text-muted-foreground uppercase">Utility</span>
                      <span className="text-[10px] font-mono text-emerald-500 font-bold">
                        {metaCost?.categories?.utility?.cost_per_conv
                          ? `${formatCurrency(metaCost.categories.utility.cost_per_conv, metaCost.currency || 'INR')} / conv`
                          : metaCost?.currency === 'INR' ? '~₹0.35 / conv' : '~$0.0079 / conv'}
                      </span>
                    </div>
                    <p className="text-xl font-bold text-foreground font-display mt-1">
                      {metaCost?.is_meta_source ? metaCost.categories?.utility?.conversations : '—'}
                    </p>
                    <p className="text-[11px] text-muted-foreground font-mono">
                      {metaCost?.is_meta_source
                        ? `${formatCurrency(metaCost.categories?.utility?.cost_usd || 0, metaCost.currency || 'INR')} spent`
                        : 'Meta Sync Required'}
                    </p>
                  </div>
                  <div className="pt-2 border-t border-border/40 flex items-center gap-1.5 text-[10px] text-muted-foreground">
                    <LayoutTemplate size={12} className="text-emerald-500 shrink-0" />
                    <span>
                      {metaCost?.is_meta_source
                        ? `${metaCost.categories?.utility?.templates_count || 0} templates synced`
                        : '—'}
                    </span>
                  </div>
                </div>

                {/* Service Category */}
                <div className="p-3.5 rounded-xl bg-muted/30 border border-border/50 flex flex-col justify-between space-y-2">
                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-semibold text-muted-foreground uppercase">Service</span>
                      <span className="text-[10px] font-mono text-blue-500 font-bold">User-Initiated</span>
                    </div>
                    <p className="text-xl font-bold text-foreground font-display mt-1">
                      {metaCost?.is_meta_source ? metaCost.categories?.service?.conversations : '—'}
                    </p>
                    <p className="text-[11px] text-muted-foreground font-mono">
                      {metaCost?.is_meta_source
                        ? `${formatCurrency(metaCost.categories?.service?.cost_usd || 0, metaCost.currency || 'INR')} spent`
                        : 'Meta Sync Required'}
                    </p>
                  </div>
                  <div className="pt-2 border-t border-border/40 flex items-center gap-1.5 text-[10px] text-muted-foreground">
                    <MessageSquare size={12} className="text-blue-500 shrink-0" />
                    <span>24h Inbound Window</span>
                  </div>
                </div>

                {/* Free Tier Conversations */}
                <div className="p-3.5 rounded-xl bg-emerald-500/5 border border-emerald-500/20 flex flex-col justify-between space-y-2">
                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-semibold text-emerald-500 uppercase">Free Tier</span>
                      <span className="text-[10px] font-mono text-emerald-500 font-bold">1,000 Free/Mo</span>
                    </div>
                    <p className="text-xl font-bold text-emerald-500 font-display mt-1">
                      {metaCost?.is_meta_source ? metaCost.free_tier_conversations : '—'}
                    </p>
                    <p className="text-[11px] text-emerald-600 font-mono">
                      {metaCost?.is_meta_source
                        ? `${formatCurrency(0, metaCost.currency || 'INR')} (Free of charge)`
                        : 'Meta Sync Required'}
                    </p>
                  </div>
                  <div className="pt-2 border-t border-emerald-500/20 flex items-center gap-1.5 text-[10px] text-emerald-500">
                    <Zap size={12} className="shrink-0" />
                    <span>Monthly Free Quota</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
