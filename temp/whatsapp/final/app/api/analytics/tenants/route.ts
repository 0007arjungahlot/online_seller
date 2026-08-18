import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import { estimateCost } from '@/lib/utils';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET() {
  // Get all phone numbers with their tenant info (using public schema for service role)
  const { data: phones } = await supabaseAdmin
    .schema('00_Whatsapp' as never)
    .from('whatsapp_phone_numbers')
    .select('phone_number_id, display_phone_number, verified_name, quality_rating, status');

  const { data: tenantPhones } = await supabaseAdmin
    .schema('00_Whatsapp' as never)
    .from('tenant_phone_numbers')
    .select('tenant_id, phone_number_id, role');

  if (!phones || !tenantPhones) return NextResponse.json([]);

  const since7d  = new Date(Date.now() - 7  * 86400000).toISOString();
  const since30d = new Date(Date.now() - 30 * 86400000).toISOString();

  // Group phones by tenant
  const tenantMap: Record<string, string[]> = {};
  tenantPhones.forEach((tp: {tenant_id: string; phone_number_id: string}) => {
    if (!tenantMap[tp.tenant_id]) tenantMap[tp.tenant_id] = [];
    tenantMap[tp.tenant_id].push(tp.phone_number_id);
  });

  const rows = await Promise.all(Object.entries(tenantMap).map(async ([tenant_id, phoneIds]) => {
    const [{ count: msgs7d }, { count: msgs30d }, { count: flows }, { count: templates }] = await Promise.all([
      supabaseAdmin.schema('00_Whatsapp' as never).from('wa_messages').select('*', { count: 'exact', head: true }).in('phone_number_id', phoneIds).gte('created_at', since7d),
      supabaseAdmin.schema('00_Whatsapp' as never).from('wa_messages').select('*', { count: 'exact', head: true }).in('phone_number_id', phoneIds).gte('created_at', since30d),
      supabaseAdmin.schema('00_Whatsapp' as never).from('wa_flows').select('*', { count: 'exact', head: true }).in('phone_number_id', phoneIds).eq('is_active', true),
      supabaseAdmin.schema('00_Whatsapp' as never).from('wa_templates').select('*', { count: 'exact', head: true }).in('phone_number_id', phoneIds),
    ]);

    const tenantPhoneData = phones.filter((p: {phone_number_id: string}) => phoneIds.includes(p.phone_number_id));
    const quality = tenantPhoneData[0]?.quality_rating || 'UNKNOWN';
    const m30 = msgs30d || 0;

    return {
      tenant_id,
      name: tenant_id.slice(0, 12),
      phone_numbers: phoneIds.length,
      active_flows: flows || 0,
      templates: templates || 0,
      messages_7d: msgs7d || 0,
      messages_30d: m30,
      quality,
      est_spend_usd: estimateCost({ utility: Math.round(m30 * 0.6), marketing: Math.round(m30 * 0.4) }),
    };
  }));

  return NextResponse.json(rows);
}
