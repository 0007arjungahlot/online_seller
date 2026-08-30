// supabase/functions/edge_auth_tenant_invite_member/index.ts
//
// Tenant owner/admin invites a staff member. Runs entirely on the ANON
// key — it calls main_auth_invite_member (which checks the caller's own
// team.manage permission and writes a pending invite row), then sends the
// invite email. No service role: the invited person signs up on their own
// whenever they click the link, then calls main_auth_accept_invite.
//
// Request body: { tenantId: string, email: string, roleId: string }
// Auth: caller must hold team.manage for the given tenant (enforced by
// the RPC itself, not re-checked here).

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

  let body: { tenantId?: string; email?: string; roleId?: string };
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON body' }), {
      status: 400,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  }

  const { tenantId, email, roleId } = body;
  if (!tenantId || !email || !roleId) {
    return new Response(
      JSON.stringify({ error: 'tenantId, email, and roleId are required' }),
      { status: 400, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } },
    );
  }

  const { data, error } = await client
    .schema('00_auth')
    .rpc('main_auth_invite_member', {
      target_tenant_id: tenantId,
      target_email: email,
      target_role_id: roleId,
    })
    .single();

  if (error) {
    const status = error.message.includes('Not authorized') ? 403 : 400;
    return new Response(JSON.stringify({ error: error.message }), {
      status,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  }

  // If RESEND_API_KEY is configured, dispatch the invite email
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
          to: email,
          subject: "You've been invited to join a team",
          html: `<p>You have been invited to join the team.</p><p><a href="${inviteUrl}">Click here to accept your invitation</a></p>`,
        }),
      });
      emailSent = emailRes.ok;
      if (!emailRes.ok) {
        console.error('Failed to dispatch invite email:', await emailRes.text());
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
