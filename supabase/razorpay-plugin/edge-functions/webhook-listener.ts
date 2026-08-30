// TypeScript enabled — @ts-nocheck removed (NEW-4 fix).
// Deno globals (Deno.serve, Deno.env) are typed via "lib": ["deno.window"] in deno.json.
// All payload casts use 'as Record<string, unknown>' which is correct for untyped webhook JSON.
// =============================================================================
// webhook-listener.ts
// Razorpay Plugin — Webhook Listener Edge Function
// Runtime: Deno TypeScript (Supabase Edge Functions convention)
// Convention used: flat .ts files (not index.ts-per-folder), as spec permits.
// =============================================================================
// KEY USED: SERVICE-ROLE (all-access) key — THIS IS THE ONE LEGITIMATE USE.
// There is no logged-in tenant behind a webhook request; the service-role key
// is required so the function can read accounts (to resolve the webhook secret)
// and write to webhook_log and transaction tables.
// This is called out explicitly per spec §3 / §7.
// =============================================================================

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// ---------------------------------------------------------------------------
// Signature failure rate tracking
// Per spec §2: emit alert if > SIGNATURE_FAIL_THRESHOLD failures in SIGNATURE_FAIL_WINDOW_MS
// ---------------------------------------------------------------------------
const signatureFailureLog: number[] = [];    // timestamps (ms) of recent failures
const SIGNATURE_FAIL_THRESHOLD    = 5;       // "more than a handful"
const SIGNATURE_FAIL_WINDOW_MS    = 5 * 60 * 1000; // 5 minutes

// ---------------------------------------------------------------------------
// Metrics buffer
// ---------------------------------------------------------------------------
const metricsBuffer: MetricEntry[] = [];

interface MetricEntry {
  metric:    string;
  tenant_id: string | null;
  value:     number;
  timestamp: string;
  labels?:   Record<string, string>;
}

