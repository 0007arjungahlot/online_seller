import { rpcAction, rpcSecurity, getSupabaseClient } from '@/lib/supabase';
import type { WaFlow, FlowData, WaTemplate, WaContact, WaMessage, PhoneNumber } from '@/lib/types';
import type { SupabaseConfig } from '@/lib/store';

// All service functions take cfg: SupabaseConfig as first parameter
// This comes from useFlowStore().supabaseConfig in components

// ── Phone Numbers ─────────────────────────────────────────────
export async function getPhoneNumbers(cfg: SupabaseConfig): Promise<PhoneNumber[]> {
  const data = await rpcAction(cfg.url, cfg.anonKey, 'get_phone_numbers');
  return (data as PhoneNumber[]) || [];
}

// ── Flows ─────────────────────────────────────────────────────
export async function getFlows(cfg: SupabaseConfig, phoneNumberId: string): Promise<WaFlow[]> {
  const data = await rpcAction(cfg.url, cfg.anonKey, 'get_flows', { phone_number_id: phoneNumberId });
  return (data as WaFlow[]) || [];
}

export async function saveFlow(cfg: SupabaseConfig, params: {
  id?: string;
  phone_number_id: string;
  name: string;
  flow_data: FlowData;
  is_active?: boolean;
  version?: string;
}): Promise<{ id: string }> {
  const data = await rpcAction(cfg.url, cfg.anonKey, 'upsert_flow', params as Record<string, unknown>);
  return data as { id: string };
}

export async function deleteFlow(cfg: SupabaseConfig, phoneNumberId: string, flowId: string) {
  return rpcAction(cfg.url, cfg.anonKey, 'delete_flow', { phone_number_id: phoneNumberId, flow_id: flowId });
}

export async function deployFlow(cfg: SupabaseConfig, phoneNumberId: string, flowId: string) {
  return rpcAction(cfg.url, cfg.anonKey, 'upsert_flow', {
    id: flowId, phone_number_id: phoneNumberId, is_active: true, name: '',
  });
}

// ── Templates ─────────────────────────────────────────────────
export async function getTemplates(cfg: SupabaseConfig, phoneNumberId: string): Promise<WaTemplate[]> {
  const data = await rpcAction(cfg.url, cfg.anonKey, 'get_templates', { phone_number_id: phoneNumberId });
  return (data as WaTemplate[]) || [];
}

export async function saveTemplate(cfg: SupabaseConfig, params: {
  id?: string; phone_number_id: string; name: string; category: string;
  language: string; components: unknown[]; status?: string;
}) {
  return rpcAction(cfg.url, cfg.anonKey, 'upsert_template', params as Record<string, unknown>);
}

export async function deleteTemplate(cfg: SupabaseConfig, phoneNumberId: string, templateId: string) {
  return rpcAction(cfg.url, cfg.anonKey, 'delete_template', { phone_number_id: phoneNumberId, template_id: templateId });
}

// ── Contacts ──────────────────────────────────────────────────
export async function getContacts(cfg: SupabaseConfig, phoneNumberId: string, limit = 50): Promise<WaContact[]> {
  const data = await rpcAction(cfg.url, cfg.anonKey, 'get_contacts', { phone_number_id: phoneNumberId, limit });
  return (data as WaContact[]) || [];
}

// ── Messages ──────────────────────────────────────────────────
export async function getMessages(cfg: SupabaseConfig, phoneNumberId: string, contactId: string, limit = 50): Promise<WaMessage[]> {
  const data = await rpcAction(cfg.url, cfg.anonKey, 'get_messages', { phone_number_id: phoneNumberId, contact_id: contactId, limit });
  return (data as WaMessage[]) || [];
}

// ── Edge Function: Send Message ───────────────────────────────
export async function sendMessage(cfg: SupabaseConfig, params: {
  phone_number_id: string; to_wa_id: string; msg_type: string;
  message_payload: Record<string, unknown>;
}) {
  return callEdge(cfg, 'whatsapp-api', { action: 'send_message', ...params });
}

// ── Onboard Phone (via edge function) ────────────────────────
export async function onboardPhone(cfg: SupabaseConfig, params: {
  tenant_id: string; phone_number_id: string; waba_id: string;
  business_id?: string; display_phone_number: string;
  verified_name: string; access_token: string; webhook_verify_token?: string;
}) {
  return rpcSecurity(cfg.url, cfg.anonKey, 'onboard_phone', params as Record<string, unknown>);
}

