// @ts-nocheck
// ============================================================
// Edge Function 2: razorpay-webhook (Multi-Tenant Razorpay Webhook Ingress)
// Single public webhook URL, one per tenant/account via ?account_id=<key_id> query param
// (set that as the webhook URL in each tenant's Razorpay Dashboard -> Webhooks).
// Schema: "00_Razorpay"
// ============================================================

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Content-Type": "application/json"
};

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405 });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const supabase = createClient(supabaseUrl, supabaseServiceKey, {
      db: { schema: "00_Razorpay" }
    });

    const url = new URL(req.url);
    const accountId = url.searchParams.get("account_id"); // = Razorpay key_id for the tenant
    if (!accountId) {
      return atomicResponse({ error: "Missing account_id query param on webhook URL" }, 400);
    }

    // Raw body text is required for signature verification - must read before JSON.parse
    const rawBody = await req.text();
    const signature = req.headers.get("x-razorpay-signature") || "";

    const { data: account, error: accErr } = await supabase.rpc("helper_razorpay_get_account_by_key", {
      p_key_id: accountId
    });
    if (accErr || !account || account.length === 0) {
      return atomicResponse({ error: "Unknown Razorpay account_id" }, 404);
    }
    const acc = account[0];

    const { data: webhookSecret, error: secErr } = await supabase.rpc("helper_razorpay_get_secret", {
      p_secret_id: acc.webhook_vault_secret_id
    });
    if (secErr || !webhookSecret) {
      return atomicResponse({ error: "Webhook secret not configured for this account" }, 500);
    }

    const expectedSignature = await hmacSha256Hex(rawBody, webhookSecret);
    if (expectedSignature !== signature) {
      console.error("Razorpay webhook signature mismatch for account_id:", accountId);
      return atomicResponse({ error: "Invalid webhook signature" }, 403);
    }

    const payload = JSON.parse(rawBody);
    const event = payload.event || "unknown";
    const tenantId = acc.tenant_id;

    if (event.startsWith("payment.")) {
      await processPaymentEvent(supabase, tenantId, payload);
    } else if (event.startsWith("order.")) {
      await processOrderEvent(supabase, tenantId, payload);
    } else if (event.startsWith("refund.")) {
      await processRefundEvent(supabase, tenantId, payload);
    } else {
      // Unknown/unhandled event type - still log it for audit via record_transaction fallback
      await supabase.rpc("main_razorpay_record_transaction", {
        p_tenant_id: tenantId,
        p_event_type: event,
        p_data: payload
      }).catch(() => {
        // If dispatch fails for a truly unhandled type, at least don't crash the webhook
        console.warn("Unhandled Razorpay webhook event:", event);
      });
    }

    return atomicResponse({ status: "ok", processed: true }, 200);

  } catch (err: any) {
    console.error("razorpay-webhook processing error:", err);
    return atomicResponse({ error: err.message || "Webhook error" }, 500);
  }
});

function atomicResponse(payload: any, status: number = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: CORS_HEADERS
  });
}

async function processPaymentEvent(supabase: any, tenantId: string, payload: any) {
  const entity = payload.payload?.payment?.entity;
  if (!entity) return;

  await supabase.rpc("main_razorpay_record_transaction", {
    p_tenant_id: tenantId,
    p_event_type: "payment",
    p_data: {
      razorpay_payment_id: entity.id,
      razorpay_order_id: entity.order_id,
      amount: entity.amount,
      currency: entity.currency,
      status: entity.status,
      method: entity.method,
      captured: entity.captured,
      fee: entity.fee,
      tax: entity.tax,
      error_code: entity.error_code,
      error_description: entity.error_description
    }
  });
}

async function processOrderEvent(supabase: any, tenantId: string, payload: any) {
  const entity = payload.payload?.order?.entity;
  if (!entity) return;

  await supabase.rpc("main_razorpay_record_transaction", {
    p_tenant_id: tenantId,
    p_event_type: "order",
    p_data: {
      razorpay_order_id: entity.id,
      amount: entity.amount,
      currency: entity.currency,
      receipt: entity.receipt,
      status: entity.status === "paid" ? "paid" : entity.status,
      notes: entity.notes || {}
    }
  });
}

async function processRefundEvent(supabase: any, tenantId: string, payload: any) {
  const entity = payload.payload?.refund?.entity;
  if (!entity) return;

  const { data: localPayment } = await supabase
    .from("rzp_payments")
    .select("id")
    .eq("razorpay_payment_id", entity.payment_id)
    .single();
  if (!localPayment) {
    console.warn("Refund webhook received for unknown payment:", entity.payment_id);
    return;
  }

  await supabase.rpc("main_razorpay_record_transaction", {
    p_tenant_id: tenantId,
    p_event_type: "refund",
    p_data: {
      payment_id: localPayment.id,
      razorpay_refund_id: entity.id,
      amount: entity.amount,
      status: ["pending", "processed", "failed"].includes(entity.status) ? entity.status : "pending",
      notes: entity.notes || {}
    }
  });
}

// ------------------------------------------------------------
// Helper: HMAC-SHA256 hex digest (Web Crypto) - must match Razorpay's webhook signing scheme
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
