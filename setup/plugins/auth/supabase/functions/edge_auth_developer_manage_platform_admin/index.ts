// supabase/functions/edge_auth_developer_manage_platform_admin/index.ts
//
// THE ONLY EDGE FUNCTION IN THIS PLUGIN THAT USES THE SERVICE ROLE.
//
// Grants or revokes platform-admin (root) status for a user, looked up by
// email. This is the single most sensitive operation in the whole system,
// which is exactly why it's the one place service role is used at all —
// everything else (provisioning tenants, inviting staff) runs on the anon
// key via the main_auth_* RPCs and never touches auth.users directly.
//
// The service role is needed here specifically because looking up an
// arbitrary user by email (someone who may already have an account from
// using a totally different tenant) requires the Admin API — an
// RLS-scoped client can't query auth.users by email at all.
//
// Bootstrapping note: the very first platform admin can't be granted
// through this function (no admin exists yet to call it) — insert that
// one row into "00_auth".platform_admins directly via the SQL editor once,
// then every admin after that can go through here.
//
// Request body: { action: 'grant' | 'revoke', email: string }
// Auth: caller must already be a platform admin.

import { createClient } from 'jsr:@supabase/supabase-js@2';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
};

Deno.serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405, headers: CORS_HEADERS });
  }

  const authHeader = req.headers.get('Authorization') ?? '';
  const callerClient = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_ANON_KEY')!,
    { global: { headers: { Authorization: authHeader } } },
  );

  const { data: callerData, error: callerErr } = await callerClient.auth.getUser();
  if (callerErr || !callerData.user) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  }

  // Checked on the caller's own JWT via the RLS-backed helper — never a
  // rubber stamp, and never based on anything the client sent us.
  const { data: isAdmin, error: adminErr } = await callerClient
    .schema('00_auth')
    .rpc('helper_auth_is_platform_admin');
  if (adminErr || !isAdmin) {
    return new Response(JSON.stringify({ error: 'Forbidden — platform admins only' }), {
      status: 403,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  }

  let body: { action?: 'grant' | 'revoke'; email?: string };
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON body' }), {
      status: 400,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  }

  const { action, email } = body;
  if (!action || !email || !['grant', 'revoke'].includes(action)) {
    return new Response(
      JSON.stringify({ error: 'action ("grant" | "revoke") and email are required' }),
      { status: 400, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } },
    );
  }

  const admin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  );

  // Admin API doesn't support filtering by email server-side pre-v2.x —
  // paginate and match. Fine at reasonable user counts; swap for a
  // dedicated lookup if your Supabase SDK version supports one directly.
  let targetUserId: string | undefined;
  for (let page = 1; !targetUserId; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 400,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }
    targetUserId = data.users.find((u: { email?: string; id: string }) => u.email?.toLowerCase() === email.toLowerCase())?.id;
    if (data.users.length < 200) break; // last page
  }

  if (!targetUserId) {
    return new Response(JSON.stringify({ error: `No account found for ${email}` }), {
      status: 404,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  }

  if (action === 'grant') {
    const { error } = await admin
      .schema('00_auth')
      .from('platform_admins')
      .insert({ user_id: targetUserId, granted_by: callerData.user.id })
      .select();
    if (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 400,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }
  } else {
    // Self-revoke guard: an admin revoking themselves would leave no way to
    // recover if they are the last admin, and is almost always a mistake.
    if (targetUserId === callerData.user.id) {
      return new Response(
        JSON.stringify({ error: 'Cannot revoke your own platform-admin status.' }),
        { status: 400, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } },
      );
    }

    // Last-admin guard: count remaining admins before the delete lands.
    // If this revoke would leave zero admins, reject — the only recovery
    // from a zero-admin state is a direct SQL editor insert.
    const { count, error: countErr } = await admin
      .schema('00_auth')
      .from('platform_admins')
      .select('*', { count: 'exact', head: true });
    if (countErr) {
      return new Response(JSON.stringify({ error: countErr.message }), {
        status: 400,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }
    if ((count ?? 0) <= 1) {
      return new Response(
        JSON.stringify({ error: 'Cannot revoke the last platform admin.' }),
        { status: 400, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } },
      );
    }

    const { error } = await admin
      .schema('00_auth')
      .from('platform_admins')
      .delete()
      .eq('user_id', targetUserId);
    if (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 400,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }
  }

  return new Response(JSON.stringify({ userId: targetUserId, email, action }), {
    status: 200,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  });
});
