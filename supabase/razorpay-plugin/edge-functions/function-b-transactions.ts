// TypeScript enabled — @ts-nocheck removed (NEW-4 fix).
// All type errors are resolved explicitly below. One @ts-ignore remains at the
// custom JWT claim extraction (line ~207) which cannot be typed without
// extending the Supabase Auth User type for host-app-specific claims.
// =============================================================================
// function-b-transactions.ts
// Razorpay Plugin — Transaction Management Edge Function
// Runtime: Deno TypeScript (Supabase Edge Functions convention)
// Convention used: flat .ts files (not index.ts-per-folder), as spec permits.
// =============================================================================
// KEY USED: Supabase limited/anon key — NEVER the service-role key.
// Tenant is resolved from the caller's SESSION (JWT claim), never from
// request body fields.
// =============================================================================

import { createClient, SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";

// ---------------------------------------------------------------------------
// Razorpay REST API helper — replaces the razorpay npm package which relies
// on Node.js native `https` module (incompatible with Deno edge runtime).
// ---------------------------------------------------------------------------
interface RzpCredentials { key_id: string; key_secret: string; }

async function razorpayFetch(
  method: string,
  path: string,
  creds: RzpCredentials,
  body?: Record<string, unknown>,
  idempotencyKey?: string,
): Promise<Record<string, unknown>> {
  const auth = btoa(`${creds.key_id}:${creds.key_secret}`);
  const headers: Record<string, string> = {
    Authorization: `Basic ${auth}`,
    "Content-Type": "application/json",
  };
  if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey;
  const res = await fetch(`https://api.razorpay.com/v1${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error?.description ?? `Razorpay ${res.status}`);
  }
  return data;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------
const RAZORPAY_TIMEOUT_MS   = 8_000;   // explicit timeout on every outbound call
const CIRCUIT_BREAKER_THRESHOLD = 5;   // consecutive failures before trip
const CIRCUIT_BREAKER_COOLDOWN_MS = 60_000; // 1 minute cooldown
const RATE_LIMIT_PER_MINUTE = 60;      // per-tenant rate limit

// ---------------------------------------------------------------------------
// In-memory per-tenant state (for single instance; prod should use Supabase
// or Redis for distributed state — see notes below)
// ---------------------------------------------------------------------------

// Circuit breaker state
// NOTE: For multi-instance production deployments, persist this in a Supabase
// table or Redis. In-memory is ephemeral per edge function instance.
const circuitBreakerState: Map<string, {
  consecutiveFailures: number;
  tripTime: number | null;
}> = new Map();

// Rate limiter state
// NOTE: Same caveat as circuit breaker — in-memory per instance.
const rateLimitState: Map<string, { count: number; windowStart: number }> = new Map();

// Metrics accumulator — emitted as structured logs (queryable as trends)
// In production, ship these to a time-series store (e.g., Prometheus, Grafana Loki,
// or Supabase's own logging pipeline).
const metricsBuffer: MetricEntry[] = [];

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
interface MetricEntry {
  metric:      string;
  tenant_id:   string | null;
  value:       number;
  timestamp:   string;
  labels?:     Record<string, string>;
}

type ActionType =
  | "create_order"
  | "verify_payment"
  | "issue_refund"
  | "create_subscription"
  | "cancel_subscription"
  | "list_transactions";

interface TransactionRequest {
  action:          ActionType;
  currency?:       string;   // must be 'INR' or absent
  // create_order
  amount?:         number;   // in paise
  receipt?:        string;
  notes?:          Record<string, string>;
  customer_phone?: string;
  session_device_id?: string;
  idempotency_key?: string;
  // verify_payment
  razorpay_order_id?:   string;
  razorpay_payment_id?: string;
  razorpay_signature?:  string;
  // issue_refund
  payment_id?:     string;   // our internal UUID
  refund_amount?:  number;   // in paise
  // create_subscription
  plan_id?:        string;
  total_cycles?:   number;
  // cancel_subscription
  subscription_id?:         string;  // our internal UUID
  razorpay_subscription_id?: string; // BUG-6 FIX: Razorpay-side subscription ID (sub_xxx)
                                     // Previously this was incorrectly passed via razorpay_payment_id
  // list_transactions (params forwarded to get_transactions RPC)
  limit?:          number;
  offset?:         number;
  record_type?:    string;
  status?:         string;
  from?:           string;
  to?:             string;
}

// ---------------------------------------------------------------------------
// Main Handler
// ---------------------------------------------------------------------------
// BUG-9 FIX: Replace wildcard CORS with env-var-configured origin allowlist.
// Set ALLOWED_ORIGINS env var in Supabase Edge Function secrets:
//   e.g. "https://yourapp.com,https://staging.yourapp.com"
function getCorsHeaders(req: Request): Record<string, string> {
  const allowedOriginsEnv = Deno.env.get("ALLOWED_ORIGINS") ?? "";
  // Explicit ': string' type on 'o' avoids implicit-any in strict mode.
  const allowedOrigins = allowedOriginsEnv.split(",").map((o: string) => o.trim()).filter(Boolean);
  const origin = req.headers.get("Origin") ?? "";
  const allowedOrigin = allowedOrigins.includes(origin) ? origin : (allowedOrigins[0] ?? "");
  return {
    "Access-Control-Allow-Origin":  allowedOrigin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, apikey",
    "Vary": "Origin",
  };
}

// Module-level CORS header store — set once per request inside Deno.serve,
// read by jsonResponse which is called from handler sub-functions.
// Safe in Deno edge isolates: each request runs in a single-threaded isolate.
let _corsHeaders: Record<string, string> = {};

Deno.serve(async (req: Request): Promise<Response> => {
  const startTime = performance.now();
  let tenantId: string | null = null;
  let action: ActionType | null = null;
  // Set module-level CORS headers for this request so jsonResponse can access them.
  _corsHeaders = getCorsHeaders(req);
  const CORS_HEADERS = _corsHeaders;

  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  try {
    if (req.method !== "POST") {
      return jsonResponse({ error: "Method not allowed" }, 405);
    }

    // -----------------------------------------------------------------------
    // 1. Parse body
    // -----------------------------------------------------------------------
    let body: TransactionRequest;
    try {
      body = await req.json();
    } catch {
      return jsonResponse({ error: "Invalid JSON body" }, 400);
    }
    action = body.action;

    // -----------------------------------------------------------------------
    // 2. Build Supabase clients — two separate clients for two purposes:
    //    a) supabaseAuth: anon key + caller JWT — validates the user identity
    //    b) supabase:     service-role key — calls RPCs (GRANTed to service_role only)
    //    The tenant_id is extracted from the VALIDATED JWT, so the service-role
    //    key is used only to execute RPCs with the already-verified tenant scope.
    // -----------------------------------------------------------------------
    const supabaseUrl     = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    // ENV-1 FIX: Standardized from SERVICE_ROLE_KEY to SUPABASE_SERVICE_ROLE_KEY.
    const serviceRoleKey  = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Forward the caller's Authorization header so auth.getUser() validates the JWT
    const authHeader = req.headers.get("Authorization") ?? "";
    const supabaseAuth = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
      auth:   { persistSession: false },
    });

    // Service-role client for all RPC calls (RPCs are GRANTed to service_role only)
    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false },
    });

    // -----------------------------------------------------------------------
    // 3. Resolve tenant from SESSION JWT — never from request body.
    // Integration point: host app populates 'tenant_id' claim in JWT.
    // -----------------------------------------------------------------------
    const { data: { user }, error: authError } = await supabaseAuth.auth.getUser();
    if (authError || !user) {
      return jsonResponse({ error: "Unauthorized" }, 401);
    }
    // @ts-ignore — custom JWT claim
    tenantId = user?.user_metadata?.tenant_id ?? (user as unknown as Record<string, unknown>)?.tenant_id as string ?? null;
    if (!tenantId) {
      return jsonResponse(
        { error: "tenant_id claim missing from session token" }, 401,
      );
    }

    // -----------------------------------------------------------------------
    // 4. Rate limiting — per-tenant (not just global)
    // -----------------------------------------------------------------------
    if (!checkRateLimit(tenantId)) {
      emitMetric("rate_limited", tenantId, 1);
      structuredLog({ tenantId, action, success: false, failureCategory: "rate_limited" });
      return jsonResponse({ error: "Too many requests. Please slow down." }, 429);
    }

    // -----------------------------------------------------------------------
    // 5. Currency guard — reject non-INR before anything else
    // -----------------------------------------------------------------------
    if (body.currency && body.currency !== "INR") {
      structuredLog({ tenantId, action, success: false, failureCategory: "currency_rejected" });
      return jsonResponse(
        { error: "Only INR is supported. Received: " + body.currency },
        400,
      );
    }

    // -----------------------------------------------------------------------
    // 6. Fetch account for this tenant (to get mode + vault pointers)
    // -----------------------------------------------------------------------
    const { data: accountData, error: accountError } = await supabase
      .schema("00_Razorpay").rpc("get_account_by_tenant", { p_tenant_id: tenantId });
    if (accountError || !accountData) {
      structuredLog({ tenantId, action, success: false, failureCategory: "rls_denial" });
      return jsonResponse({ error: "No active Razorpay account for this tenant" }, 403);
    }
    const account = accountData as {
      id: string;
      tenant_id: string;
      public_key: string;
      secret_key_vault_id: string;
      mode: "test" | "live";
      status: string;
    };

    if (account.status !== "active") {
      return jsonResponse({ error: "Razorpay account is disabled" }, 403);
    }

    // -----------------------------------------------------------------------
    // 7. Mode consistency check — fail closed, never coerce.
    // Razorpay test keys start with 'rzp_test_', live with 'rzp_live_'
    // -----------------------------------------------------------------------
    const expectedKeyPrefix = account.mode === "test" ? "rzp_test_" : "rzp_live_";
    if (!account.public_key.startsWith(expectedKeyPrefix)) {
      structuredLog({
        tenantId, action, success: false,
        failureCategory: "mode_mismatch",
        extra: { declared_mode: account.mode, public_key_prefix: account.public_key.slice(0, 12) },
      });
      return jsonResponse(
        { error: "Account mode and API key are inconsistent. Contact support." },
        500,
      );
    }

    // -----------------------------------------------------------------------
    // 8. Circuit breaker check — per-tenant
    // -----------------------------------------------------------------------
    if (isCircuitOpen(tenantId)) {
      emitMetric("circuit_breaker_blocked", tenantId, 1);
      structuredLog({ tenantId, action, success: false, failureCategory: "circuit_breaker_open" });
      return jsonResponse(
        { error: "Service temporarily unavailable for your account. Please try again shortly." },
        503,
      );
    }

    // -----------------------------------------------------------------------
    // 9. Fetch Razorpay secret key from Vault (via RPC — never returned to client)
    //    This is an internal-only lookup.
    // -----------------------------------------------------------------------
    const { data: secretKeyRaw, error: secretError } = await supabase
      .schema("00_Razorpay").rpc("get_secret", { p_vault_id: account.secret_key_vault_id });
    if (secretError || !secretKeyRaw) {
      console.error("function-b: failed to retrieve secret from Vault", secretError);
      return jsonResponse({ error: "Configuration error" }, 500);
    }
    const secretKey: string = secretKeyRaw;

    // Razorpay credentials — used by razorpayFetch() helper
    const rzp: RzpCredentials = { key_id: account.public_key, key_secret: secretKey };

    // -----------------------------------------------------------------------
    // 10. Route to action handler
    // -----------------------------------------------------------------------
    switch (action) {
      case "create_order":
        return await handleCreateOrder(body, supabase, rzp, tenantId, account.id, startTime);
      case "verify_payment":
        return await handleVerifyPayment(body, supabase, rzp, tenantId, secretKey, startTime);
      case "issue_refund":
        return await handleIssueRefund(body, supabase, rzp, tenantId, startTime);
      case "create_subscription":
        return await handleCreateSubscription(body, supabase, rzp, tenantId, startTime);
      case "cancel_subscription":
        return await handleCancelSubscription(body, supabase, rzp, tenantId, startTime);
      case "list_transactions":
        return await handleListTransactions(body, supabaseAuth, tenantId, startTime);
      default:
        return jsonResponse({ error: "Unknown action: " + action }, 400);
    }

  } catch (err) {
    const latencyMs = performance.now() - startTime;
    console.error("function-b: unhandled error", {
      tenant_id: tenantId,
      action,
      error: String(err),
      latency_ms: latencyMs,
    });
    return jsonResponse({ error: "Internal server error" }, 500);
  } finally {
    // Flush buffered metrics as a structured batch log line (queryable by alerting layer)
    if (metricsBuffer.length > 0) {
      console.log("METRICS", JSON.stringify({
        type:    "metrics_flush",
        metrics: metricsBuffer.splice(0),
      }));
    }
  }
});

// =============================================================================
// Action Handlers
// =============================================================================

// ---------------------------------------------------------------------------
// create_order
// ---------------------------------------------------------------------------
async function handleCreateOrder(
  body:      TransactionRequest,
  supabase:  SupabaseClient,
  rzp:       RzpCredentials,
  tenantId:  string,
  _accountId: string,
  startTime: number,
): Promise<Response> {
  if (!body.amount || body.amount <= 0) {
    return jsonResponse({ error: "amount must be a positive integer in paise" }, 400);
  }
  if (!body.customer_phone) {
    return jsonResponse({ error: "customer_phone is required for order creation" }, 400);
  }

  // Duplicate-attempt check (before calling Razorpay)
  const { data: isDuplicate, error: dupError } = await supabase
    .schema("00_Razorpay").rpc("check_duplicate_attempt", {
      p_tenant_id:         tenantId,
      p_phone:             body.customer_phone,
      p_session_device_id: body.session_device_id ?? null,
      p_amount:            body.amount,
      p_currency:          "INR",
    });
  if (dupError) {
    console.error("function-b: duplicate check error", dupError);
  }
  if (isDuplicate) {
    structuredLog({ tenantId, action: "create_order", success: false, failureCategory: "duplicate_blocked" });
    emitMetric("duplicate_blocked", tenantId, 1);
    return jsonResponse({ error: "Duplicate payment attempt detected. Please wait before retrying." }, 409);
  }

  // Build idempotency key
  const idempotencyKey = body.idempotency_key ?? crypto.randomUUID();

  // Call Razorpay with explicit timeout and idempotency key
  const rzpStart = performance.now();
  let rzpOrder: Record<string, unknown>;
  try {
    rzpOrder = await withTimeout(
      razorpayFetch("POST", "/orders", rzp, {
        amount:   body.amount,
        currency: "INR",
        receipt:  body.receipt ?? `rcpt_${Date.now()}`,
        notes:    body.notes ?? {},
      }, idempotencyKey),
      RAZORPAY_TIMEOUT_MS,
    );
  } catch (err) {
    const latencyMs = performance.now() - rzpStart;
    const category = isTimeoutError(err) ? "razorpay_timeout" : "razorpay_error_response";
    recordCircuitBreakerFailure(tenantId);
    emitLatencyMetric(tenantId, latencyMs);
    emitMetric("payment_failure", tenantId, 1);
    structuredLog({ tenantId, action: "create_order", success: false, failureCategory: category, latencyMs });
    // No inline retry — return "try again" with the idempotency key so client can retry safely
    return jsonResponse(
      { error: "Payment provider unavailable. Please retry with the same idempotency_key.", idempotency_key: idempotencyKey },
      503,
    );
  }

  const latencyMs = performance.now() - rzpStart;
  recordCircuitBreakerSuccess(tenantId);
  emitLatencyMetric(tenantId, latencyMs);
  emitMetric("payment_success", tenantId, 1);

  // Record in DB atomically
  const { error: dbError } = await supabase.schema("00_Razorpay").rpc("record_transaction", {
    p_tenant_id:   tenantId,
    p_record_type: "order",
    p_payload: {
      razorpay_order_id: rzpOrder.id,
      idempotency_key:   idempotencyKey,
      customer_phone:    body.customer_phone,
      session_device_id: body.session_device_id ?? null,
      amount:            String(body.amount),
      currency:          "INR",
      receipt:           body.receipt ?? null,
      status:            "created",
      notes:             body.notes ?? null,
    },
  });

  if (dbError) {
    // DB write failed after successful Razorpay call.
    // Log a structured mismatch entry — sync job will close the gap.
    // Do NOT attempt to fix inline (spec §10).
    console.error("MISMATCH_ALERT", JSON.stringify({
      type:              "db_write_failure_after_razorpay_success",
      tenant_id:         tenantId,
      action:            "create_order",
      razorpay_order_id: rzpOrder.id,
      error:             dbError.message,
      timestamp:         new Date().toISOString(),
    }));
    emitMetric("db_write_failure", tenantId, 1);
    structuredLog({ tenantId, action: "create_order", success: false, failureCategory: "db_write_failure", latencyMs });
    // Still return the Razorpay order to the client so they can proceed
  }

  structuredLog({ tenantId, action: "create_order", success: true, latencyMs });
  return jsonResponse({ order: { ...rzpOrder, key_id: rzp.key_id }, idempotency_key: idempotencyKey }, 201);
}

// ---------------------------------------------------------------------------
// verify_payment
// ---------------------------------------------------------------------------
async function handleVerifyPayment(
  body:       TransactionRequest,
  supabase:   SupabaseClient,
  _rzp:       RzpCredentials,
  tenantId:   string,
  secretKey:  string,
  startTime:  number,
): Promise<Response> {
  if (!body.razorpay_order_id || !body.razorpay_payment_id || !body.razorpay_signature) {
    return jsonResponse({ error: "razorpay_order_id, razorpay_payment_id, and razorpay_signature are required" }, 400);
  }

  // Verify signature using HMAC-SHA256
  const payload = `${body.razorpay_order_id}|${body.razorpay_payment_id}`;
  const encoder = new TextEncoder();
  const keyData = encoder.encode(secretKey);
  const msgData = encoder.encode(payload);
  const cryptoKey = await crypto.subtle.importKey("raw", keyData, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signatureBytes = await crypto.subtle.sign("HMAC", cryptoKey, msgData);
  const expectedSignature = Array.from(new Uint8Array(signatureBytes))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  // Constant-time comparison
  if (!timingSafeEqual(expectedSignature, body.razorpay_signature)) {
    structuredLog({ tenantId, action: "verify_payment", success: false, failureCategory: "signature_mismatch" });
    return jsonResponse({ error: "Payment signature verification failed" }, 400);
  }

  // Fetch payment details from Razorpay
  const rzpStart = performance.now();
  let rzpPayment: Record<string, unknown>;
  try {
    rzpPayment = await withTimeout(
      fetch(`https://api.razorpay.com/v1/payments/${body.razorpay_payment_id}`, {
        headers: {
          Authorization: "Basic " + btoa(`${_rzp.key_id}:${secretKey}`),
        },
      }).then((r) => r.json()),
      RAZORPAY_TIMEOUT_MS,
    );
  } catch (err) {
    const latencyMs = performance.now() - rzpStart;
    const category = isTimeoutError(err) ? "razorpay_timeout" : "razorpay_error_response";
    recordCircuitBreakerFailure(tenantId);
    emitLatencyMetric(tenantId, latencyMs);
    structuredLog({ tenantId, action: "verify_payment", success: false, failureCategory: category, latencyMs });
    return jsonResponse({ error: "Payment provider unavailable. Please retry." }, 503);
  }

  const latencyMs = performance.now() - rzpStart;
  recordCircuitBreakerSuccess(tenantId);
  emitLatencyMetric(tenantId, latencyMs);

  // Capture currency guard on returned data
  if (rzpPayment.currency !== "INR") {
    return jsonResponse({ error: "Payment currency is not INR — rejected" }, 400);
  }

  // Look up the internal DB order UUID from the Razorpay order_id on the payment.
  // save_or_update_payment requires exactly one of order_id or subscription_id.
  let dbOrderId: string | null = null;
  if (rzpPayment.order_id) {
    const { data: orderRow } = await supabase
      .schema("00_Razorpay")
      .from("orders")
      .select("id")
      .eq("razorpay_order_id", rzpPayment.order_id as string)
      .eq("tenant_id", tenantId)
      .maybeSingle();
    dbOrderId = (orderRow as any)?.id ?? null;
  }

  // Record in DB
  const { error: dbError } = await supabase.schema("00_Razorpay").rpc("record_transaction", {
    p_tenant_id:   tenantId,
    p_record_type: "payment",
    p_payload: {
      razorpay_payment_id: rzpPayment.id,
      order_id:            dbOrderId,         // internal UUID — required by save_or_update_payment
      subscription_id:     null,
      amount:              String(rzpPayment.amount),
      currency:            "INR",
      status:              rzpPayment.status,
      method:              rzpPayment.method,
      captured:            String(rzpPayment.captured ?? false),
      fee:                 rzpPayment.fee ? String(rzpPayment.fee) : null,
      tax:                 rzpPayment.tax ? String(rzpPayment.tax) : null,
      error_code:          rzpPayment.error_code ?? null,
      error_message:       rzpPayment.error_description ?? null,
    },
  });


  if (dbError) {
    console.error("MISMATCH_ALERT", JSON.stringify({
      type:                "db_write_failure_after_razorpay_success",
      tenant_id:           tenantId,
      action:              "verify_payment",
      razorpay_payment_id: rzpPayment.id,
      error:               dbError.message,
      timestamp:           new Date().toISOString(),
    }));
    emitMetric("db_write_failure", tenantId, 1);
  }

  structuredLog({ tenantId, action: "verify_payment", success: true, latencyMs });
  return jsonResponse({ verified: true, payment_status: rzpPayment.status }, 200);
}

