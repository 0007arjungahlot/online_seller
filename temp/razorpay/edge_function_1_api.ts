// @ts-nocheck
// ============================================================
// Edge Function 1: razorpay-api (Action Router for Tenant Operations & Razorpay API)
// Consolidated Edge Function handling: onboard-account, create-order, verify-payment,
// create-refund, list-transactions.
// Schema: "00_Razorpay"
// ============================================================

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json"
};

const RAZORPAY_API = "https://api.razorpay.com/v1";

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const supabase = createClient(supabaseUrl, supabaseServiceKey, {
      db: { schema: "00_Razorpay" }
    });

    const body = await req.json();
    const action = body.action;

    let result;
    switch (action) {
      case "onboard-account":
        result = await handleOnboardAccount(supabase, body);
        break;

      case "create-order":
        result = await handleCreateOrder(supabase, body);
        break;

      case "verify-payment":
        result = await handleVerifyPayment(supabase, body);
        break;

      case "create-refund":
        result = await handleCreateRefund(supabase, body);
        break;

      case "list-transactions":
        result = await handleListTransactions(supabase, body);
        break;

      default:
        return atomicResponse({ error: `Unknown action: '${action}'` }, 400);
    }

    return atomicResponse(result, 200);

  } catch (err: any) {
    console.error("razorpay-api edge function error:", err);
    return atomicResponse({ error: err.message || "Internal Server Error" }, 500);
  }
});

function atomicResponse(payload: any, status: number = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: CORS_HEADERS
  });
}

// Basic Auth header for Razorpay REST API (key_id:key_secret)
function razorpayAuthHeader(keyId: string, keySecret: string) {
  return "Basic " + btoa(`${keyId}:${keySecret}`);
}

async function getAccountAndSecret(supabase: any, tenantId: string) {
  const { data: account, error: accErr } = await supabase.rpc("helper_razorpay_get_account_by_tenant", {
    p_tenant_id: tenantId
  });
  if (accErr || !account || account.length === 0) throw new Error("No Razorpay account found for tenant");
  const acc = account[0];

  const { data: keySecret, error: secErr } = await supabase.rpc("helper_razorpay_get_secret", {
    p_secret_id: acc.vault_secret_id
  });
  if (secErr || !keySecret) throw new Error("Failed to retrieve Razorpay key_secret");

  return { ...acc, keySecret };
}

// ------------------------------------------------------------
// Internal Action Handler 1: Onboard Tenant + Razorpay Account
// ------------------------------------------------------------
async function handleOnboardAccount(supabase: any, body: any) {
  const { tenant_id, tenant_name, phone_numbers, key_id, key_secret, webhook_secret, mode } = body;

  if (!tenant_id || !tenant_name || !key_id || !key_secret || !webhook_secret) {
    throw new Error("Missing required onboarding fields");
  }

  const { data, error } = await supabase.rpc("main_razorpay_onboard_tenant", {
    p_tenant_id: tenant_id,
    p_tenant_name: tenant_name,
    p_phone_numbers: phone_numbers || [],
    p_key_id: key_id,
    p_key_secret: key_secret,
    p_webhook_secret: webhook_secret,
    p_mode: mode || "test"
  });
  if (error) throw new Error(`Onboarding error: ${error.message}`);

  return { success: true, ...data };
}

// ------------------------------------------------------------
// Internal Action Handler 2: Create Razorpay Order (called by the client before Checkout)
// ------------------------------------------------------------
async function handleCreateOrder(supabase: any, body: any) {
  const { tenant_id, amount, currency, receipt, notes } = body;

  if (!tenant_id || !amount) {
    throw new Error("Missing required fields (tenant_id, amount)");
  }

  const acc = await getAccountAndSecret(supabase, tenant_id);

  const rpRes = await fetch(`${RAZORPAY_API}/orders`, {
    method: "POST",
    headers: {
      "Authorization": razorpayAuthHeader(acc.key_id, acc.keySecret),
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      amount,
      currency: currency || "INR",
      receipt: receipt || `rcpt_${Date.now()}`,
      notes: notes || {}
    })
  });

  const rpData = await rpRes.json();
  if (!rpRes.ok) throw new Error(`Razorpay Order Error: ${JSON.stringify(rpData.error || rpData)}`);

  const { data: recordResult, error: recErr } = await supabase.rpc("main_razorpay_record_transaction", {
    p_tenant_id: tenant_id,
    p_event_type: "order",
    p_data: {
      razorpay_order_id: rpData.id,
      amount: rpData.amount,
      currency: rpData.currency,
      receipt: rpData.receipt,
      status: "created",
      notes: notes || {}
    }
  });
  if (recErr) throw new Error(`Order record error: ${recErr.message}`);

  return {
    success: true,
    order: {
      id: rpData.id,
      amount: rpData.amount,
      currency: rpData.currency,
      key_id: acc.key_id
    },
    db_order_id: recordResult?.order_id
  };
}

