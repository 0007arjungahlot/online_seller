import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';
import { estimateCost } from '@/lib/utils';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { db: { schema: '00_Whatsapp' } }
);

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const phoneNumberId = searchParams.get('phone_number_id');
  const days = parseInt(searchParams.get('days') || '30');

  if (!phoneNumberId) return NextResponse.json({ error: 'phone_number_id required' }, { status: 400 });

  const since = new Date(Date.now() - days * 86400000).toISOString();

  // Fetch messages, templates, flow runs from Supabase
  const [{ data: messages }, { data: templates }, { data: flowRuns }] = await Promise.all([
    supabaseAdmin.from('wa_messages').select('direction, msg_type, status, created_at')
      .eq('phone_number_id', phoneNumberId).gte('created_at', since),
    supabaseAdmin.from('wa_templates').select('status, category').eq('phone_number_id', phoneNumberId),
    supabaseAdmin.from('wa_flow_runs').select('run_status, created_at').eq('phone_number_id', phoneNumberId).gte('created_at', since),
  ]);

  const sent     = (messages || []).filter((m: {direction: string}) => m.direction === 'outbound').length;
  const received = (messages || []).filter((m: {direction: string}) => m.direction === 'inbound').length;

  const templatesByStatus = (templates || []).reduce((acc: Record<string, number>, t: {status: string}) => {
    acc[t.status] = (acc[t.status] || 0) + 1; return acc;
  }, {});

  const flowRunsByStatus = (flowRuns || []).reduce((acc: Record<string, number>, r: {run_status: string}) => {
    acc[r.run_status] = (acc[r.run_status] || 0) + 1; return acc;
  }, {});

  // Rough cost estimate: assume 60% utility, 40% marketing
  const cost = estimateCost({ utility: Math.round(sent * 0.6), marketing: Math.round(sent * 0.4) });

  return NextResponse.json({
    total_messages_sent: sent,
    total_messages_received: received,
    active_conversations: flowRunsByStatus['active'] || 0,
    completed_conversations: flowRunsByStatus['completed'] || 0,
    templates_approved: templatesByStatus['APPROVED'] || 0,
    templates_pending: templatesByStatus['PENDING'] || 0,
    templates_rejected: templatesByStatus['REJECTED'] || 0,
    cost_estimate_usd: cost,
  });
}