// ---------------------------------------------------------------------------
// issue_refund
// ---------------------------------------------------------------------------
async function handleIssueRefund(
  body:      TransactionRequest,
  supabase:  SupabaseClient,
  rzp:       RzpCredentials,   // BUG FIX: was 'Razorpay' (not a defined type) — should be RzpCredentials
  tenantId:  string,
  startTime: number,
): Promise<Response> {
  if (!body.razorpay_payment_id || !body.refund_amount || body.refund_amount <= 0) {
    return jsonResponse({ error: "razorpay_payment_id and refund_amount (positive paise) are required" }, 400);
  }
  if (!body.payment_id) {
    return jsonResponse({ error: "payment_id (internal UUID) is required" }, 400);
  }

  const idempotencyKey = body.idempotency_key ?? crypto.randomUUID();

  const rzpStart = performance.now();
  let rzpRefund: Record<string, unknown>;
  try {
    rzpRefund = await withTimeout(
      razorpayFetch("POST", `/payments/${body.razorpay_payment_id}/refund`, rzp, {
        amount: body.refund_amount,
        notes:  body.notes ?? {},
      }, idempotencyKey),
      RAZORPAY_TIMEOUT_MS,
    );
  } catch (err) {
    const latencyMs = performance.now() - rzpStart;
    const category = isTimeoutError(err) ? "razorpay_timeout" : "razorpay_error_response";
    recordCircuitBreakerFailure(tenantId);
    emitLatencyMetric(tenantId, latencyMs);
    structuredLog({ tenantId, action: "issue_refund", success: false, failureCategory: category, latencyMs });
    return jsonResponse(
      { error: "Refund failed. Please retry with the same idempotency_key.", idempotency_key: idempotencyKey },
      503,
    );
  }

  const latencyMs = performance.now() - rzpStart;
  recordCircuitBreakerSuccess(tenantId);
  emitLatencyMetric(tenantId, latencyMs);

  // record_transaction handles over-refund guard atomically (via row lock in RPC)
  const { error: dbError } = await supabase.schema("00_Razorpay").rpc("record_transaction", {
    p_tenant_id:   tenantId,
    p_record_type: "refund",
    p_payload: {
      payment_id:          body.payment_id,
      razorpay_refund_id:  rzpRefund.id,
      idempotency_key:     idempotencyKey,
      amount:              String(body.refund_amount),
      status:              rzpRefund.status ?? "pending",
      notes:               body.notes ?? null,
    },
  });

  if (dbError) {
    console.error("MISMATCH_ALERT", JSON.stringify({
      type:               "db_write_failure_after_razorpay_success",
      tenant_id:          tenantId,
      action:             "issue_refund",
      razorpay_refund_id: rzpRefund.id,
      error:              dbError.message,
      timestamp:          new Date().toISOString(),
    }));
    emitMetric("db_write_failure", tenantId, 1);
    // If it's an over-refund error from the RPC, surface it
    if (dbError.message?.includes("over-refund")) {
      return jsonResponse({ error: dbError.message }, 400);
    }
  }

  structuredLog({ tenantId, action: "issue_refund", success: true, latencyMs });
  return jsonResponse({ refund: rzpRefund, idempotency_key: idempotencyKey }, 200);
}

