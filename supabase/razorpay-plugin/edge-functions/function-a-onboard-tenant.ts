// @ts-nocheck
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
Deno.serve(async (req: Request): Promise<Response> => {
  // Only accept POST
  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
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

  // Validate auth_proof presence (do not implement authorization logic —
  // that is a host-app concern per §11)
  if (!body.auth_proof || body.auth_proof.trim() === "") {
    return jsonResponse(
      { error: "auth_proof is required (host-app authorization proof)" },
      401,
    );
  }

  // -------------------------------------------------------------------------
  // Create Supabase client
  // Using the limited/anon key — NOT the service-role key.
  // This function relies on the RPC's SECURITY DEFINER to perform privileged ops.
  // -------------------------------------------------------------------------
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");

  if (!supabaseUrl || !supabaseAnonKey) {
    console.error("function-a-onboard-tenant: missing SUPABASE_URL or SUPABASE_ANON_KEY");
    return jsonResponse({ error: "Server configuration error" }, 500);
  }

  // Using the anon key (limited key). The RPC itself runs as SECURITY DEFINER.
  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false },
  });

  // -------------------------------------------------------------------------
  // Call onboard_tenant RPC — one atomic call, no manual multi-step orchestration.
  // Any partial failure inside the RPC rolls back entirely.
  // -------------------------------------------------------------------------
  const { data, error } = await supabase.rpc("00_Razorpay.onboard_tenant", {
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
function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
