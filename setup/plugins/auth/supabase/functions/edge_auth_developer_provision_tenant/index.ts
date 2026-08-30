// supabase/functions/edge_auth_developer_provision_tenant/index.ts
//
// Developer-side: platform admin sets up a new tenant on a customer's
// behalf. Runs entirely on the ANON key — it calls main_auth_provision_tenant
// (which does the is_platform_admin check itself and writes a pending
// invite row), then sends the invite email. No service role, because
// nothing here touches auth.users directly — the owner signs up on their
// own whenever they click the link, then calls main_auth_accept_invite.
//
// Request body: { tenantName: string, slug: string, ownerEmail: string }
// Auth: caller must already be a platform admin (enforced by the RPC).

import { createClient } from 'jsr:@supabase/supabase-js@2';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405, headers: CORS_HEADERS });
  }

  const authHeader = req.headers.get('Authorization') ?? '';
  const client = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_ANON_KEY')!,
    { global: { headers: { Authorization: authHeader } } },
  );

  const { data: callerData, error: callerErr } = await client.auth.getUser();
  if (callerErr || !callerData.user) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  }

  let body: { tenantName?: string; slug?: string; ownerEmail?: string };
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON body' }), {
      status: 400,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  }

  const { tenantName, slug, ownerEmail } = body;
  if (!tenantName || !slug || !ownerEmail) {
    return new Response(
      JSON.stringify({ error: 'tenantName, slug, and ownerEmail are required' }),
      { status: 400, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } },
    );
  }

  // The RPC itself checks is_platform_admin() and raises if the caller
  // isn't one — we don't duplicate that check here, just surface the error.
  const { data, error } = await client
    .schema('00_auth')
    .rpc('main_auth_provision_tenant', {
      tenant_name: tenantName,
      slug,
      owner_email: ownerEmail,
    })
    .single();

  if (error) {
    const status = error.message.includes('platform admins') ? 403 : 400;
    return new Response(JSON.stringify({ error: error.message }), {
      status,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  }

  // If RESEND_API_KEY is configured, dispatch the owner setup email
  const resendApiKey = Deno.env.get('RESEND_API_KEY');
  const appUrl = Deno.env.get('APP_URL') ?? 'https://yourapp.com';
  const inviteUrl = `${appUrl}/accept-invite?id=${data.invite_id}`;
  let emailSent = false;

  if (resendApiKey) {
    try {
      const emailRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: Deno.env.get('EMAIL_FROM') ?? 'noreply@yourapp.com',
          to: ownerEmail,
          subject: `You've been invited to set up ${tenantName}`,
          html: `<p>Your organization <strong>${tenantName}</strong> has been created.</p><p><a href="${inviteUrl}">Click here to claim your owner account</a></p>`,
        }),
      });
      emailSent = emailRes.ok;
      if (!emailRes.ok) {
        console.error('Failed to dispatch owner invite email:', await emailRes.text());
      }
    } catch (err) {
      console.error('Email dispatch network error:', err);
    }
  }

  return new Response(JSON.stringify({ ...data, emailSent, inviteUrl }), {
    status: 201,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  });
});