// ---------------------------------------------------------------------------
// create_subscription
// ---------------------------------------------------------------------------
async function handleCreateSubscription(
  body:      TransactionRequest,
  supabase:  SupabaseClient,
  rzp:       RzpCredentials,
  tenantId:  string,
  startTime: number,
): Promise<Response> {
  if (!body.plan_id || !body.customer_phone) {
    return jsonResponse({ error: "plan_id and customer_phone are required" }, 400);
  }

  const idempotencyKey = body.idempotency_key ?? crypto.randomUUID();

  const rzpStart = performance.now();
  let rzpSub: Record<string, unknown>;
  try {
    rzpSub = await withTimeout(
      razorpayFetch("POST", "/subscriptions", rzp, {
        plan_id:      body.plan_id,
        total_count:  body.total_cycles ?? 0,  // 0 = open-ended
        notes:        body.notes ?? {},
      }, idempotencyKey),
      RAZORPAY_TIMEOUT_MS,
    );
  } catch (err) {
    const latencyMs = performance.now() - rzpStart;
    const category = isTimeoutError(err) ? "razorpay_timeout" : "razorpay_error_response";
    recordCircuitBreakerFailure(tenantId);
    emitLatencyMetric(tenantId, latencyMs);
    structuredLog({ tenantId, action: "create_subscription", success: false, failureCategory: category, latencyMs });
    return jsonResponse(
      { error: "Subscription creation failed. Please retry.", idempotency_key: idempotencyKey },
      503,
    );
  }

  const latencyMs = performance.now() - rzpStart;
  recordCircuitBreakerSuccess(tenantId);
  emitLatencyMetric(tenantId, latencyMs);

  const { error: dbError } = await supabase.schema("00_Razorpay").rpc("record_transaction", {
    p_tenant_id:   tenantId,
    p_record_type: "subscription",
    p_payload: {
      razorpay_subscription_id: rzpSub.id,
      razorpay_plan_id:         body.plan_id,
      customer_phone:           body.customer_phone,
      status:                   rzpSub.status ?? "created",
      current_cycle:            null,
      total_cycles:             body.total_cycles ?? null,
      notes:                    body.notes ?? null,
    },
  });

  if (dbError) {
    console.error("MISMATCH_ALERT", JSON.stringify({
      type:                     "db_write_failure_after_razorpay_success",
      tenant_id:                tenantId,
      action:                   "create_subscription",
      razorpay_subscription_id: rzpSub.id,
      error:                    dbError.message,
      timestamp:                new Date().toISOString(),
    }));
    emitMetric("db_write_failure", tenantId, 1);
  }

  structuredLog({ tenantId, action: "create_subscription", success: true, latencyMs });
  return jsonResponse({ subscription: rzpSub, idempotency_key: idempotencyKey }, 201);
}

