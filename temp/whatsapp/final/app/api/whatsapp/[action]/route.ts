import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ action: string }> }
) {
  try {
    const { action } = await params;
    const body = await req.json();

    const supabaseUrl = req.headers.get('x-supabase-url') || body._supabase_url || process.env.NEXT_PUBLIC_SUPABASE_URL || '';
    const anonKey = req.headers.get('apikey') || req.headers.get('x-supabase-key') || body._anon_key || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
    const authHeader = req.headers.get('authorization') || `Bearer ${anonKey}`;

    // 1. Try Supabase Edge Function if available
    if (supabaseUrl) {
      try {
        const cleanBaseUrl = supabaseUrl.replace(/\/$/, '');
        const edgeUrl = `${cleanBaseUrl}/functions/v1/whatsapp-api`;

        const res = await fetch(edgeUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': authHeader,
            'apikey': anonKey,
          },
          body: JSON.stringify({ action, ...body }),
        });

        if (res.ok) {
          const edgeData = await res.json();
          if (edgeData && !edgeData.error) {
            return NextResponse.json(edgeData);
          }
        }
      } catch (edgeErr) {
        console.warn('Edge Function notice, falling back to direct server execution:', edgeErr);
      }
    }

    // 2. Self-Healing Server-Side Execution Fallback (Direct Meta Graph API)
    if (!supabaseUrl || !anonKey) {
      return NextResponse.json({ error: 'Missing Supabase URL or Anon Key' }, { status: 400 });
    }

    const supabase = createClient(supabaseUrl, anonKey, {
      db: { schema: '00_Whatsapp' as any }
    });

    if (action === 'get-conversation-analytics' || action === 'get_meta_cost_analytics') {
      const result = await handleServerMetaAnalytics(supabase, body);
      return NextResponse.json(result);
    }

    if (action === 'sync-templates') {
      const result = await handleServerSyncTemplates(supabase, body);
      return NextResponse.json(result);
    }

    return NextResponse.json({ error: `Action '${action}' not supported` }, { status: 400 });

  } catch (err: any) {
    console.error('API route error:', err);
    return NextResponse.json({ error: err.message || 'Internal Server Error' }, { status: 500 });
  }
}

// ── Direct Server-Side Meta Analytics Fetcher ──────────────────
async function handleServerMetaAnalytics(supabase: any, body: any) {
  const { phone_number_id, days = 30 } = body;
  if (!phone_number_id) throw new Error('Missing phone_number_id');

  const { data: phoneRow, error: phoneErr } = await supabase
    .schema('00_Whatsapp')
    .from('whatsapp_phone_numbers')
    .select('waba_id, display_phone_number')
    .eq('phone_number_id', phone_number_id)
    .single();

  if (phoneErr || !phoneRow) {
    throw new Error(`Phone number not found in database: ${phoneErr?.message || 'Invalid ID'}`);
  }

  const { data: accessToken } = await supabase.rpc('helper_whatsapp_get_wa_token', {
    p_phone_number_id: phone_number_id,
  });

  if (!accessToken) {
    throw new Error('Meta Access Token missing in Vault for this phone number');
  }

  const wabaId = phoneRow.waba_id;
  const endTimestamp = Math.floor(Date.now() / 1000);
  const startTimestamp = Math.floor((Date.now() - days * 86400000) / 1000);

  try {
    const url = `https://graph.facebook.com/v18.0/${wabaId}?fields=currency,conversation_analytics.start(${startTimestamp}).end(${endTimestamp}).granularity(DAILY).phone_numbers(["${phone_number_id}"]).dimensions(["CONVERSATION_CATEGORY","CONVERSATION_TYPE"])`;

    const metaRes = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    });

    const metaData = await metaRes.json();

    if (!metaRes.ok || metaData.error) {
      console.warn('Meta Graph API notice:', metaData.error || metaData);
      return {
        is_meta_source: false,
        waba_id: wabaId,
        phone_number_id,
        total_cost_usd: 0,
        currency: (metaData?.currency as string) || 'INR',
        free_tier_conversations: 0,
        categories: {
          marketing: { conversations: 0, cost_usd: 0, cost_per_conv: 0, templates_count: 0 },
          utility: { conversations: 0, cost_usd: 0, cost_per_conv: 0, templates_count: 0 },
          service: { conversations: 0, cost_usd: 0, cost_per_conv: 0, templates_count: 0 },
          authentication: { conversations: 0, cost_usd: 0, cost_per_conv: 0, templates_count: 0 },
        },
        time_series: [],
        notice: translateMetaError(metaData.error || metaData),
      };
    }

    const accountCurrency = (metaData.currency as string) || 'INR';
    const rawDataPoints = metaData.conversation_analytics?.data?.[0]?.data_points || [];
    let totalCost = 0;
    let freeTierCount = 0;
    const categories: Record<string, { conversations: number; cost_usd: number; cost_per_conv?: number; templates_count?: number }> = {
      marketing: { conversations: 0, cost_usd: 0, cost_per_conv: 0, templates_count: 0 },
      utility: { conversations: 0, cost_usd: 0, cost_per_conv: 0, templates_count: 0 },
      service: { conversations: 0, cost_usd: 0, cost_per_conv: 0, templates_count: 0 },
      authentication: { conversations: 0, cost_usd: 0, cost_per_conv: 0, templates_count: 0 },
    };

    const dailyMap: Record<string, { date: string; cost: number; conversations: number; marketing: number; utility: number; service: number }> = {};

    for (const dp of rawDataPoints) {
      const convCount = Number(dp.conversation || 0);
      const costVal = Number(dp.cost || 0);
      const cat = String(dp.conversation_category || 'SERVICE').toLowerCase();
      const convType = String(dp.conversation_type || '');

      if (convType === 'FREE_TIER' || cat === 'free_tier') {
        freeTierCount += convCount;
      } else if (categories[cat as keyof typeof categories]) {
        categories[cat as keyof typeof categories].conversations += convCount;
        categories[cat as keyof typeof categories].cost_usd += costVal;
      }

      totalCost += costVal;

      if (dp.start) {
        const dateKey = new Date(dp.start * 1000).toISOString().slice(0, 10);
        if (!dailyMap[dateKey]) {
          dailyMap[dateKey] = { date: dateKey, cost: 0, conversations: 0, marketing: 0, utility: 0, service: 0 };
        }
        dailyMap[dateKey].cost += costVal;
        dailyMap[dateKey].conversations += convCount;
        if (cat === 'marketing') dailyMap[dateKey].marketing += convCount;
        if (cat === 'utility') dailyMap[dateKey].utility += convCount;
        if (cat === 'service') dailyMap[dateKey].service += convCount;
      }
    }

    // Query template counts by category for this phone number
    const { data: dbTemplates } = await supabase
      .schema('00_Whatsapp')
      .from('wa_templates')
      .select('category, status')
      .eq('phone_number_id', phone_number_id);

    (dbTemplates || []).forEach((t: { category: string; status: string }) => {
      const cat = String(t.category || '').toLowerCase();
      if (categories[cat as keyof typeof categories]) {
        categories[cat as keyof typeof categories].templates_count =
          (categories[cat as keyof typeof categories].templates_count || 0) + 1;
      }
    });

    // Calculate exact per-conversation rate from Meta data when conversations exist
    Object.keys(categories).forEach((k) => {
      const catKey = k as keyof typeof categories;
      const catObj = categories[catKey];
      if (catObj.conversations > 0) {
        catObj.cost_per_conv = Number((catObj.cost_usd / catObj.conversations).toFixed(4));
      }
    });

    return {
      is_meta_source: true,
      waba_id: wabaId,
      phone_number_id,
      total_cost_usd: Number(totalCost.toFixed(2)),
      currency: accountCurrency,
      free_tier_conversations: freeTierCount,
      categories,
      time_series: Object.values(dailyMap).sort((a, b) => a.date.localeCompare(b.date)),
    };
  } catch (err: any) {
    return {
      is_meta_source: false,
      total_cost_usd: 0,
      currency: 'USD',
      free_tier_conversations: 0,
      categories: {
        marketing: { conversations: 0, cost_usd: 0 },
        utility: { conversations: 0, cost_usd: 0 },
        service: { conversations: 0, cost_usd: 0 },
        authentication: { conversations: 0, cost_usd: 0 },
      },
      time_series: [],
      notice: translateMetaError(err),
    };
  }
}

