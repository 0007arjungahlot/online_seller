'use client';

import { useState, useMemo, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { useFlowStore } from '@/lib/store';
import {
  getTroubleshootLogs,
  getPhoneNumbers,
  sendMessage,
  type TroubleshootMessage,
} from '@/lib/service';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Filter,
  HelpCircle,
  MessageSquare,
  Phone,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  User,
  Bot,
  Check,
  CheckCheck,
  Code,
  ShieldCheck,
  AlertOctagon,
  ChevronDown,
  Layers,
  Calendar,
  X,
  Globe,
  SlidersHorizontal,
  Target,
  ArrowRight,
  FileText,
  Key,
  BarChart2,
  ExternalLink,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { formatDate, cn } from '@/lib/utils';

type TimelineOption = '24h' | '7d' | '30d' | 'all';
type StatusOption = 'all' | 'failed' | 'delivered' | 'inbound';

const TIMELINE_HOURS: Record<TimelineOption, number> = {
  '24h': 24,
  '7d': 168,
  '30d': 720,
  'all': 0,
};

function formatPhone(phone: string | null | undefined): string {
  if (!phone) return '';
  const trimmed = phone.trim();
  return trimmed.startsWith('+') ? trimmed : `+${trimmed}`;
}

interface DiagnosticAction {
  title: string;
  subtitle: string;
  badgeText?: string;
  buttonText: string;
  href: string;
  isExternal?: boolean;
  icon: typeof Target;
}

function resolveDiagnosticAction(
  m: TroubleshootMessage,
  phoneNumbers: Array<{ phone_number_id: string; display_phone_number: string; verified_name?: string }>
): DiagnosticAction {
  const reason = (m.failure_reason || '').toLowerCase();
  const phoneObj = phoneNumbers.find((p) => p.phone_number_id === m.phone_number_id);
  const formattedPhone = phoneObj?.display_phone_number
    ? formatPhone(phoneObj.display_phone_number)
    : (phoneObj?.verified_name ? phoneObj.verified_name : formatPhone(m.phone_number_id));

  // 0. Edge Function Server Runtime Error
  if (
    reason.includes('edge function') ||
    reason.includes('server runtime') ||
    reason.includes('typeerror') ||
    reason.includes('referenceerror') ||
    reason.includes('syntaxerror')
  ) {
    return {
      title: 'Edge Function Server Exception',
      subtitle: `Target Phone: ${formattedPhone} · Webhook encountered a server runtime error during ingress`,
      badgeText: 'Edge Function',
      buttonText: 'Test in Flow Simulator',
      href: '/dashboard/test-flow',
      icon: Key,
    };
  }

  // 1. Token / Vault / Auth Errors (Error 190, expired, permissions)
  if (
    reason.includes('token') ||
    reason.includes('expired') ||
    reason.includes('vault') ||
    reason.includes('unauthorized') ||
    reason.includes('permission') ||
    reason.includes('190')
  ) {
    return {
      title: 'Meta Access Token Configuration',
      subtitle: `Target Phone: ${formattedPhone} · Update system user token in Supabase Vault`,
      badgeText: 'Auth & Vault',
      buttonText: 'Re-connect Token in Tenants',
      href: '/dashboard/tenants',
      icon: Key,
    };
  }

  // 2. 24-Hour Customer Window Expired (Error 131047, window closed)
  if (
    reason.includes('24-hour') ||
    reason.includes('24h') ||
    reason.includes('window') ||
    reason.includes('131047') ||
    reason.includes('template required')
  ) {
    return {
      title: '24-Hour Messaging Window Closed',
      subtitle: `Target Phone: ${formattedPhone} · Inbound window expired; only pre-approved Meta templates can be dispatched`,
      badgeText: 'Meta Compliance',
      buttonText: 'Send Meta Template',
      href: `/dashboard/templates?phone=${encodeURIComponent(m.phone_number_id)}`,
      icon: FileText,
    };
  }

  // 3. Template Approval / Template Variables Error (Error 132000, 132001, 132015)
  if (
    reason.includes('template') ||
    reason.includes('132000') ||
    reason.includes('132001') ||
    reason.includes('132015') ||
    reason.includes('rejected')
  ) {
    return {
      title: 'Meta Message Template Issue',
      subtitle: `Target Phone: ${formattedPhone} · Template is not approved or has mismatched parameter variables`,
      badgeText: 'Templates',
      buttonText: 'Manage Templates',
      href: `/dashboard/templates?phone=${encodeURIComponent(m.phone_number_id)}`,
      icon: FileText,
    };
  }

  // 4. Multi-Language Translation Missing
  if (
    reason.includes('translation') ||
    reason.includes('hindi') ||
    reason.includes('language') ||
    reason.includes('i18n')
  ) {
    return {
      title: 'Multi-Language Matrix Translation',
      subtitle: `Target Phone: ${formattedPhone} · Missing translation column or phrase in database`,
      badgeText: 'Translations',
      buttonText: 'Open Translations Matrix',
      href: `/dashboard/translations?phone=${encodeURIComponent(m.phone_number_id)}`,
      icon: Globe,
    };
  }

  // 5. Rate Limit / Tier Limit Exceeded (Error 130429, 131048)
  if (
    reason.includes('rate limit') ||
    reason.includes('limit reached') ||
    reason.includes('tier') ||
    reason.includes('130429') ||
    reason.includes('131048')
  ) {
    return {
      title: 'Messaging Tier Limit Exceeded',
      subtitle: `Target Phone: ${formattedPhone} · Daily Meta volume limit reached for current tier`,
      badgeText: 'Throughput',
      buttonText: 'View Limits in Analytics',
      href: '/dashboard/analytics',
      icon: BarChart2,
    };
  }

  // 6. Payment / Billing / Account Restriction (Error 131031, 131042)
  if (
    reason.includes('payment') ||
    reason.includes('billing') ||
    reason.includes('restricted') ||
    reason.includes('banned') ||
    reason.includes('131031') ||
    reason.includes('131042')
  ) {
    return {
      title: 'Meta Business Account Restriction',
      subtitle: `Target Phone: ${formattedPhone} · Check payment method or WABA health status in Meta Business Suite`,
      badgeText: 'Billing & Policy',
      buttonText: 'Open Meta Business Manager',
      href: 'https://business.facebook.com/wa/manage/phone-numbers/',
      isExternal: true,
      icon: ExternalLink,
    };
  }

  // 7. Flow / Node Disconnected (Default & Specific Node)
  const nodeMatch = m.failure_reason?.match(/node\s+["']?([a-zA-Z0-9_-]+)["']?/i) || m.failure_reason?.match(/["'](node_[a-zA-Z0-9_-]+)["']/i);
  const targetNodeId = ((m.error_details as Record<string, unknown>)?.node_id as string) || (nodeMatch ? nodeMatch[1] : null);
  const flowMatch = m.failure_reason?.match(/flow\s+["']?([^"']+)["']?/i);
  const targetFlow = ((m.error_details as Record<string, unknown>)?.flow_id as string) || ((m.error_details as Record<string, unknown>)?.flow_name as string) || (flowMatch ? flowMatch[1] : null);

  return {
    title: targetNodeId ? 'Diagnostic Problem Node' : 'Flow Action Router',
    subtitle: `Target Phone: ${formattedPhone}${targetFlow ? ` · Flow: ${targetFlow}` : ''}`,
    badgeText: targetNodeId || 'Flow Builder',
    buttonText: targetNodeId ? `Fix Node "${targetNodeId}" in Flow Builder` : 'Open in Flow Builder',
    href: `/dashboard/flow-builder?phone=${encodeURIComponent(m.phone_number_id)}${targetNodeId ? `&node=${encodeURIComponent(targetNodeId)}` : ''}${targetFlow ? `&flow=${encodeURIComponent(targetFlow)}` : ''}`,
    icon: Target,
  };
}

export default function TroubleshootPage() {
  const { activePhone, supabaseConfig } = useFlowStore();

  // Filters State
  const [selectedPhoneId, setSelectedPhoneId] = useState<string>('all');
  const [timeline, setTimeline] = useState<TimelineOption>('24h');
  const [statusFilter, setStatusFilter] = useState<StatusOption>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [phoneMenuOpen, setPhoneMenuOpen] = useState(false);
  const phoneMenuRef = useRef<HTMLDivElement>(null);

  // Modals & Reply State
  const [payloadModalMsg, setPayloadModalMsg] = useState<TroubleshootMessage | null>(null);
  const [replyingContact, setReplyingContact] = useState<{ wa_id: string; phone_id: string; name?: string } | null>(null);
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);

  // Close phone dropdown on click outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (phoneMenuRef.current && !phoneMenuRef.current.contains(e.target as Node)) {
        setPhoneMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch Phone Numbers for dropdown
  const { data: phoneNumbers = [] } = useQuery({
    queryKey: ['troubleshoot-phone-numbers'],
    queryFn: () => (supabaseConfig ? getPhoneNumbers(supabaseConfig) : Promise.resolve([])),
    enabled: !!supabaseConfig,
  });

  // Selected phone object
  const currentSelectedPhone = useMemo(() => {
    if (selectedPhoneId === 'all') return null;
    return phoneNumbers.find((p) => p.phone_number_id === selectedPhoneId) || null;
  }, [selectedPhoneId, phoneNumbers]);

  // Fetch Troubleshoot Logs
  const {
    data: logs = [],
    isLoading,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ['troubleshoot-logs', selectedPhoneId, timeline, statusFilter],
    queryFn: () => {
      if (!supabaseConfig) return Promise.resolve([]);
      return getTroubleshootLogs(supabaseConfig, {
        phoneNumberId: selectedPhoneId,
        timelineHours: TIMELINE_HOURS[timeline],
        statusFilter: statusFilter,
        limit: 150,
      });
    },
    enabled: !!supabaseConfig,
    refetchInterval: 10000,
  });

  const handleRefresh = () => {
    setRefreshing(true);
    refetch();
    setTimeout(() => setRefreshing(false), 1000);
  };

  // Client-side search filtering
  const filteredLogs = useMemo(() => {
    if (!searchQuery.trim()) return logs;
    const q = searchQuery.toLowerCase();
    return logs.filter((m) => {
      const text =
        (m.content as Record<string, string>)?.body ||
        (m.content as Record<string, string>)?.text ||
        JSON.stringify(m.content || '');
      const contact = m.contact_name || '';
      const phone = m.contact_wa_id || '';
      const reason = m.failure_reason || '';
      return (
        text.toLowerCase().includes(q) ||
        contact.toLowerCase().includes(q) ||
        phone.toLowerCase().includes(q) ||
        reason.toLowerCase().includes(q)
      );
    });
  }, [logs, searchQuery]);

  // Metric KPI Computations
  const metrics = useMemo(() => {
    const total = filteredLogs.length;
    const failed = filteredLogs.filter((m) => m.status === 'failed' || !!m.failure_reason).length;
    const outbound = filteredLogs.filter((m) => m.direction === 'outbound').length;
    const inbound = filteredLogs.filter((m) => m.direction === 'inbound').length;
    const successRate = outbound > 0 ? Math.round(((outbound - failed) / outbound) * 100) : 100;

    // Top diagnostic failure cause
    const failureCauses = filteredLogs
      .filter((m) => !!m.failure_reason)
      .map((m) => m.failure_reason!);
    const topReason =
      failureCauses.length > 0
        ? failureCauses[0]
        : 'All auto-replies delivered normally with zero failures.';

    return { total, failed, outbound, inbound, successRate, topReason };
  }, [filteredLogs]);

  async function handleSendManualReply() {
    if (!supabaseConfig || !replyingContact || !replyText.trim()) return;
    setSendingReply(true);
    try {
      await sendMessage(supabaseConfig, {
        phone_number_id: replyingContact.phone_id,
        to_wa_id: replyingContact.wa_id,
        msg_type: 'text',
        message_payload: { body: replyText.trim() },
      });
      setReplyText('');
      setReplyingContact(null);
      refetch();
    } catch (err) {
      alert(`Failed to send manual reply: ${(err as Error).message}`);
    } finally {
      setSendingReply(false);
    }
  }

  return (
    <div className="space-y-6 animate-fade-in p-6">
      
      {/* ── Top Header Card Container ──────────────────────────── */}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0 shadow-xs">
            <Activity size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold font-display text-foreground">
                WhatsApp Live Troubleshooter & Logs
              </h1>
              <Badge variant="outline" className="text-[10px] font-mono border-primary/40 text-primary">
                Live Ingress
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Inspect paired incoming customer inquiries, bot response dispatches, and plain-English failure diagnostics.
            </p>
          </div>
        </div>

        {/* Header Right Action: Refresh Button */}
        <div className="flex items-center gap-2.5 shrink-0 self-start md:self-auto">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={isLoading || refreshing}
            className="gap-2 text-xs rounded-xl border-border text-foreground hover:bg-muted/80 shadow-xs h-9 px-4 cursor-pointer"
            title="Refresh logs content without page reload"
          >
            <RefreshCw size={14} className={cn((refreshing || isFetching) && 'animate-spin text-primary')} />
            <span>{refreshing ? 'Refreshing...' : 'Refresh Contents'}</span>
          </Button>
        </div>
      </div>

      {/* ── KPI Metric Summary Cards ──────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        <Card className="border-border bg-card p-5 rounded-2xl shadow-xs">
          <div className="flex items-start justify-between">
            <p className="text-xs font-medium text-muted-foreground">Total Inbound & Outbound</p>
            <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <MessageSquare size={16} />
            </div>
          </div>
          <div className="mt-3">
            {isLoading || refreshing ? (
              <div className="h-8 w-20 bg-muted/60 rounded-md animate-pulse" />
            ) : (
              <p className="text-2xl font-bold font-display text-foreground">{metrics.total}</p>
            )}
            <p className="text-[11px] text-muted-foreground mt-1">In timeline scope: {timeline.toUpperCase()}</p>
          </div>
        </Card>

        <Card className="border-border bg-card p-5 rounded-2xl shadow-xs">
          <div className="flex items-start justify-between">
            <p className="text-xs font-medium text-muted-foreground">Auto-Reply Success Rate</p>
            <div className="w-8 h-8 rounded-lg bg-accent/10 text-accent flex items-center justify-center shrink-0">
              <ShieldCheck size={16} />
            </div>
          </div>
          <div className="mt-3">
            {isLoading || refreshing ? (
              <div className="h-8 w-20 bg-muted/60 rounded-md animate-pulse" />
            ) : (
              <p className="text-2xl font-bold font-display text-foreground">{metrics.successRate}%</p>
            )}
            <p className="text-[11px] text-muted-foreground mt-1">Based on outbound flow dispatches</p>
          </div>
        </Card>

        <Card className="border-border bg-card p-5 rounded-2xl shadow-xs">
          <div className="flex items-start justify-between">
            <p className="text-xs font-medium text-muted-foreground">Failed Auto-Replies</p>
            <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center shrink-0', metrics.failed > 0 ? 'bg-destructive/10 text-destructive' : 'bg-muted text-muted-foreground')}>
              <AlertTriangle size={16} />
            </div>
          </div>
          <div className="mt-3">
            {isLoading || refreshing ? (
              <div className="h-8 w-20 bg-muted/60 rounded-md animate-pulse" />
            ) : (
              <div className="flex items-center gap-2">
                <p className="text-2xl font-bold font-display text-foreground">{metrics.failed}</p>
                {metrics.failed > 0 && (
                  <Badge variant="destructive" className="text-[10px] px-2 py-0.5 font-bold">
                    Action Required
                  </Badge>
                )}
              </div>
            )}
            <p className="text-[11px] text-muted-foreground mt-1">Messages requiring investigation</p>
          </div>
        </Card>

        <Card className="border-border bg-card p-5 rounded-2xl shadow-xs">
          <div className="flex items-start justify-between">
            <p className="text-xs font-medium text-muted-foreground">Top Diagnostic Health</p>
            <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Sparkles size={16} />
            </div>
          </div>
          <div className="mt-2.5">
            {isLoading || refreshing ? (
              <div className="h-8 w-full bg-muted/60 rounded-md animate-pulse" />
            ) : (
              <p className="text-xs font-semibold text-foreground line-clamp-2 leading-relaxed">
                {metrics.topReason}
              </p>
            )}
          </div>
        </Card>

      </div>

      {/* ── Single Master Filter Container ─────────────────────── */}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-4">
        
        {/* Filter Container Header */}
        <div className="flex items-center justify-between border-b border-border/60 pb-3">
          <div className="flex items-center gap-2">
            <SlidersHorizontal size={15} className="text-primary" />
            <span className="text-xs font-bold font-display text-foreground">
              Filter & Scope Controls
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>Active Matches:</span>
            <Badge variant="secondary" className="text-[10px] font-mono px-2 py-0.5">
              {filteredLogs.length} events
            </Badge>
          </div>
        </div>

        {/* 2x2 Uniform Filter Grid inside Master Container */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          
          {/* 1. Target WhatsApp Number Scope (Custom Dropdown) */}
          <div className="p-4 rounded-xl border border-border bg-muted/10 flex flex-col justify-between gap-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-foreground flex items-center gap-1.5">
                <Phone size={13} className="text-primary" />
                <span>Target Phone Number Scope</span>
              </span>
              <Badge variant="outline" className="text-[9px] font-mono border-border">
                {selectedPhoneId === 'all' ? `${phoneNumbers.length} Fleet Numbers` : '1 Filtered'}
              </Badge>
            </div>

            <div className="relative" ref={phoneMenuRef}>
              <button
                type="button"
                onClick={() => setPhoneMenuOpen(!phoneMenuOpen)}
                className="w-full h-10 px-3.5 rounded-xl text-xs font-medium border border-border bg-card hover:bg-muted/40 text-foreground flex items-center justify-between transition-colors cursor-pointer shadow-2xs"
              >
                <div className="flex items-center gap-2.5 truncate">
                  {selectedPhoneId === 'all' ? (
                    <>
                      <div className="w-5 h-5 rounded-md bg-primary/15 text-primary flex items-center justify-center font-bold text-[10px] shrink-0">
                        <Globe size={12} />
                      </div>
                      <span className="font-semibold text-foreground truncate">All Phone Numbers (Fleet-wide overview)</span>
                    </>
                  ) : (
                    <>
                      <div className="w-5 h-5 rounded-md bg-accent/15 text-accent flex items-center justify-center font-bold text-[10px] shrink-0">
                        <Phone size={11} />
                      </div>
                      <span className="font-semibold text-foreground truncate">
                        {currentSelectedPhone?.verified_name || formatPhone(currentSelectedPhone?.display_phone_number)}
                      </span>
                      <span className="text-[11px] text-muted-foreground font-mono truncate">
                        ({formatPhone(currentSelectedPhone?.display_phone_number)})
                      </span>
                    </>
                  )}
                </div>
                <ChevronDown size={14} className={cn('text-muted-foreground transition-transform shrink-0', phoneMenuOpen && 'rotate-180')} />
              </button>

              {/* Dropdown Menu Popup */}
              {phoneMenuOpen && (
                <div className="absolute left-0 right-0 top-full mt-1.5 z-50 rounded-xl border border-border bg-popover text-popover-foreground shadow-2xl overflow-hidden animate-fade-in p-1 max-h-60 overflow-y-auto">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPhoneId('all');
                      setPhoneMenuOpen(false);
                    }}
                    className={cn(
                      'w-full p-2.5 rounded-lg text-left text-xs flex items-center justify-between transition-colors cursor-pointer',
                      selectedPhoneId === 'all'
                        ? 'bg-primary/10 text-primary font-bold'
                        : 'hover:bg-muted/50 text-foreground'
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <Globe size={14} className="text-primary shrink-0" />
                      <span>All Phone Numbers (Fleet-wide overview)</span>
                    </div>
                    {selectedPhoneId === 'all' && <Check size={13} />}
                  </button>

                  <div className="my-1 border-t border-border/50" />

                  {phoneNumbers.map((p) => {
                    const isSelected = selectedPhoneId === p.phone_number_id;
                    return (
                      <button
                        key={p.phone_number_id}
                        type="button"
                        onClick={() => {
                          setSelectedPhoneId(p.phone_number_id);
                          setPhoneMenuOpen(false);
                        }}
                        className={cn(
                          'w-full p-2.5 rounded-lg text-left text-xs flex items-center justify-between transition-colors cursor-pointer',
                          isSelected
                            ? 'bg-primary/10 text-primary font-bold'
                            : 'hover:bg-muted/50 text-foreground'
                        )}
                      >
                        <div className="flex items-center gap-2 truncate">
                          <Phone size={13} className="text-muted-foreground shrink-0" />
                          <div className="truncate">
                            <p className="font-semibold truncate">{p.verified_name || formatPhone(p.display_phone_number)}</p>
                            <p className="text-[10px] text-muted-foreground font-mono">{formatPhone(p.display_phone_number)}</p>
                          </div>
                        </div>
                        {isSelected && <Check size={13} className="shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* 2. Search Query Bar */}
          <div className="p-4 rounded-xl border border-border bg-muted/10 flex flex-col justify-between gap-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-foreground flex items-center gap-1.5">
                <Search size={13} className="text-accent" />
                <span>Search Message Body or Error Reason</span>
              </span>
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-[10px] text-muted-foreground hover:text-foreground font-medium cursor-pointer"
                >
                  Clear Search
                </button>
              )}
            </div>

            <div className="relative">
              <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Type keywords, customer number, or failure reason..."
                className="w-full h-10 pl-9 pr-8 rounded-xl text-xs border border-border bg-card text-foreground outline-hidden focus:ring-2 focus:ring-ring placeholder:text-muted-foreground shadow-2xs"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1"
                >
                  <X size={13} />
                </button>
              )}
            </div>
          </div>

          {/* 3. Timeline Window (4-Button Grid) */}
          <div className="p-4 rounded-xl border border-border bg-muted/10 flex flex-col justify-between gap-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-foreground flex items-center gap-1.5">
                <Calendar size={13} className="text-primary" />
                <span>Timeline Window</span>
              </span>
              <span className="text-[10px] font-mono text-muted-foreground capitalize">
                {timeline === 'all' ? 'Full History' : timeline.toUpperCase()}
              </span>
            </div>

            <div className="grid grid-cols-4 gap-1.5 p-1 bg-card rounded-xl border border-border h-10 items-center">
              {(['24h', '7d', '30d', 'all'] as TimelineOption[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTimeline(t)}
                  className={cn(
                    'h-full text-xs font-semibold rounded-lg transition-all cursor-pointer flex items-center justify-center',
                    timeline === t
                      ? 'bg-primary text-primary-foreground shadow-xs font-bold'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted/40'
                  )}
                >
                  {t === '24h' ? '24 Hours' : t === '7d' ? '7 Days' : t === '30d' ? '30 Days' : 'All Time'}
                </button>
              ))}
            </div>
          </div>

          {/* 4. Filter by Event Status (4-Button Grid) */}
          <div className="p-4 rounded-xl border border-border bg-muted/10 flex flex-col justify-between gap-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-foreground flex items-center gap-1.5">
                <Filter size={13} className="text-primary" />
                <span>Filter by Event Status</span>
              </span>
              <span className="text-[10px] font-mono text-muted-foreground">
                {filteredLogs.length} Events
              </span>
            </div>

            <div className="grid grid-cols-4 gap-1.5 p-1 bg-card rounded-xl border border-border h-10 items-center">
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className={cn(
                  'h-full text-xs font-semibold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1',
                  statusFilter === 'all'
                    ? 'bg-muted text-foreground shadow-xs border border-border font-bold'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/40'
                )}
              >
                <span>All</span>
                <Badge variant="outline" className="text-[9px] px-1 py-0 border-border hidden sm:inline">
                  {logs.length}
                </Badge>
              </button>

              <button
                type="button"
                onClick={() => setStatusFilter('failed')}
                className={cn(
                  'h-full text-xs font-semibold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1',
                  statusFilter === 'failed'
                    ? 'bg-destructive text-destructive-foreground shadow-xs font-bold'
                    : 'text-muted-foreground hover:text-destructive hover:bg-muted/40'
                )}
              >
                <AlertTriangle size={11} />
                <span>Failed</span>
                {metrics.failed > 0 && (
                  <span className="text-[9px] font-bold px-1 bg-destructive/20 text-destructive rounded-full">
                    {metrics.failed}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setStatusFilter('delivered')}
                className={cn(
                  'h-full text-xs font-semibold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1',
                  statusFilter === 'delivered'
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 shadow-xs font-bold'
                    : 'text-muted-foreground hover:text-emerald-400 hover:bg-muted/40'
                )}
              >
                <CheckCheck size={11} />
                <span>Success</span>
              </button>

              <button
                type="button"
                onClick={() => setStatusFilter('inbound')}
                className={cn(
                  'h-full text-xs font-semibold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1',
                  statusFilter === 'inbound'
                    ? 'bg-primary/20 text-primary border border-primary/40 shadow-xs font-bold'
                    : 'text-muted-foreground hover:text-primary hover:bg-muted/40'
                )}
              >
                <User size={11} />
                <span>Inbound</span>
              </button>
            </div>
          </div>

        </div>

      </div>

      {/* ── Paired Message Logs Feed Container ─────────────────── */}
      <div className="rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
        
        {/* Feed Header Bar */}
        <div className="px-5 py-4 border-b border-border bg-muted/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <MessageSquare size={13} />
            </div>
            <h2 className="text-xs font-bold font-display text-foreground">
              Inbound Inquiries & Automated Response Dispatches
            </h2>
            <Badge variant="outline" className="text-[10px] font-mono border-border">
              {filteredLogs.length} events
            </Badge>
          </div>
          <span className="text-[11px] text-muted-foreground hidden sm:inline">
            Chronological live feed (Newest first)
          </span>
        </div>

        {/* Feed Message Stream */}
        <div className="p-5 space-y-4">
          {isLoading || refreshing ? (
            <div className="space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="p-5 rounded-2xl border border-border bg-muted/20 animate-pulse space-y-2.5">
                  <div className="flex justify-between items-center">
                    <div className="h-4 w-40 bg-muted/60 rounded-md" />
                    <div className="h-4 w-24 bg-muted/60 rounded-md" />
                  </div>
                  <div className="h-10 w-4/5 bg-muted/50 rounded-xl" />
                </div>
              ))}
            </div>
          ) : filteredLogs.length === 0 ? (
            <div className="text-center py-20 px-4 space-y-2.5 text-muted-foreground">
              <ShieldCheck size={40} className="mx-auto text-primary opacity-40 mb-2" />
              <p className="text-sm font-semibold text-foreground">No events found in this view</p>
              <p className="text-xs max-w-md mx-auto leading-relaxed">
                No WhatsApp message events match your active filters ({selectedPhoneId === 'all' ? 'All Numbers' : `Phone: ${selectedPhoneId}`}, {timeline}, {statusFilter}).
              </p>
            </div>
          ) : (
            filteredLogs.map((m) => {
              const isOutbound = m.direction === 'outbound';
              const isFailed = m.status === 'failed' || !!m.failure_reason;
              const textBody =
                (m.content as Record<string, string>)?.body ||
                (m.content as Record<string, string>)?.text ||
                (typeof m.content === 'string' ? m.content : JSON.stringify(m.content));
              const actionNeeded =
                (m.error_details?.action_needed as string) ||
                (m.error_details?.action as string);

              const phoneObj = phoneNumbers.find((p) => p.phone_number_id === m.phone_number_id);
              const displayPhone = phoneObj?.display_phone_number
                ? `+${phoneObj.display_phone_number}`
                : (phoneObj?.verified_name ? `${phoneObj.verified_name}` : `+${m.phone_number_id}`);

              return (
                <div
                  key={m.id}
                  className={cn(
                    'p-4.5 rounded-2xl border transition-all space-y-3',
                    isFailed
                      ? 'border-destructive/35 bg-destructive/5 shadow-xs'
                      : isOutbound
                      ? 'border-primary/25 bg-primary/5 shadow-xs'
                      : 'border-border bg-card'
                  )}
                >
                  {/* Header Row */}
                  <div className="flex flex-wrap items-center justify-between gap-2.5 text-xs">
                    
                    <div className="flex items-center gap-2.5">
                      <div
                        className={cn(
                          'w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 shadow-2xs',
                          isOutbound ? 'bg-primary/15 text-primary' : 'bg-accent/15 text-accent'
                        )}
                      >
                        {isOutbound ? <Bot size={15} /> : <User size={15} />}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-foreground">
                            {m.contact_name || (m.contact_wa_id ? formatPhone(m.contact_wa_id) : 'WhatsApp Customer')}
                          </span>
                          {m.contact_wa_id && (
                            <span className="text-[10px] font-mono text-muted-foreground">
                              ({formatPhone(m.contact_wa_id)})
                            </span>
                          )}
                          <Badge
                            variant={isOutbound ? 'default' : 'secondary'}
                            className="text-[9px] px-1.5 py-0 capitalize"
                          >
                            {isOutbound ? 'Bot Response Dispatch' : 'Customer Inbound'}
                          </Badge>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 font-mono text-[10px] text-muted-foreground">
                      <span className="hidden sm:inline">Phone: {displayPhone}</span>
                      <span className="hidden sm:inline">·</span>
                      <span>{formatDate(m.created_at)}</span>

                      {/* Status Pill */}
                      {m.status === 'read' ? (
                        <Badge variant="outline" className="text-[9px] text-blue-400 border-blue-400/30 gap-1 bg-blue-500/10">
                          <CheckCheck size={11} /> Read
                        </Badge>
                      ) : m.status === 'delivered' ? (
                        <Badge variant="outline" className="text-[9px] text-emerald-400 border-emerald-400/30 gap-1 bg-emerald-500/10">
                          <CheckCheck size={11} /> Delivered
                        </Badge>
                      ) : m.status === 'sent' ? (
                        <Badge variant="outline" className="text-[9px] text-foreground border-border gap-1 bg-muted/40">
                          <Check size={11} /> Sent
                        </Badge>
                      ) : isFailed ? (
                        <Badge variant="destructive" className="text-[9px] gap-1 font-bold">
                          <AlertTriangle size={11} /> Auto-Reply Failed
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-[9px]">
                          {m.status}
                        </Badge>
                      )}
                    </div>

                  </div>

                  {/* Message Bubble Body */}
                  <div className="p-3.5 rounded-xl bg-card border border-border text-xs leading-relaxed text-foreground font-sans whitespace-pre-line break-words shadow-2xs">
                    {textBody}
                  </div>

                  {/* Plain-English Diagnostic Failure Card */}
                  {isFailed && m.failure_reason && (() => {
                    const action = resolveDiagnosticAction(m, phoneNumbers);
                    const ActionIcon = action.icon;

                    return (
                      <div className="p-4 rounded-2xl border border-destructive/35 bg-destructive/10 text-destructive space-y-3 text-xs animate-fade-in shadow-xs">
                        <div className="flex items-start gap-2.5 font-bold text-foreground">
                          <div className="w-5 h-5 rounded-md bg-destructive/20 text-destructive flex items-center justify-center shrink-0 mt-0.5">
                            <AlertTriangle size={13} />
                          </div>
                          <div>
                            <span className="text-xs font-bold text-foreground">Why this auto-reply failed:</span>
                            <p className="text-xs text-foreground/90 font-normal font-sans leading-relaxed mt-1">
                              {m.failure_reason}
                            </p>
                          </div>
                        </div>

                        {actionNeeded && (
                          <div className="p-3 rounded-xl bg-background/50 border border-primary/20 text-foreground flex items-start gap-2.5 font-normal text-xs">
                            <Sparkles size={14} className="shrink-0 mt-0.5 text-primary" />
                            <div className="leading-relaxed">
                              <span className="font-bold text-primary mr-1.5">Recommended Fix:</span>
                              <span className="text-foreground/90">{actionNeeded}</span>
                            </div>
                          </div>
                        )}

                        {/* 🎯 Integrated Smart Diagnostic Action Card */}
                        <div className="p-3 rounded-xl border border-border/80 bg-background/70 backdrop-blur-md flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-7 h-7 rounded-lg bg-primary/15 text-primary border border-primary/25 flex items-center justify-center shrink-0">
                              <ActionIcon size={14} />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-bold text-foreground text-xs font-display">
                                  {action.title}
                                </span>
                                {action.badgeText && (
                                  <code className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-md bg-primary/15 text-primary border border-primary/25">
                                    {action.badgeText}
                                  </code>
                                )}
                              </div>
                              <p className="text-[10px] text-muted-foreground mt-0.5 truncate font-mono">
                                {action.subtitle}
                              </p>
                            </div>
                          </div>

                          {action.isExternal ? (
                            <a
                              href={action.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-primary text-primary-foreground font-bold text-xs shadow-md hover:bg-primary/90 hover:shadow-primary/20 active:scale-95 transition-all cursor-pointer group shrink-0"
                            >
                              <span>{action.buttonText}</span>
                              <ExternalLink size={13} className="group-hover:translate-x-0.5 transition-transform" />
                            </a>
                          ) : (
                            <Link
                              href={action.href}
                              className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-primary text-primary-foreground font-bold text-xs shadow-md hover:bg-primary/90 hover:shadow-primary/20 active:scale-95 transition-all cursor-pointer group shrink-0"
                            >
                              <span>{action.buttonText}</span>
                              <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
                            </Link>
                          )}
                        </div>
                      </div>
                    );
                  })()}

                  {/* Actions: Raw JSON Payload Modal & Direct Manual Reply */}
                  <div className="flex items-center justify-between pt-1 text-xs">
                    <button
                      type="button"
                      onClick={() => setPayloadModalMsg(m)}
                      className="text-[11px] text-muted-foreground hover:text-foreground flex items-center gap-1.5 font-mono hover:underline cursor-pointer"
                    >
                      <Code size={13} />
                      <span>Inspect Raw Webhook Payload</span>
                    </button>

                    {m.contact_wa_id && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          setReplyingContact({
                            wa_id: m.contact_wa_id!,
                            phone_id: m.phone_number_id,
                            name: m.contact_name,
                          })
                        }
                        className="text-xs h-8 gap-1.5 text-primary hover:bg-primary/10 cursor-pointer"
                      >
                        <Send size={12} />
                        <span>Send Manual Reply</span>
                      </Button>
                    )}
                  </div>

                </div>
              );
            })
          )}
        </div>

      </div>

      {/* ── Raw JSON Inspector Modal ──────────────────────────── */}
      {payloadModalMsg && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <div className="relative w-full max-w-2xl max-h-[80vh] rounded-2xl border border-border bg-card shadow-2xl flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-border bg-muted/10">
              <div className="flex items-center gap-2">
                <Code size={16} className="text-primary" />
                <h3 className="text-xs font-bold font-display text-foreground">
                  Raw Webhook Message Payload & Diagnostic Stack
                </h3>
              </div>
              <button
                onClick={() => setPayloadModalMsg(null)}
                className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X size={14} />
              </button>
            </div>
            <div className="p-5 overflow-y-auto font-mono text-[11px] bg-muted/5 text-foreground leading-relaxed">
              <pre className="p-4 rounded-xl bg-black/40 border border-border overflow-x-auto text-emerald-400">
                {JSON.stringify(payloadModalMsg, null, 2)}
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* ── Manual Reply Modal Drawer ─────────────────────────── */}
      {replyingContact && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <div className="relative w-full max-w-lg rounded-2xl border border-border bg-card shadow-2xl overflow-hidden p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <Send size={16} className="text-primary" />
                <h3 className="text-xs font-bold font-display text-foreground">
                  Send Manual WhatsApp Reply to +{replyingContact.wa_id}
                </h3>
              </div>
              <button
                onClick={() => setReplyingContact(null)}
                className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X size={14} />
              </button>
            </div>

            <div className="space-y-2">
              <label className="text-[11px] font-semibold text-muted-foreground">Message Text</label>
              <textarea
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Type your response to send directly to customer..."
                rows={4}
                className="w-full p-3 rounded-xl text-xs border border-border bg-muted/20 text-foreground outline-hidden focus:ring-2 focus:ring-ring resize-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <Button variant="outline" size="sm" onClick={() => setReplyingContact(null)} className="h-9 px-4">
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleSendManualReply}
                disabled={sendingReply || !replyText.trim()}
                className="gap-1.5 px-5 h-9"
              >
                <Send size={13} />
                <span>{sendingReply ? 'Sending...' : 'Send Message'}</span>
              </Button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