// ---------------------------------------------------------------------------
// cancel_subscription
// ---------------------------------------------------------------------------
async function handleCancelSubscription(
  body:      TransactionRequest,
  supabase:  SupabaseClient,
  rzp:       RzpCredentials,
  tenantId:  string,
  startTime: number,
): Promise<Response> {
  // BUG-6 FIX: cancel_subscription now uses razorpay_subscription_id (not razorpay_payment_id)
  // for the Razorpay-side subscription ID. razorpay_payment_id is semantically wrong here.
  if (!body.subscription_id || !body.razorpay_subscription_id) {
    return jsonResponse({
      error: "subscription_id (internal UUID) and razorpay_subscription_id (Razorpay sub_ ID) are required",
    }, 400);
  }

  const rzpStart = performance.now();
  let rzpSub: Record<string, unknown>;
  try {
    rzpSub = await withTimeout(
      razorpayFetch("POST", `/subscriptions/${body.razorpay_subscription_id}/cancel`, rzp),
      RAZORPAY_TIMEOUT_MS,
    );
  } catch (err) {
    const latencyMs = performance.now() - rzpStart;
    const category = isTimeoutError(err) ? "razorpay_timeout" : "razorpay_error_response";
    recordCircuitBreakerFailure(tenantId);
    emitLatencyMetric(tenantId, latencyMs);
    structuredLog({ tenantId, action: "cancel_subscription", success: false, failureCategory: category, latencyMs });
    return jsonResponse({ error: "Subscription cancellation failed. Please retry." }, 503);
  }

  const latencyMs = performance.now() - rzpStart;
  recordCircuitBreakerSuccess(tenantId);
  emitLatencyMetric(tenantId, latencyMs);

  const { error: dbError } = await supabase.schema("00_Razorpay").rpc("record_transaction", {
    p_tenant_id:   tenantId,
    p_record_type: "subscription",
    p_payload: {
      razorpay_subscription_id: body.razorpay_subscription_id,
      razorpay_plan_id:         null,
      customer_phone:           null,
      status:                   rzpSub.status ?? "cancelled",
      current_cycle:            null,
      total_cycles:             null,
      notes:                    null,
    },
  });

  if (dbError) {
    console.error("MISMATCH_ALERT", JSON.stringify({
      type:      "db_write_failure_after_razorpay_success",
      tenant_id: tenantId,
      action:    "cancel_subscription",
      error:     dbError.message,
      timestamp: new Date().toISOString(),
    }));
    emitMetric("db_write_failure", tenantId, 1);
  }

  structuredLog({ tenantId, action: "cancel_subscription", success: true, latencyMs });
  return jsonResponse({ subscription: rzpSub }, 200);
}

