import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';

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

  const { data: messages } = await supabaseAdmin
    .from('wa_messages')
    .select('direction, created_at')
    .eq('phone_number_id', phoneNumberId)
    .gte('created_at', since)
    .order('created_at', { ascending: true });

  // Group by date
  const byDate: Record<string, { sent: number; received: number }> = {};
  for (let i = 0; i < days; i++) {
    const d = new Date(Date.now() - (days - 1 - i) * 86400000).toISOString().slice(0, 10);
    byDate[d] = { sent: 0, received: 0 };
  }

  (messages || []).forEach((m: {direction: string; created_at: string}) => {
    const date = m.created_at.slice(0, 10);
    if (!byDate[date]) byDate[date] = { sent: 0, received: 0 };
    if (m.direction === 'outbound') byDate[date].sent++;
    else byDate[date].received++;
  });

  return NextResponse.json(
    Object.entries(byDate).map(([date, counts]) => ({ date, ...counts }))
  );
}