// ── Submit Template to Meta ───────────────────────────────────
export async function submitTemplateToMeta(cfg: SupabaseConfig, params: {
  phone_number_id: string; waba_id: string; name: string;
  category: string; language: string; components: unknown[];
}) {
  return callEdge(cfg, 'whatsapp-api', { action: 'submit_template', ...params });
}

// ── Sync Templates from Meta ──────────────────────────────────
export async function syncTemplatesFromMeta(cfg: SupabaseConfig, params: {
  phone_number_id: string; waba_id: string;
}) {
  return callEdge(cfg, 'whatsapp-api', { action: 'sync-templates', ...params });
}

// ── Real Meta Conversation & Cost Analytics ────────────────────
export async function getMetaCostAnalytics(cfg: SupabaseConfig, phoneNumberId: string, days = 30) {
  try {
    return await callEdge(cfg, 'whatsapp-api', {
      action: 'get-conversation-analytics',
      phone_number_id: phoneNumberId,
      days,
    });
  } catch (err: any) {
    console.warn('getMetaCostAnalytics fallback notice:', err.message);
    return {
      is_meta_source: false,
      total_cost_usd: 0,
      currency: 'USD',
      free_tier_conversations: 0,
      categories: {
        marketing: { conversations: 0, cost_usd: 0 },
        utility: { conversations: 0, cost_usd: 0 },
        service: { conversations: 0, cost_usd: 0 },
        authentication: { conversations: 0, cost_usd: 0 }
      },
      time_series: [],
    };
  }
}
export async function getAnalyticsSummary(cfg: SupabaseConfig, phoneNumberId: string, days = 30) {
  const client = getSupabaseClient(cfg.url, cfg.anonKey);
  const since = new Date(Date.now() - days * 86400000).toISOString();

  const [{ data: msgs }, { data: templates }, { data: flowRuns }] = await Promise.all([
    client.schema('00_Whatsapp' as never).from('wa_messages').select('direction, msg_type, status')
      .eq('phone_number_id', phoneNumberId).gte('created_at', since),
    client.schema('00_Whatsapp' as never).from('wa_templates').select('status')
      .eq('phone_number_id', phoneNumberId),
    client.schema('00_Whatsapp' as never).from('wa_flow_runs').select('run_status')
      .eq('phone_number_id', phoneNumberId).gte('created_at', since),
  ]);

  const sent     = ((msgs as {direction:string}[]) || []).filter(m => m.direction === 'outbound').length;
  const received = ((msgs as {direction:string}[]) || []).filter(m => m.direction === 'inbound').length;
  const tplStatus = ((templates as {status:string}[]) || []).reduce((a:{[k:string]:number}, t) => { a[t.status] = (a[t.status] || 0) + 1; return a; }, {});
  const runStatus = ((flowRuns as {run_status:string}[]) || []).reduce((a:{[k:string]:number}, r) => { a[r.run_status] = (a[r.run_status] || 0) + 1; return a; }, {});

  return {
    total_messages_sent: sent,
    total_messages_received: received,
    active_conversations: runStatus['active'] || 0,
    completed_conversations: runStatus['completed'] || 0,
    templates_approved: tplStatus['APPROVED'] || 0,
    templates_pending: tplStatus['PENDING'] || 0,
    templates_rejected: tplStatus['REJECTED'] || 0,
    cost_estimate_usd: 0,
  };
}

export async function getAnalyticsTimeSeries(cfg: SupabaseConfig, phoneNumberId: string, days = 30) {
  const client = getSupabaseClient(cfg.url, cfg.anonKey);
  const since = new Date(Date.now() - days * 86400000).toISOString();
  const { data: msgs } = await client.schema('00_Whatsapp' as never).from('wa_messages')
    .select('direction, created_at').eq('phone_number_id', phoneNumberId).gte('created_at', since);

  const byDate: Record<string, { sent: number; received: number }> = {};
  for (let i = 0; i < days; i++) {
    const d = new Date(Date.now() - (days - 1 - i) * 86400000).toISOString().slice(0, 10);
    byDate[d] = { sent: 0, received: 0 };
  }
  ((msgs as {direction:string;created_at:string}[]) || []).forEach(m => {
    const date = m.created_at.slice(0, 10);
    if (!byDate[date]) byDate[date] = { sent: 0, received: 0 };
    if (m.direction === 'outbound') byDate[date].sent++;
    else byDate[date].received++;
  });
  return Object.entries(byDate).map(([date, c]) => ({ date, ...c }));
}