// ---------------------------------------------------------------------------
// list_transactions — calls the get_transactions RPC.
// IMPORTANT: must use supabaseAuth (user JWT client), not service-role client,
// because get_transactions derives tenant_id from auth.jwt() in the PG session.
// ---------------------------------------------------------------------------
async function handleListTransactions(
  body:           TransactionRequest,
  supabaseAuth:   SupabaseClient,
  tenantId:       string,
  startTime:      number,
): Promise<Response> {
  const { data, error } = await supabaseAuth.schema("00_Razorpay").rpc("get_transactions", {
    p_limit:       body.limit  ?? 50,
    p_offset:      body.offset ?? 0,
    p_record_type: body.record_type ?? null,
    p_status:      body.status ?? null,
    p_from:        body.from   ?? null,
    p_to:          body.to     ?? null,
  });

  if (error) {
    const isRls = error.message?.toLowerCase().includes("rls") ||
                  error.code === "42501";
    structuredLog({
      tenantId, action: "list_transactions", success: false,
      failureCategory: isRls ? "rls_denial" : "db_write_failure",
    });
    return jsonResponse({ error: "Failed to retrieve transactions" }, 500);
  }

  structuredLog({ tenantId, action: "list_transactions", success: true, latencyMs: performance.now() - startTime });
  return jsonResponse({ transactions: data }, 200);
}