// ---------------------------------------------------------------------------
// Main Handler
// ---------------------------------------------------------------------------
Deno.serve(async (req: Request): Promise<Response> => {
  // We need the raw body for HMAC verification — read it BEFORE any JSON parse.
  const rawBody = await req.text();

  const supabaseUrl         = Deno.env.get("SUPABASE_URL")!;
  // SERVICE-ROLE key — the one legitimate use in this entire plugin.
  // Reason: no logged-in tenant exists behind a Razorpay webhook delivery;
  // we need elevated access to resolve the account + write to protected tables.
  const supabaseServiceKey  = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

  if (!supabaseUrl || !supabaseServiceKey) {
    console.error("webhook-listener: missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
    return new Response("Server configuration error", { status: 500 });
  }

  // Use service-role client — required because no user session exists here.
  const supabase = createClient(supabaseUrl, supabaseServiceKey, {
    auth: { persistSession: false },
  });

  // -------------------------------------------------------------------------
  // Step 1: Read identifying info from the raw payload (WITHOUT parsing JSON)
  // We need the account's public_key or equivalent identifier to look up
  // the webhook secret. Razorpay sends the webhook from a known endpoint.
  //
  // Strategy: Razorpay includes the account/key_id in the event payload.
  // We do a minimal pre-parse to extract only the account identifier,
  // then verify the HMAC before fully processing.
  //
  // NOTE: We parse ONLY enough to resolve the account. Full parse happens
  // after signature verification (step 5).
  // -------------------------------------------------------------------------
  let accountPublicKey: string | null = null;
  try {
    // Extract account_id / key_id from the raw body without full parse.
    // Razorpay event payloads include 'account_id' at the top level.
    const quickParse = JSON.parse(rawBody) as Record<string, unknown>;
    accountPublicKey = (quickParse?.account_id as string) ?? null;
  } catch {
    // Can't even extract account identifier — reject.
    recordSignatureFailure(null, req);
    return new Response("Bad Request", { status: 400 });
  }

  if (!accountPublicKey) {
    // No account identifier — can't look up webhook secret.
    recordSignatureFailure(null, req);
    return new Response("Bad Request: missing account_id", { status: 400 });
  }

  // -------------------------------------------------------------------------
  // Step 2: Resolve account and fetch webhook secret pointer
  // -------------------------------------------------------------------------
  let webhookSecretVaultId: string;
  let tenantId: string | null = null;

  try {
    const { data: accountData, error: accountError } = await supabase
      .schema("00_Razorpay").rpc("get_account_by_public_key", { p_public_key: accountPublicKey });
    if (accountError || !accountData) {
      console.warn("webhook-listener: unknown account_id", { account_id: accountPublicKey });
      recordSignatureFailure(accountPublicKey, req);
      return new Response("Bad Request: unknown account", { status: 400 });
    }
    const account = accountData as {
      id: string;
      tenant_id: string;
      webhook_secret_vault_id: string;
    };
    webhookSecretVaultId = account.webhook_secret_vault_id;
    tenantId = account.tenant_id;
  } catch (err) {
    console.error("webhook-listener: error resolving account", String(err));
    return new Response("Internal Server Error", { status: 500 });
  }

  // -------------------------------------------------------------------------
  // Step 3: Retrieve webhook secret from Vault (internal only — never returned)
  // -------------------------------------------------------------------------
  let webhookSecret: string;
  try {
    const { data: secretData, error: secretError } = await supabase
      .schema("00_Razorpay").rpc("get_secret", { p_vault_id: webhookSecretVaultId });
    if (secretError || !secretData) {
      console.error("webhook-listener: failed to retrieve webhook secret from Vault", secretError);
      return new Response("Internal Server Error", { status: 500 });
    }
    webhookSecret = secretData as string;
  } catch (err) {
    console.error("webhook-listener: Vault error", String(err));
    return new Response("Internal Server Error", { status: 500 });
  }

  // -------------------------------------------------------------------------
  // Step 4: Compute HMAC-SHA256 over the RAW body (before any parse)
  // -------------------------------------------------------------------------
  const encoder      = new TextEncoder();
  const keyData      = encoder.encode(webhookSecret);
  const msgData      = encoder.encode(rawBody);
  const cryptoKey    = await crypto.subtle.importKey(
    "raw", keyData, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  const signatureBytes = await crypto.subtle.sign("HMAC", cryptoKey, msgData);
  const expectedSig  = Array.from(new Uint8Array(signatureBytes))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  const receivedSig  = req.headers.get("X-Razorpay-Signature") ?? "";

  // Constant-time comparison — prevents timing attacks
  if (!timingSafeEqual(expectedSig, receivedSig)) {
    // Step 4a: Signature mismatch — respond 400 immediately.
    // Log METADATA ONLY — never log the payload on mismatch (per spec).
    recordSignatureFailure(accountPublicKey, req);

    // Emit webhook signature failure metric (§2)
    emitMetric("webhook_signature_failure", tenantId, 1);

    // Check if failure rate crosses the alert threshold
    checkSignatureFailureRateAlert();

    console.warn("webhook-listener: SIGNATURE_MISMATCH", {
      timestamp:     new Date().toISOString(),
      account_id:    accountPublicKey,
      tenant_id:     tenantId,
      source_ip:     req.headers.get("CF-Connecting-IP")
                  ?? req.headers.get("X-Forwarded-For")
                  ?? "unknown",
      // NOTE: payload is intentionally NOT logged here.
    });

    flushMetrics();
    return new Response("Unauthorized", { status: 400 });
  }

  // -------------------------------------------------------------------------
  // Step 5: Signature verified. NOW parse the body.
  // -------------------------------------------------------------------------
  let event: Record<string, unknown>;
  try {
    event = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    console.error("webhook-listener: failed to parse verified payload");
    return new Response("Bad Request", { status: 400 });
  }

  const eventId   = event.id as string | undefined;
  const eventType = event.event as string | undefined;

  if (!eventId || !eventType) {
    console.error("webhook-listener: missing event id or event type in verified payload");
    return new Response("Bad Request", { status: 400 });
  }

  // -------------------------------------------------------------------------
  // Step 6: Idempotency check (defense-in-depth; real backstop = UNIQUE constraint)
  // -------------------------------------------------------------------------
  const { data: alreadyRecorded, error: dupCheckError } = await supabase
    .schema("00_Razorpay").rpc("has_webhook_event_been_recorded", { p_event_id: eventId });
  if (dupCheckError) {
    console.error("webhook-listener: duplicate check failed", dupCheckError);
    // Don't fail the response — the UNIQUE constraint will catch a real duplicate.
  }
  if (alreadyRecorded) {
    console.log("webhook-listener: duplicate event — already processed", { event_id: eventId });
    return new Response("OK", { status: 200 });
  }

  // -------------------------------------------------------------------------
  // Step 7: Log the webhook event
  // -------------------------------------------------------------------------
  const { error: logError } = await supabase.schema("00_Razorpay").rpc("log_webhook_event", {
    p_tenant_id:         tenantId,
    p_razorpay_event_id: eventId,
    p_event_type:        eventType,
    p_payload:           event,
  });

  if (logError) {
    if (logError.message?.includes("unique") || logError.code === "23505") {
      // UNIQUE constraint caught a race — already processed.
      return new Response("OK", { status: 200 });
    }
    console.error("webhook-listener: failed to log webhook event", logError);
    return new Response("Internal Server Error", { status: 500 });
  }

  // -------------------------------------------------------------------------
  // Step 8: Route by event type into record_transaction
  // -------------------------------------------------------------------------
  await routeWebhookEvent(supabase, tenantId, eventType, event);

  flushMetrics();
  return new Response("OK", { status: 200 });
});

// =============================================================================
// Event Router
// =============================================================================

async function routeWebhookEvent(
  supabase:  ReturnType<typeof createClient>,
  tenantId:  string | null,
  eventType: string,
  event:     Record<string, unknown>,
): Promise<void> {
  if (!tenantId) {
    console.warn("webhook-listener: cannot route event — tenantId unknown", { event_type: eventType });
    return;
  }

  try {
    // payment events
    if (eventType.startsWith("payment.")) {
      const payment = ((event.payload as Record<string, unknown>)?.payment as Record<string, unknown>)?.entity as Record<string, unknown>;
      if (payment) {
        // BUG-8 FIX: payment.order_id and payment.subscription_id from Razorpay
        // are strings like "order_ABC" / "sub_ABC", not internal UUIDs.
        // The record_transaction RPC casts them to uuid, so resolve first.
        let dbOrderId: string | null = null;
        let dbSubscriptionId: string | null = null;

        if (payment.order_id) {
          const { data: orderRow } = await supabase
            .schema("00_Razorpay").from("orders")
            .select("id")
            .eq("razorpay_order_id", payment.order_id as string)
            .eq("tenant_id", tenantId)
            .maybeSingle();
          dbOrderId = orderRow?.id ?? null;
        }

        if (payment.subscription_id) {
          const { data: subRow } = await supabase
            .schema("00_Razorpay").from("subscriptions")
            .select("id")
            .eq("razorpay_subscription_id", payment.subscription_id as string)
            .eq("tenant_id", tenantId)
            .maybeSingle();
          dbSubscriptionId = subRow?.id ?? null;
        }

        await supabase.schema("00_Razorpay").rpc("record_transaction", {
          p_tenant_id:   tenantId,
          p_record_type: "payment",
          p_payload: {
            razorpay_payment_id: payment.id,
            order_id:            dbOrderId,           // internal UUID (resolved above)
            subscription_id:     dbSubscriptionId,   // internal UUID (resolved above)
            amount:              String(payment.amount ?? 0),
            currency:            payment.currency ?? "INR",
            status:              payment.status ?? "failed",
            method:              payment.method ?? null,
            captured:            String(payment.captured ?? false),
            fee:                 payment.fee ? String(payment.fee) : null,
            tax:                 payment.tax ? String(payment.tax) : null,
            error_code:          payment.error_code ?? null,
            error_message:       payment.error_description ?? null,
          },
          p_event_id:   (event.id as string),
          p_event_type: eventType,
        });
      }
      return;
    }

    // refund events
    if (eventType.startsWith("refund.")) {
      const refund = ((event.payload as Record<string, unknown>)?.refund as Record<string, unknown>)?.entity as Record<string, unknown>;
      if (refund) {
        // BUG-2 FIX: refund.payment_id from Razorpay is a string like "pay_ABC123".
        // The record_transaction RPC for refunds casts payment_id to uuid, so we must
        // resolve the internal UUID first by looking up payments by razorpay_payment_id.
        const { data: paymentRow, error: payLookupErr } = await supabase
          .schema("00_Razorpay")
          .from("payments")
          .select("id")
          .eq("razorpay_payment_id", refund.payment_id as string)
          .eq("tenant_id", tenantId)
          .maybeSingle();

        if (payLookupErr || !paymentRow?.id) {
          console.error("webhook-listener: cannot resolve payment UUID for refund", {
            razorpay_payment_id: refund.payment_id,
            tenant_id: tenantId,
            error: payLookupErr?.message,
          });
          // Don't crash the whole webhook — log and return OK so Razorpay doesn't retry.
          return;
        }

        await supabase.schema("00_Razorpay").rpc("record_transaction", {
          p_tenant_id:   tenantId,
          p_record_type: "refund",
          p_payload: {
            payment_id:         paymentRow.id,  // internal UUID (resolved above)
            razorpay_refund_id: refund.id,
            idempotency_key:    `webhook_${event.id as string}`,
            amount:             String(refund.amount ?? 0),
            status:             refund.status ?? "pending",
            notes:              refund.notes ?? null,
          },
          p_event_id:   (event.id as string),
          p_event_type: eventType,
        });
      }
      return;
    }

    // dispute events
    if (eventType.startsWith("dispute.")) {
      const dispute = ((event.payload as Record<string, unknown>)?.dispute as Record<string, unknown>)?.entity as Record<string, unknown>;
      if (dispute) {
        // BUG-7 FIX: dispute.payment_id from Razorpay is "pay_ABC123", not a UUID.
        // Resolve to internal UUID before calling the RPC (same fix as BUG-2 for refunds).
        const { data: paymentRow, error: payLookupErr } = await supabase
          .schema("00_Razorpay")
          .from("payments")
          .select("id")
          .eq("razorpay_payment_id", dispute.payment_id as string)
          .eq("tenant_id", tenantId)
          .maybeSingle();

        if (payLookupErr || !paymentRow?.id) {
          console.error("webhook-listener: cannot resolve payment UUID for dispute", {
            razorpay_payment_id: dispute.payment_id,
            tenant_id: tenantId,
            error: payLookupErr?.message,
          });
          return;
        }

        const { error: dispErr } = await supabase.schema("00_Razorpay").rpc("record_transaction", {
          p_tenant_id:   tenantId,
          p_record_type: "dispute",
          p_payload: {
            payment_id:           paymentRow.id,  // internal UUID (resolved above)
            razorpay_dispute_id:  dispute.id,
            amount:               String(dispute.amount ?? 0),
            reason:               dispute.reason ?? null,
            status:               dispute.status ?? "open",
            notes:                null,
          },
          p_event_id:   (event.id as string),
          p_event_type: eventType,
        });

        if (!dispErr && eventType === "dispute.created") {
          // ALERT: new dispute created — disputes carry response deadlines.
          console.error("ALERT", JSON.stringify({
            alert_type:         "new_dispute_created",
            severity:           "high",
            tenant_id:          tenantId,
            razorpay_dispute_id: dispute.id,
            payment_id:         paymentRow.id,
            amount:             dispute.amount,
            reason:             dispute.reason,
            message:            "A new payment dispute has been created. Card network response deadline applies — investigate immediately.",
            created_at:         new Date().toISOString(),
          }));
          emitMetric("dispute_created", tenantId, 1);
        }
      }
      return;
    }

    // subscription events
    if (eventType.startsWith("subscription.")) {
      const subscription = ((event.payload as Record<string, unknown>)?.subscription as Record<string, unknown>)?.entity as Record<string, unknown>;
      if (subscription) {
        await supabase.schema("00_Razorpay").rpc("record_transaction", {
          p_tenant_id:   tenantId,
          p_record_type: "subscription",
          p_payload: {
            razorpay_subscription_id: subscription.id,
            razorpay_plan_id:         subscription.plan_id ?? null,
            customer_phone:           null,   // not in webhook payload; already stored at creation
            status:                   subscription.status ?? "created",
            current_cycle:            subscription.paid_count ?? null,
            total_cycles:             subscription.total_count ?? null,
            notes:                    subscription.notes ?? null,
          },
          p_event_id:   (event.id as string),
          p_event_type: eventType,
        });
      }
      return;
    }

    // order events
    if (eventType.startsWith("order.")) {
      const order = ((event.payload as Record<string, unknown>)?.order as Record<string, unknown>)?.entity as Record<string, unknown>;
      if (order) {
        await supabase.schema("00_Razorpay").rpc("record_transaction", {
          p_tenant_id:   tenantId,
          p_record_type: "order",
          p_payload: {
            razorpay_order_id: order.id,
            idempotency_key:   `webhook_${event.id as string}`,
            customer_phone:    null,   // not in webhook payload
            session_device_id: null,
            amount:            String(order.amount ?? 0),
            currency:          order.currency ?? "INR",
            receipt:           order.receipt ?? null,
            status:            order.status ?? "created",
            notes:             order.notes ?? null,
          },
          p_event_id:   (event.id as string),
          p_event_type: eventType,
        });
      }
      return;
    }

    console.warn("webhook-listener: unhandled event type", { event_type: eventType });
  } catch (err) {
    console.error("webhook-listener: error routing event", {
      event_type: eventType,
      tenant_id:  tenantId,
      error:      String(err),
    });
  }
}

// =============================================================================
// Signature Failure Rate Tracking (§2)
// =============================================================================

function recordSignatureFailure(accountId: string | null, _req: Request): void {
  const now = Date.now();
  signatureFailureLog.push(now);
  // Purge entries outside the window
  while (signatureFailureLog.length > 0 && signatureFailureLog[0] < now - SIGNATURE_FAIL_WINDOW_MS) {
    signatureFailureLog.shift();
  }
}

function checkSignatureFailureRateAlert(): void {
  const now = Date.now();
  const recentFailures = signatureFailureLog.filter((t) => t >= now - SIGNATURE_FAIL_WINDOW_MS);
  if (recentFailures.length >= SIGNATURE_FAIL_THRESHOLD) {
    // ALERT: signature failure rate spike — possible probing attempt (§2 / §8).
    console.error("ALERT", JSON.stringify({
      alert_type:    "webhook_signature_failure_spike",
      severity:      "high",
      message:       `Webhook signature failures: ${recentFailures.length} in the last 5 minutes. Possible probing attempt against the webhook endpoint.`,
      failure_count: recentFailures.length,
      window_ms:     SIGNATURE_FAIL_WINDOW_MS,
      timestamp:     new Date().toISOString(),
    }));
  }
}

// =============================================================================
// Metrics
// =============================================================================

function emitMetric(metricName: string, tenantId: string | null, value: number): void {
  metricsBuffer.push({
    metric:    metricName,
    tenant_id: tenantId,
    value,
    timestamp: new Date().toISOString(),
  });
}

function flushMetrics(): void {
  if (metricsBuffer.length > 0) {
    console.log("METRICS", JSON.stringify({
      type:    "metrics_flush",
      metrics: metricsBuffer.splice(0),
    }));
  }
}

// =============================================================================
// Utilities
// =============================================================================

/** Constant-time string comparison to prevent timing attacks. */
function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  const aBytes = new TextEncoder().encode(a);
  const bBytes = new TextEncoder().encode(b);
  let diff = 0;
  for (let i = 0; i < aBytes.length; i++) {
    diff |= aBytes[i] ^ bBytes[i];
  }
  return diff === 0;
}
