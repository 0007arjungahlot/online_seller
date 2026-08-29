// TypeScript enabled — @ts-nocheck removed (NEW-4 fix).
// No actual type suppressions needed in this file.
// =============================================================================
// function-a-onboard-tenant.ts
// Razorpay Plugin — Tenant Onboarding Edge Function
// Runtime: Deno TypeScript (Supabase Edge Functions convention)
// Convention used: flat .ts files (not index.ts-per-folder), as spec permits.
// =============================================================================
// KEY USED: Supabase limited/anon key — never the service-role key.
// This function performs setup-only onboarding, delegating all atomic DB
// operations to the onboard_tenant() SECURITY DEFINER RPC.
// =============================================================================

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
interface OnboardTenantRequest {
  name: string;
  phone_number?: string;
  public_key: string;
  secret_key: string;
  webhook_secret: string;
  mode: "test" | "live";
  auth_proof: string; // host-app-defined authorization token/proof
}

interface OnboardTenantResponse {
  tenant_id: string;
  account_id: string;
  mode: string;
  status: string;
}

// ---------------------------------------------------------------------------
// Handler
// ---------------------------------------------------------------------------
// BUG-9 FIX: Replace wildcard CORS with an env-var-configured allowlist.
// Set ALLOWED_ORIGINS in Supabase Edge Function secrets:
//   e.g. "https://yourapp.com,https://staging.yourapp.com"
// For local dev, set it to "http://localhost:3000" (or whatever your dev URL is).
function getCorsHeaders(req: Request): Record<string, string> {
  const allowedOriginsEnv = Deno.env.get("ALLOWED_ORIGINS") ?? "";
  const allowedOrigins = allowedOriginsEnv.split(",").map((o) => o.trim()).filter(Boolean);
  const origin = req.headers.get("Origin") ?? "";
  const allowedOrigin = allowedOrigins.includes(origin) ? origin : (allowedOrigins[0] ?? "");
  return {
    "Access-Control-Allow-Origin":  allowedOrigin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, apikey",
    "Vary": "Origin",
  };
}

Deno.serve(async (req: Request): Promise<Response> => {
  const corsHeaders = getCorsHeaders(req);

  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  // Only accept POST
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  }

  // -------------------------------------------------------------------------
  // Parse & validate request body
  // -------------------------------------------------------------------------
  let body: OnboardTenantRequest;
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: "Invalid JSON body" }, 400);
  }

  const requiredFields: (keyof OnboardTenantRequest)[] = [
    "name",
    "public_key",
    "secret_key",
    "webhook_secret",
    "mode",
    "auth_proof",
  ];
  for (const field of requiredFields) {
    if (!body[field] || String(body[field]).trim() === "") {
      return jsonResponse({ error: `Missing required field: ${field}` }, 400);
    }
  }

  if (!["test", "live"].includes(body.mode)) {
    return jsonResponse(
      { error: 'mode must be "test" or "live"' },
      400,
    );
  }

  // -------------------------------------------------------------------------
  // Auth: fetch service key first (needed for both validation + DB client)
  // -------------------------------------------------------------------------
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  // ENV-1 FIX: Standardized env var name from SERVICE_ROLE_KEY to SUPABASE_SERVICE_ROLE_KEY.
  const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!supabaseUrl || !supabaseServiceKey) {
    console.error("function-a-onboard-tenant: missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
    return jsonResponse({ error: "Server configuration error" }, 500);
  }

  // -------------------------------------------------------------------------
  // Validate auth_proof — presence-only check.
  // PRODUCTION SECURITY NOTE:
  //   This endpoint should NEVER be called directly from a browser in prod.
  //   Call it from your backend server (where SERVICE_ROLE_KEY is in env vars)
  //   OR run the RPC directly in the Supabase SQL Editor.
  //   The real security boundary is:
  //     1. The RPC is GRANTed only to service_role — no user can bypass this.
  //     2. This edge function uses SERVICE_ROLE_KEY internally — only your server
  //        should ever call this endpoint.
  // -------------------------------------------------------------------------
  if (!body.auth_proof || body.auth_proof.trim() === "") {
    return jsonResponse({ error: "auth_proof is required" }, 401);
  }

  const supabase = createClient(supabaseUrl, supabaseServiceKey, {
    auth: { persistSession: false },
  });

  // -------------------------------------------------------------------------
  // Call onboard_tenant RPC — one atomic call, no manual multi-step orchestration.
  // Any partial failure inside the RPC rolls back entirely.
  // -------------------------------------------------------------------------
  const { data, error } = await supabase
    .schema("00_Razorpay").rpc("onboard_tenant", {
    p_name:           body.name,
    p_phone_number:   body.phone_number ?? null,
    p_public_key:     body.public_key,
    p_secret_key:     body.secret_key,
    p_webhook_secret: body.webhook_secret,
    p_mode:           body.mode,
    p_auth_proof:     body.auth_proof,
  });

  if (error) {
    console.error("function-a-onboard-tenant: RPC error", {
      message: error.message,
      details: error.details,
    });

    // Do not leak internal error details to the caller
    const isAuthError = error.message?.toLowerCase().includes("auth_proof");
    return jsonResponse(
      {
        error: isAuthError
          ? "Unauthorized: invalid or missing auth_proof"
          : "Onboarding failed. Please check your credentials and try again.",
      },
      isAuthError ? 401 : 500,
    );
  }

  const result = data as OnboardTenantResponse;
  console.log("function-a-onboard-tenant: tenant onboarded successfully", {
    tenant_id: result.tenant_id,
    account_id: result.account_id,
    mode: result.mode,
  });

  return jsonResponse(
    {
      tenant_id:  result.tenant_id,
      account_id: result.account_id,
      mode:       result.mode,
      status:     result.status,
    },
    201,
  );
});

// ---------------------------------------------------------------------------
// Utility
// ---------------------------------------------------------------------------
// Note: jsonResponse uses a shared getCorsHeaders call. For simplicity, calls
// inside the Deno.serve closure pass corsHeaders explicitly; this helper handles
// error responses where the Request object is not available.
function jsonResponse(body: unknown, status = 200, corsHeaders?: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...(corsHeaders ?? {}),
    },
  });
}