// ------------------------------------------------------------
// Internal Action Handler 3: Verify Payment Signature (called by client after Checkout success)
// ------------------------------------------------------------
async function handleVerifyPayment(supabase: any, body: any) {
  const { tenant_id, razorpay_order_id, razorpay_payment_id, razorpay_signature } = body;

  if (!tenant_id || !razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    throw new Error("Missing required verify-payment fields");
  }

  const acc = await getAccountAndSecret(supabase, tenant_id);

  const expectedSignature = await hmacSha256Hex(`${razorpay_order_id}|${razorpay_payment_id}`, acc.keySecret);
  if (expectedSignature !== razorpay_signature) {
    throw new Error("Payment signature verification failed");
  }

  // Fetch authoritative payment details from Razorpay rather than trusting client input
  const rpRes = await fetch(`${RAZORPAY_API}/payments/${razorpay_payment_id}`, {
    headers: { "Authorization": razorpayAuthHeader(acc.key_id, acc.keySecret) }
  });
  const rpData = await rpRes.json();
  if (!rpRes.ok) throw new Error(`Razorpay Payment Fetch Error: ${JSON.stringify(rpData.error || rpData)}`);

  const { data: recordResult, error: recErr } = await supabase.rpc("main_razorpay_record_transaction", {
    p_tenant_id: tenant_id,
    p_event_type: "payment",
    p_data: {
      razorpay_payment_id: rpData.id,
      razorpay_order_id: rpData.order_id,
      amount: rpData.amount,
      currency: rpData.currency,
      status: rpData.status,
      method: rpData.method,
      captured: rpData.captured,
      fee: rpData.fee,
      tax: rpData.tax,
      error_code: rpData.error_code,
      error_description: rpData.error_description
    }
  });
  if (recErr) throw new Error(`Payment record error: ${recErr.message}`);

  return {
    success: true,
    verified: true,
    payment_status: rpData.status,
    db_payment_id: recordResult?.payment_id
  };
}

// ------------------------------------------------------------
// Internal Action Handler 4: Create Refund
// ------------------------------------------------------------
async function handleCreateRefund(supabase: any, body: any) {
  const { tenant_id, razorpay_payment_id, amount, notes } = body;

  if (!tenant_id || !razorpay_payment_id) {
    throw new Error("Missing required fields (tenant_id, razorpay_payment_id)");
  }

  const acc = await getAccountAndSecret(supabase, tenant_id);

  const { data: localPayment, error: lookupErr } = await supabase
    .from("rzp_payments")
    .select("id")
    .eq("razorpay_payment_id", razorpay_payment_id)
    .single();
  if (lookupErr || !localPayment) throw new Error("Payment not found locally - cannot refund");

  const rpRes = await fetch(`${RAZORPAY_API}/payments/${razorpay_payment_id}/refund`, {
    method: "POST",
    headers: {
      "Authorization": razorpayAuthHeader(acc.key_id, acc.keySecret),
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      ...(amount ? { amount } : {}),
      notes: notes || {}
    })
  });

  const rpData = await rpRes.json();
  if (!rpRes.ok) throw new Error(`Razorpay Refund Error: ${JSON.stringify(rpData.error || rpData)}`);

  const { data: recordResult, error: recErr } = await supabase.rpc("main_razorpay_record_transaction", {
    p_tenant_id: tenant_id,
    p_event_type: "refund",
    p_data: {
      payment_id: localPayment.id,
      razorpay_refund_id: rpData.id,
      amount: rpData.amount,
      status: ["pending", "processed", "failed"].includes(rpData.status) ? rpData.status : "pending",
      notes: notes || {}
    }
  });
  if (recErr) throw new Error(`Refund record error: ${recErr.message}`);

  return {
    success: true,
    refund: { id: rpData.id, amount: rpData.amount, status: rpData.status },
    db_refund_id: recordResult?.refund_id
  };
}

// ------------------------------------------------------------
// Internal Action Handler 5: List Transactions (trusted server-side read, e.g. test tooling)
// ------------------------------------------------------------
async function handleListTransactions(supabase: any, body: any) {
  const { tenant_id, limit } = body;
  if (!tenant_id) throw new Error("Missing required field (tenant_id)");

  const { data, error } = await supabase
    .from("view_rzp_transactions")
    .select("*")
    .eq("tenant_id", tenant_id)
    .order("created_at", { ascending: false })
    .limit(limit || 50);
  if (error) throw new Error(`List transactions error: ${error.message}`);

  return { success: true, transactions: data };
}

// ------------------------------------------------------------
// Helper: HMAC-SHA256 hex digest (Web Crypto)
// ------------------------------------------------------------
async function hmacSha256Hex(message: string, secret: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return Array.from(new Uint8Array(signature))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