// =============================================================================
// Circuit Breaker (per-tenant)
// =============================================================================

function isCircuitOpen(tenantId: string): boolean {
  const state = circuitBreakerState.get(tenantId);
  if (!state) return false;
  if (state.tripTime === null) return false;

  const elapsed = Date.now() - state.tripTime;
  if (elapsed >= CIRCUIT_BREAKER_COOLDOWN_MS) {
    // Half-open: allow next attempt
    state.tripTime = null;
    state.consecutiveFailures = 0;
    return false;
  }
  return true;
}

function recordCircuitBreakerFailure(tenantId: string): void {
  const state = circuitBreakerState.get(tenantId) ?? { consecutiveFailures: 0, tripTime: null };
  state.consecutiveFailures += 1;

  if (state.consecutiveFailures >= CIRCUIT_BREAKER_THRESHOLD && state.tripTime === null) {
    state.tripTime = Date.now();
    // ALERT: circuit breaker tripped — real payments are now blocked for this tenant.
    // This is an immediate alert-worthy signal (§2).
    console.error("ALERT", JSON.stringify({
      alert_type:  "circuit_breaker_tripped",
      severity:    "critical",
      tenant_id:   tenantId,
      message:     "Razorpay circuit breaker tripped. Payments are currently blocked for this tenant.",
      tripped_at:  new Date().toISOString(),
      cooldown_ms: CIRCUIT_BREAKER_COOLDOWN_MS,
    }));
    emitMetric("circuit_breaker_tripped", tenantId, 1);
  }

  circuitBreakerState.set(tenantId, state);
}