export async function getAnalyticsBreakdown(cfg: SupabaseConfig, phoneNumberId: string, days = 30) {
  const client = getSupabaseClient(cfg.url, cfg.anonKey);
  const since = new Date(Date.now() - days * 86400000).toISOString();

  const [{ data: msgs }, { data: templates }, { data: flowRuns }] = await Promise.all([
    client.schema('00_Whatsapp' as never).from('wa_messages').select('msg_type, status, direction')
      .eq('phone_number_id', phoneNumberId).gte('created_at', since),
    client.schema('00_Whatsapp' as never).from('wa_templates').select('id, name, category, language, status, updated_at')
      .eq('phone_number_id', phoneNumberId),
    client.schema('00_Whatsapp' as never).from('wa_flow_runs').select('run_status')
      .eq('phone_number_id', phoneNumberId).gte('created_at', since),
  ]);

  // Aggregate message types
  const typeCounts: Record<string, number> = {};
  ((msgs as Array<{ msg_type: string }>) || []).forEach((m) => {
    const t = m.msg_type || 'text';
    typeCounts[t] = (typeCounts[t] || 0) + 1;
  });

  const PALETTE = ['#3b82f6', '#8b5cf6', '#f59e0b', '#10b981', '#06b6d4', '#ec4899', '#f97316'];
  const msgTypes = Object.entries(typeCounts).map(([type, value], idx) => ({
    name: type.charAt(0).toUpperCase() + type.slice(1).replace(/_/g, ' '),
    value,
    color: PALETTE[idx % PALETTE.length],
  }));

  // Aggregate flow run statuses
  const runCounts: Record<string, number> = {
    total: 0,
    completed: 0,
    active: 0,
    failed: 0,
  };
  ((flowRuns as Array<{ run_status: string }>) || []).forEach((r) => {
    runCounts.total++;
    const s = r.run_status || 'active';
    runCounts[s] = (runCounts[s] || 0) + 1;
  });

  return {
    msgTypes,
    templates: (templates as Array<{ id: string; name: string; category: string; language: string; status: string; updated_at: string }>) || [],
    runCounts,
  };
}

export async function getAllTenantsAnalytics(cfg: SupabaseConfig) {
  const client = getSupabaseClient(cfg.url, cfg.anonKey);
  const { data } = await client.schema('00_Whatsapp' as never).from('whatsapp_phone_numbers').select('phone_number_id, display_phone_number, verified_name, quality_rating, status');
  return (data || []).map((p: Record<string, unknown>) => ({
    tenant_id: p.phone_number_id as string,
    name: p.verified_name as string || p.display_phone_number as string,
    phone_numbers: 1, active_flows: 0, templates: 0,
    messages_7d: 0, messages_30d: 0,
    quality: p.quality_rating as string || 'UNKNOWN',
    est_spend_usd: 0,
  }));
}

// ── Multi-Language Translations Service ────────────────────────
export async function getTranslations(cfg: SupabaseConfig, phoneNumberId: string, flowId?: string) {
  try {
    const client = getSupabaseClient(cfg.url, cfg.anonKey);
    let query = client
      .schema('00_Whatsapp' as never)
      .from('wa_translations')
      .select('*')
      .eq('phone_number_id', phoneNumberId);

    if (flowId) {
      query = query.eq('flow_id', flowId);
    }

    const { data, error } = await query.order('created_at', { ascending: true });
    if (error) {
      console.warn('wa_translations query notice:', error.message);
      return [] as Record<string, unknown>[];
    }
    return (data || []) as Record<string, unknown>[];
  } catch (err) {
    console.warn('getTranslations fallback:', err);
    return [] as Record<string, unknown>[];
  }
}