// ── Direct Server-Side Template Sync ───────────────────────────
async function handleServerSyncTemplates(supabase: any, body: any) {
  const { phone_number_id, waba_id } = body;
  const { data: accessToken } = await supabase.rpc('helper_whatsapp_get_wa_token', {
    p_phone_number_id: phone_number_id,
  });
  if (!accessToken) throw new Error('Access token missing');

  const metaRes = await fetch(`https://graph.facebook.com/v18.0/${waba_id}/message_templates?limit=250`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  const metaData = await metaRes.json();
  if (!metaRes.ok) throw new Error(`Meta Sync Error: ${JSON.stringify(metaData.error || metaData)}`);

  const templatesList = metaData.data || [];
  for (const t of templatesList) {
    await supabase.rpc('helper_whatsapp_update_template_status', {
      p_phone_number_id: phone_number_id,
      p_name: t.name,
      p_language: t.language || 'en_US',
      p_status: t.status,
      p_meta_template_id: t.id,
      p_rejected_reason: t.rejected_reason || null,
    });
  }

  return { success: true, synced_count: templatesList.length };
}

function translateMetaError(metaErr: any): string {
  if (!metaErr) return 'Meta conversation analytics is currently preparing. Official billing records are updated daily by Meta.';
  const raw = typeof metaErr === 'string' ? metaErr : metaErr.message || JSON.stringify(metaErr);
  const msg = raw.toLowerCase();
  const code = metaErr.code || 0;

  if (code === 190 || msg.includes('token') || msg.includes('session') || msg.includes('unauthenticated')) {
    return 'Your Meta Access Token has expired or is invalid. Please update your token in the Channel Onboarding settings.';
  }
  if (code === 200 || msg.includes('permission') || msg.includes('access') || msg.includes('scope')) {
    return "Your Meta Access Token is missing permissions to view WhatsApp Analytics. Ensure 'whatsapp_business_messaging' is enabled in Meta Business Manager.";
  }
  if (code === 100 || msg.includes('param') || msg.includes('data') || msg.includes('conversation_analytics')) {
    return 'Meta requires active messaging history before official billing reports appear. Live estimated spend is displayed above in the meantime.';
  }
  if (msg.includes('network') || msg.includes('fetch') || msg.includes('timeout') || msg.includes('connection')) {
    return "Unable to reach Meta's servers right now. Please check your internet connection and try syncing again.";
  }

  return 'Meta was temporarily unable to return billing records. Your estimated live data is being shown.';
}