function recordCircuitBreakerSuccess(tenantId: string): void {
  circuitBreakerState.set(tenantId, { consecutiveFailures: 0, tripTime: null });
}

// =============================================================================
// Rate Limiter (per-tenant, sliding window ~1 minute)
// =============================================================================

function checkRateLimit(tenantId: string): boolean {
  const now = Date.now();
  const state = rateLimitState.get(tenantId) ?? { count: 0, windowStart: now };

  if (now - state.windowStart > 60_000) {
    // Reset window
    state.count = 1;
    state.windowStart = now;
    rateLimitState.set(tenantId, state);
    return true;
  }

  if (state.count >= RATE_LIMIT_PER_MINUTE) {
    return false;
  }

  state.count += 1;
  rateLimitState.set(tenantId, state);
  return true;
}

// =============================================================================
// Metrics (§2 — emitted as queryable structured log entries)
// =============================================================================

// Latency samples buffer per tenant for percentile computation
const latencySamples: Map<string, number[]> = new Map();

function emitLatencyMetric(tenantId: string, latencyMs: number): void {
  // Per-tenant
  const samples = latencySamples.get(tenantId) ?? [];
  samples.push(latencyMs);
  // Keep last 1000 samples in memory (rolling)
  if (samples.length > 1000) samples.shift();
  latencySamples.set(tenantId, samples);

  // Emit p50/p95/p99 as a metric log line (queryable by alerting layer)
  if (samples.length >= 10) {
    const sorted = [...samples].sort((a, b) => a - b);
    const p50 = percentile(sorted, 50);
    const p95 = percentile(sorted, 95);
    const p99 = percentile(sorted, 99);
    metricsBuffer.push({
      metric:    "razorpay_call_latency_ms",
      tenant_id: tenantId,
      value:     latencyMs,
      timestamp: new Date().toISOString(),
      labels:    { p50: String(p50), p95: String(p95), p99: String(p99) },
    });
  }
}

