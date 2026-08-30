'use client';

import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getAllTenantsAnalytics } from '@/lib/service';
import { useFlowStore } from '@/lib/store';
import {
  Users,
  PhoneCall,
  Workflow,
  LayoutTemplate,
  MessageSquare,
  DollarSign,
  ChevronDown,
  ChevronUp,
  Search,
  ArrowUpDown,
  ExternalLink,
  Plus,
  ShieldCheck,
  Zap,
  RefreshCw,
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { formatNumber, formatCurrency, cn } from '@/lib/utils';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const PIE_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#06b6d4', '#f43f5e'];

type SortKey = 'messages_30d' | 'messages_7d' | 'active_flows' | 'est_spend_usd' | 'name';

export default function TenantsPage() {
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('messages_30d');
  const [sortAsc, setSortAsc] = useState(false);
  const [qualityFilter, setQualityFilter] = useState('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const { supabaseConfig } = useFlowStore();

  const {
    data: tenants = [],
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ['tenants-analytics', supabaseConfig?.url],
    queryFn: () => getAllTenantsAnalytics(supabaseConfig!),
    enabled: !!supabaseConfig,
  });

  const handleRefresh = () => {
    setRefreshing(true);
    refetch();
    setTimeout(() => setRefreshing(false), 1200);
  };

  const filtered = useMemo(() => {
    let t = tenants.filter((r: { name: string; tenant_id: string; quality: string }) =>
      (r.name || '').toLowerCase().includes(search.toLowerCase()) ||
      (r.tenant_id || '').toLowerCase().includes(search.toLowerCase())
    );
    if (qualityFilter !== 'ALL') t = t.filter((r: { quality: string }) => r.quality === qualityFilter);
    return [...t].sort((a: Record<string, unknown>, b: Record<string, unknown>) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (typeof av === 'string' && typeof bv === 'string') {
        return sortAsc ? av.localeCompare(bv) : bv.localeCompare(av);
      }
      return sortAsc ? ((av as number) || 0) - ((bv as number) || 0) : ((bv as number) || 0) - ((av as number) || 0);
    });
  }, [tenants, search, sortKey, sortAsc, qualityFilter]);

  const totalMsgs = tenants.reduce((s: number, t: { messages_30d?: number }) => s + (t.messages_30d || 0), 0);
  const totalSpend = tenants.reduce((s: number, t: { est_spend_usd?: number }) => s + (t.est_spend_usd || 0), 0);
  const totalFlows = tenants.reduce((s: number, t: { active_flows?: number }) => s + (t.active_flows || 0), 0);

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortAsc((s) => !s);
    else { setSortKey(key); setSortAsc(false); }
  }

  return (
    <div className="space-y-6 animate-fade-in p-6">
      {/* Top Header Card Container */}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Users size={20} />
          </div>
          <div>
            <h1 className="text-lg font-bold font-display text-foreground">
              Tenants & Phone Fleet
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              {tenants.length} onboarded merchant accounts · Aggregate multi-tenant performance
            </p>
          </div>
        </div>

        {/* Filters and Refresh Button */}
        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tenant or ID..."
              className="pl-8 pr-3 py-1.5 rounded-lg text-xs border border-border bg-muted/40 text-foreground placeholder:text-muted-foreground outline-hidden focus:ring-2 focus:ring-ring w-40 sm:w-48"
            />
          </div>

          <div className="inline-flex items-center rounded-lg border border-border bg-muted/40 p-0.5 text-xs">
            {['ALL', 'GREEN', 'YELLOW', 'RED'].map((q) => (
              <button
                key={q}
                onClick={() => setQualityFilter(q)}
                className={cn(
                  'px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer',
                  qualityFilter === q
                    ? q === 'GREEN'
                      ? 'bg-accent/20 text-accent font-bold'
                      : q === 'YELLOW'
                      ? 'bg-warning/20 text-warning font-bold'
                      : q === 'RED'
                      ? 'bg-destructive/20 text-destructive font-bold'
                      : 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {q}
              </button>
            ))}
          </div>

          {/* Top-Right Refresh Button */}
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground bg-muted/40 border border-border rounded-lg px-3 py-2 transition-all hover:border-primary/40 cursor-pointer disabled:opacity-50 shrink-0 shadow-xs"
            aria-label="Refresh tenants"
          >
            <RefreshCw size={13} className={refreshing ? 'animate-spin text-primary' : ''} />
            <span>{refreshing ? 'Refreshing…' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {/* Content vs Skeletal Loadout */}
      {refreshing || isLoading ? (
        /* ── Skeleton matching tenant-portal ─────────────────────────────────────────────────── */
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-20 bg-muted/50 animate-pulse rounded-xl border border-border/40" />
            ))}
          </div>
          <div className="h-64 bg-muted/50 animate-pulse rounded-xl border border-border/40" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Summary KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <Card className="p-4 bg-card border-border rounded-xl">
              <div className="flex items-center justify-between">
                <p className="text-xs text-muted-foreground font-medium">Total Tenants</p>
                <Users size={15} className="text-primary" />
              </div>
              <p className="text-2xl font-bold font-display text-foreground mt-1.5">{tenants.length}</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">Active accounts</p>
            </Card>

            <Card className="p-4 bg-card border-border rounded-xl">
              <div className="flex items-center justify-between">
                <p className="text-xs text-muted-foreground font-medium">30d Messages</p>
                <MessageSquare size={15} className="text-primary" />
              </div>
              <p className="text-2xl font-bold font-display text-foreground mt-1.5">{formatNumber(totalMsgs)}</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">Across all tenants</p>
            </Card>

            <Card className="p-4 bg-card border-border rounded-xl">
              <div className="flex items-center justify-between">
                <p className="text-xs text-muted-foreground font-medium">Est. Monthly Spend</p>
                <DollarSign size={15} className="text-accent" />
              </div>
              <p className="text-2xl font-bold font-display text-foreground mt-1.5">{formatCurrency(totalSpend)}</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">Meta API cost</p>
            </Card>

            <Card className="p-4 bg-card border-border rounded-xl">
              <div className="flex items-center justify-between">
                <p className="text-xs text-muted-foreground font-medium">Active Flows</p>
                <Workflow size={15} className="text-primary" />
              </div>
              <p className="text-2xl font-bold font-display text-foreground mt-1.5">{totalFlows}</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">Automations deployed</p>
            </Card>
          </div>

          {/* Main Tenant Table */}
          <Card className="border-border bg-card rounded-xl overflow-hidden shadow-xs">
            <CardHeader className="px-5 py-4 border-b border-border bg-muted/20">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-sm font-semibold">Tenant Fleet Breakdown</CardTitle>
                  <CardDescription className="text-xs mt-0.5">
                    Individual channel health, usage, and cost monitoring
                  </CardDescription>
                </div>
                <span className="text-xs text-muted-foreground font-mono">
                  {filtered.length} of {tenants.length} tenants
                </span>
              </div>
            </CardHeader>

            <CardContent className="p-0">
              {filtered.length === 0 ? (
                <div className="py-16 text-center text-muted-foreground text-xs">
                  No tenants found matching &quot;{search}&quot;
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-muted/40 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider border-b border-border">
                      <tr>
                        <th className="py-3 px-4">
                          <button
                            onClick={() => toggleSort('name')}
                            className="flex items-center gap-1 hover:text-foreground cursor-pointer font-bold uppercase tracking-wider"
                          >
                            Tenant / Channel
                            <ArrowUpDown size={11} />
                          </button>
                        </th>
                        <th className="py-3 px-3">Quality</th>
                        <th className="py-3 px-3 text-center">Phones</th>
                        <th className="py-3 px-3 text-center">
                          <button
                            onClick={() => toggleSort('active_flows')}
                            className="flex items-center gap-1 hover:text-foreground cursor-pointer justify-center w-full font-bold uppercase tracking-wider"
                          >
                            Flows
                            <ArrowUpDown size={11} />
                          </button>
                        </th>
                        <th className="py-3 px-3 text-right">
                          <button
                            onClick={() => toggleSort('messages_7d')}
                            className="flex items-center gap-1 hover:text-foreground cursor-pointer justify-end w-full font-bold uppercase tracking-wider"
                          >
                            7d Traffic
                            <ArrowUpDown size={11} />
                          </button>
                        </th>
                        <th className="py-3 px-3 text-right">
                          <button
                            onClick={() => toggleSort('messages_30d')}
                            className="flex items-center gap-1 hover:text-foreground cursor-pointer justify-end w-full font-bold uppercase tracking-wider"
                          >
                            30d Traffic
                            <ArrowUpDown size={11} />
                          </button>
                        </th>
                        <th className="py-3 px-3 text-right">
                          <button
                            onClick={() => toggleSort('est_spend_usd')}
                            className="flex items-center gap-1 hover:text-foreground cursor-pointer justify-end w-full font-bold uppercase tracking-wider"
                          >
                            Est. Spend
                            <ArrowUpDown size={11} />
                          </button>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {filtered.map((tenant: {
                        tenant_id: string;
                        name: string;
                        quality: string;
                        phone_numbers?: number;
                        active_flows?: number;
                        messages_7d?: number;
                        messages_30d?: number;
                        est_spend_usd?: number;
                      }) => (
                        <tr
                          key={tenant.tenant_id}
                          className="hover:bg-muted/25 transition-colors cursor-pointer"
                          onClick={() => setExpandedId(expandedId === tenant.tenant_id ? null : tenant.tenant_id)}
                        >
                          <td className="py-3 px-4">
                            <div className="font-semibold text-foreground">{tenant.name}</div>
                            <div className="text-[10px] text-muted-foreground font-mono">{tenant.tenant_id}</div>
                          </td>
                          <td className="py-3 px-3">
                            <Badge
                              variant={
                                tenant.quality === 'GREEN'
                                  ? 'accent'
                                  : tenant.quality === 'YELLOW'
                                  ? 'warning'
                                  : 'destructive'
                              }
                              className="text-[10px] px-1.5 py-0.5"
                            >
                              {tenant.quality}
                            </Badge>
                          </td>
                          <td className="py-3 px-3 text-center text-muted-foreground font-mono">
                            {tenant.phone_numbers || 1}
                          </td>
                          <td className="py-3 px-3 text-center text-muted-foreground font-mono">
                            {tenant.active_flows || 0}
                          </td>
                          <td className="py-3 px-3 text-right text-foreground font-mono font-medium">
                            {formatNumber(tenant.messages_7d || 0)}
                          </td>
                          <td className="py-3 px-3 text-right text-foreground font-mono font-bold">
                            {formatNumber(tenant.messages_30d || 0)}
                          </td>
                          <td className="py-3 px-3 text-right text-accent font-mono font-semibold">
                            {formatCurrency(tenant.est_spend_usd || 0)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