export async function saveTranslation(cfg: SupabaseConfig, translation: Record<string, unknown>) {
  const client = getSupabaseClient(cfg.url, cfg.anonKey);
  const payload = {
    ...translation,
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await client
    .schema('00_Whatsapp' as never)
    .from('wa_translations')
    .upsert(payload as never)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function deleteTranslation(cfg: SupabaseConfig, phoneNumberId: string, id: string) {
  const client = getSupabaseClient(cfg.url, cfg.anonKey);
  const { error } = await client
    .schema('00_Whatsapp' as never)
    .from('wa_translations')
    .delete()
    .eq('phone_number_id', phoneNumberId)
    .eq('id', id);

  if (error) throw new Error(error.message);
}

export async function addTranslationLanguage(cfg: SupabaseConfig, languageColumn: string) {
  const client = getSupabaseClient(cfg.url, cfg.anonKey);
  const cleanCol = languageColumn.toLowerCase().replace(/[^a-z0-9_]/g, '');
  const { data, error } = await client.rpc('add_translation_language' as never, {
    p_language_column: cleanCol,
  } as never);
  if (error) throw new Error(error.message);
  return data;
}

// ── Troubleshooting & Live Logs ──────────────────────────────
export interface TroubleshootMessage extends WaMessage {
  phone_number_id: string;
  contact_id: string;
  contact_wa_id?: string;
  contact_name?: string;
}

export async function getTroubleshootLogs(cfg: SupabaseConfig, options: {
  phoneNumberId?: string | 'all';
  timelineHours?: number;
  statusFilter?: 'all' | 'failed' | 'delivered' | 'inbound';
  limit?: number;
}): Promise<TroubleshootMessage[]> {
  try {
    const client = getSupabaseClient(cfg.url, cfg.anonKey);
    let query = client
      .schema('00_Whatsapp' as never)
      .from('wa_messages')
      .select('*, wa_contacts(name, wa_id)');

    if (options.phoneNumberId && options.phoneNumberId !== 'all') {
      query = query.eq('phone_number_id', options.phoneNumberId);
    }

    if (options.timelineHours && options.timelineHours > 0) {
      const since = new Date(Date.now() - options.timelineHours * 3600 * 1000).toISOString();
      query = query.gte('created_at', since);
    }

    if (options.statusFilter === 'failed') {
      query = query.or('status.eq.failed,failure_reason.not.is.null');
    } else if (options.statusFilter === 'delivered') {
      query = query.in('status', ['delivered', 'read', 'sent']);
    } else if (options.statusFilter === 'inbound') {
      query = query.eq('direction', 'inbound');
    }

    const { data, error } = await query
      .order('created_at', { ascending: false })
      .limit(options.limit || 100);

    if (error) {
      console.warn('Troubleshoot logs query notice:', error.message);
      return [];
    }

    return ((data || []) as any[]).map((row) => ({
      id: row.id,
      phone_number_id: row.phone_number_id,
      contact_id: row.contact_id,
      direction: row.direction,
      wa_message_id: row.wa_message_id,
      msg_type: row.msg_type,
      content: row.content,
      status: row.status,
      failure_reason: row.failure_reason,
      error_details: row.error_details,
      created_at: row.created_at,
      contact_name: row.wa_contacts?.name || null,
      contact_wa_id: row.wa_contacts?.wa_id || null,
    }));
  } catch (err) {
    console.warn('getTroubleshootLogs fallback:', err);
    return [];
  }
}

// ── Helpers ───────────────────────────────────────────────────

async function callEdge(cfg: SupabaseConfig, fnName: string, body: Record<string, unknown>) {
  const action = (body.action as string) || fnName;
  
  // 1. Try local Next.js API server proxy first (100% CORS-safe in browsers)
  try {
    const res = await fetch(`/api/whatsapp/${action}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-supabase-url': cfg.url,
        'apikey': cfg.anonKey,
        'Authorization': `Bearer ${cfg.anonKey}`,
      },
      body: JSON.stringify(body),
    });

    if (res.ok) {
      const data = await res.json();
      if (!data.error) return data;
    }
  } catch (proxyErr) {
    console.warn('Next.js API proxy notice, trying direct client invoke:', proxyErr);
  }

  // 2. Direct client fallback
  const client = getSupabaseClient(cfg.url, cfg.anonKey);
  const { data, error } = await client.functions.invoke(fnName, { body });
  if (error) throw new Error(error.message);
  return data;
}