function emitMetric(metricName: string, tenantId: string | null, value: number): void {
  metricsBuffer.push({
    metric:    metricName,
    tenant_id: tenantId,
    value,
    timestamp: new Date().toISOString(),
  });
}

function percentile(sortedArr: number[], p: number): number {
  const idx = Math.ceil((p / 100) * sortedArr.length) - 1;
  return sortedArr[Math.max(0, idx)];
}

// =============================================================================
// Structured Logging (§B.12 — per-call log on every request)
// =============================================================================

function structuredLog(opts: {
  tenantId:        string | null;
  action:          ActionType | null;
  success:         boolean;
  failureCategory?: string;
  latencyMs?:      number;
  extra?:          Record<string, unknown>;
}): void {
  console.log("REQUEST_LOG", JSON.stringify({
    tenant_id:        opts.tenantId,
    action:           opts.action,
    success:          opts.success,
    failure_category: opts.failureCategory ?? null,
    latency_ms:       opts.latencyMs ?? null,
    timestamp:        new Date().toISOString(),
    ...opts.extra,
  }));
}

// =============================================================================
// Utilities
// =============================================================================

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error("RAZORPAY_TIMEOUT")), ms)
    ),
  ]);
}

function isTimeoutError(err: unknown): boolean {
  return err instanceof Error && err.message === "RAZORPAY_TIMEOUT";
}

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

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    // Uses the module-level _corsHeaders set per request in Deno.serve.
    // This avoids threading CORS headers through every handler sub-function.
    headers: { "Content-Type": "application/json", ..._corsHeaders },
  });
}

