// TypeScript enabled — @ts-nocheck removed (NEW-4 fix).
// Supabase query response is cast via 'tenants as TenantWithAccount[]' (line ~174)
// which is necessary because the .select() with nested .eq() loses the exact inferred type.
// =============================================================================
// sync-transaction-history.ts
// Razorpay Plugin — Transaction History Sync Edge Function
// Runtime: Deno TypeScript (Supabase Edge Functions convention)
// Convention used: flat .ts files (not index.ts-per-folder), as spec permits.
// =============================================================================
// This function is a scheduled/triggered job that syncs Razorpay transaction
// records into the local DB for each tenant.
//
// KEY USED: SERVICE-ROLE key — required because:
//   1. No user session is active during a scheduled job.
//   2. We need to read all tenants and write to protected tables.
//   This is invoked via Supabase's pg_cron / external scheduler, not by a user.
//
// IMPORTANT: The cursor is only advanced AFTER a full batch succeeds (inside
// the sync_transaction_history RPC). Any mid-batch failure keeps the cursor
// where it was, so the next run re-fetches and retries.
// =============================================================================

import { createClient, SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------
const RAZORPAY_TIMEOUT_MS          = 10_000;
const SYNC_PAGE_SIZE               = 100;
const MAX_CONSECUTIVE_FAIL_ALERT   = 2;   // alert after this many consecutive failures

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
// Types
// ---------------------------------------------------------------------------
interface TenantWithAccount {
  id:                    string;
  last_sync:             string | null;
  consecutive_sync_failures: number;
  accounts: Array<{
    public_key:          string;
    secret_key_vault_id: string;
    mode:                string;
    status:              string;
  }>;
}

interface RazorpayPayment {
  id:          string;
  order_id?:   string;
  subscription_id?: string;
  amount:      number;
  currency:    string;
  status:      string;
  method?:     string;
  captured:    boolean;
  fee?:        number;
  tax?:        number;
  error_code?: string;
  error_description?: string;
  created_at:  number;  // unix timestamp
}

interface RazorpayOrder {
  id:       string;
  amount:   number;
  currency: string;
  status:   string;
  receipt?: string;
  notes?:   Record<string, string>;
  created_at: number;
}

// ---------------------------------------------------------------------------
// Main Handler
// ---------------------------------------------------------------------------
Deno.serve(async (req: Request): Promise<Response> => {
  const supabaseUrl        = Deno.env.get("SUPABASE_URL")!;
  // SERVICE-ROLE key — required for scheduled job with no user session.
  const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

  if (!supabaseUrl || !supabaseServiceKey) {
    console.error("sync-transaction-history: missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
    return jsonResponse({ error: "Server configuration error" }, 500);
  }

  // -------------------------------------------------------------------------
  // BUG-4 FIX: Bearer token authentication for the sync endpoint.
  // This endpoint uses SERVICE_ROLE_KEY and can trigger syncs for all tenants.
  // Without auth, any caller who knows the URL can abuse it.
  //
  // Required env var: SYNC_JOB_SECRET (generate with: openssl rand -hex 32)
  // Set it in Supabase Edge Function secrets AND in your scheduler's
  // Authorization header: "Bearer <SYNC_JOB_SECRET>"
  // -------------------------------------------------------------------------
  const syncJobSecret = Deno.env.get("SYNC_JOB_SECRET");
  if (!syncJobSecret) {
    console.error("sync-transaction-history: SYNC_JOB_SECRET is not set — refusing all requests");
    return jsonResponse({ error: "Server configuration error" }, 500);
  }

  const authHeader = req.headers.get("Authorization") ?? "";
  const providedToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";

  // Constant-time comparison to prevent timing-based token leakage.
  const encoder = new TextEncoder();
  const expected = encoder.encode(syncJobSecret);
  const provided = encoder.encode(providedToken.padEnd(syncJobSecret.length, "\0").slice(0, syncJobSecret.length));
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected[i] ^ provided[i];
  const tokenValid = diff === 0 && providedToken.length === syncJobSecret.length;

  if (!tokenValid) {
    console.warn("sync-transaction-history: unauthorized request — invalid or missing Bearer token");
    return jsonResponse({ error: "Unauthorized" }, 401);
  }

  const supabase = createClient(supabaseUrl, supabaseServiceKey, {
    auth: { persistSession: false },
  });

  // Parse optional tenant filter from body (if invoked per-tenant)
  let targetTenantId: string | null = null;
  if (req.method === "POST") {
    try {
      const body = await req.json() as Record<string, unknown>;
      targetTenantId = (body?.tenant_id as string) ?? null;
    } catch {
      // No body or invalid JSON — sync all tenants
    }
  }

  // ---------------------------------------------------------------------------
  // Fetch tenants to sync (all active, or just the target)
  // ---------------------------------------------------------------------------
  // We read directly from supabase (service role bypasses RLS)
  const tenantsQuery = supabase
    .schema("00_Razorpay")
    .from("tenants")
    .select(`
      id,
      last_sync,
      consecutive_sync_failures,
      accounts(public_key, secret_key_vault_id, mode, status)
    `)
    .eq("accounts.status", "active");

  if (targetTenantId) {
    tenantsQuery.eq("id", targetTenantId);
  }

  const { data: tenants, error: tenantsError } = await tenantsQuery;

  if (tenantsError || !tenants) {
    console.error("sync-transaction-history: failed to fetch tenants", tenantsError);
    return jsonResponse({ error: "Failed to fetch tenants" }, 500);
  }

  // ---------------------------------------------------------------------------
  // Process each tenant
  // ---------------------------------------------------------------------------
  const results: Record<string, unknown>[] = [];

  for (const tenant of tenants as TenantWithAccount[]) {
    const result = await syncTenant(supabase, tenant);
    results.push(result);
  }

  flushMetrics();
  return jsonResponse({ results }, 200);
});

// =============================================================================
// Per-Tenant Sync
// =============================================================================

async function syncTenant(
  supabase: SupabaseClient,
  tenant:   TenantWithAccount,
): Promise<Record<string, unknown>> {
  const tenantId = tenant.id;
  const account  = tenant.accounts?.[0];

  if (!account) {
    console.warn("sync-transaction-history: tenant has no active account", { tenant_id: tenantId });
    return { tenant_id: tenantId, skipped: true, reason: "no active account" };
  }

  // Fetch the Razorpay secret key from Vault
  let secretKey: string;
  try {
    const { data, error } = await supabase
      .schema("00_Razorpay").rpc("get_secret", { p_vault_id: account.secret_key_vault_id });
    if (error || !data) throw new Error(error?.message ?? "empty secret");
    secretKey = data as string;
  } catch (err) {
    console.error("sync-transaction-history: failed to get secret for tenant", {
      tenant_id: tenantId,
      error: String(err),
    });
    await recordSyncFailure(supabase, tenantId, tenant.consecutive_sync_failures);
    return { tenant_id: tenantId, error: "vault_error" };
  }

  // Determine sync window
  const fromTimestamp = tenant.last_sync
    ? Math.floor(new Date(tenant.last_sync).getTime() / 1000)
    : 0;

  const toTimestamp = Math.floor(Date.now() / 1000);

  // ---------------------------------------------------------------------------
  // Fetch payments from Razorpay
  // ---------------------------------------------------------------------------
  let allRecords: Record<string, unknown>[] = [];
  let syncMismatches = 0;

  try {
    // Fetch one-time payments
    const payments = await fetchRazorpayPayments(
      account.public_key, secretKey, fromTimestamp, toTimestamp
    );

    // Fetch subscription charges (via subscription payment events)
    const subscriptionPayments = await fetchRazorpaySubscriptionPayments(
      account.public_key, secretKey, fromTimestamp, toTimestamp
    );

    // Map payments to record format
    for (const payment of payments) {
      // Currency guard: skip non-INR records
      if (payment.currency !== "INR") {
        console.warn("sync-transaction-history: skipping non-INR payment", {
          tenant_id: tenantId, payment_id: payment.id, currency: payment.currency
        });
        syncMismatches++;
        continue;
      }
      allRecords.push({
        record_type:         "payment",
        razorpay_payment_id: payment.id,
        order_id:            null,  // Will be resolved via razorpay_order_id lookup
        subscription_id:     payment.subscription_id ? `rzp:${payment.subscription_id}` : null,
        amount:              String(payment.amount),
        currency:            "INR",
        status:              payment.status,
        method:              payment.method ?? null,
        captured:            String(payment.captured),
        fee:                 payment.fee ? String(payment.fee) : null,
        tax:                 payment.tax ? String(payment.tax) : null,
        error_code:          payment.error_code ?? null,
        error_message:       payment.error_description ?? null,
      });
    }

    // Map subscription payments
    for (const sp of subscriptionPayments) {
      if (sp.currency !== "INR") continue;
      allRecords.push({
        record_type:         "payment",
        razorpay_payment_id: sp.id,
        order_id:            null,
        subscription_id:     sp.subscription_id ? `rzp:${sp.subscription_id}` : null,
        amount:              String(sp.amount),
        currency:            "INR",
        status:              sp.status,
        method:              sp.method ?? null,
        captured:            String(sp.captured),
        fee:                 sp.fee ? String(sp.fee) : null,
        tax:                 sp.tax ? String(sp.tax) : null,
        error_code:          sp.error_code ?? null,
        error_message:       sp.error_description ?? null,
      });
    }

  } catch (err) {
    console.error("sync-transaction-history: Razorpay fetch failed", {
      tenant_id: tenantId,
      error:     String(err),
    });
    await recordSyncFailure(supabase, tenantId, tenant.consecutive_sync_failures);
    emitMetric("sync_fetch_failure", tenantId, 1);
    return { tenant_id: tenantId, error: "razorpay_fetch_failed" };
  }

  // ---------------------------------------------------------------------------
  // Call sync_transaction_history RPC with fetched records
  // Cursor is only advanced inside the RPC after the full batch succeeds.
  // ---------------------------------------------------------------------------
  const newCursor = new Date(toTimestamp * 1000).toISOString();

  const { data: syncResult, error: syncError } = await supabase
    .schema("00_Razorpay").rpc("sync_transaction_history", {
      p_tenant_id:          tenantId,
      p_razorpay_records:   allRecords,
      p_new_cursor:         newCursor,
    });

  if (syncError) {
    console.error("sync-transaction-history: RPC sync failed", {
      tenant_id: tenantId,
      error:     syncError.message,
    });
    await recordSyncFailure(supabase, tenantId, tenant.consecutive_sync_failures);
    emitMetric("sync_rpc_failure", tenantId, 1);
    return { tenant_id: tenantId, error: "sync_rpc_failed", details: syncError.message };
  }

  const result = syncResult as {
    written:    number;
    skipped:    number;
    old_cursor: string;
    new_cursor: string;
  };

  // Track sync mismatches as a metric (§2)
  const totalMismatches = (result.skipped ?? 0) + syncMismatches;
  if (totalMismatches > 0) {
    emitMetric("sync_mismatch_count", tenantId, totalMismatches);
    console.warn("sync-transaction-history: sync mismatches detected", {
      tenant_id:  tenantId,
      mismatches: totalMismatches,
      skipped:    result.skipped,
    });
  }

  // Reset consecutive failure counter on success
  await supabase
    .schema("00_Razorpay")
    .from("tenants")
    .update({ consecutive_sync_failures: 0 })
    .eq("id", tenantId);

  emitMetric("sync_success", tenantId, 1);
  emitMetric("sync_records_written", tenantId, result.written ?? 0);

  console.log("sync-transaction-history: sync complete", {
    tenant_id:  tenantId,
    written:    result.written,
    skipped:    result.skipped,
    old_cursor: result.old_cursor,
    new_cursor: result.new_cursor,
  });

  return {
    tenant_id:  tenantId,
    written:    result.written,
    skipped:    result.skipped,
    old_cursor: result.old_cursor,
    new_cursor: result.new_cursor,
  };
}

// =============================================================================
// Consecutive Failure Tracking & Alerting (§2)
// =============================================================================

async function recordSyncFailure(
  supabase:            SupabaseClient,
  tenantId:            string,
  currentFailureCount: number,
): Promise<void> {
  const newCount = currentFailureCount + 1;

  await supabase
    .schema("00_Razorpay")
    .from("tenants")
    .update({ consecutive_sync_failures: newCount })
    .eq("id", tenantId);

  emitMetric("sync_consecutive_failures", tenantId, newCount);

  // ALERT: if the job has failed for more than MAX_CONSECUTIVE_FAIL_ALERT
  // consecutive scheduled runs, emit an alert-worthy signal (§2).
  if (newCount > MAX_CONSECUTIVE_FAIL_ALERT) {
    console.error("ALERT", JSON.stringify({
      alert_type:              "sync_job_consecutive_failure",
      severity:                "high",
      tenant_id:               tenantId,
      consecutive_failures:    newCount,
      message:                 `Sync job has failed ${newCount} consecutive times for tenant ${tenantId}. Local data may be out of sync with Razorpay.`,
      threshold:               MAX_CONSECUTIVE_FAIL_ALERT,
      timestamp:               new Date().toISOString(),
    }));
  }
}

// =============================================================================
// Razorpay API Fetchers
// =============================================================================

async function fetchRazorpayPayments(
  publicKey:     string,
  secretKey:     string,
  fromTimestamp: number,
  toTimestamp:   number,
): Promise<RazorpayPayment[]> {
  const allPayments: RazorpayPayment[] = [];
  let skip = 0;

  while (true) {
    const url = new URL("https://api.razorpay.com/v1/payments");
    url.searchParams.set("from",  String(fromTimestamp));
    url.searchParams.set("to",    String(toTimestamp));
    url.searchParams.set("count", String(SYNC_PAGE_SIZE));
    url.searchParams.set("skip",  String(skip));

    const response = await withTimeout(
      fetch(url.toString(), {
        headers: {
          Authorization: "Basic " + btoa(`${publicKey}:${secretKey}`),
          "Content-Type": "application/json",
        },
      }),
      RAZORPAY_TIMEOUT_MS,
    );

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`Razorpay API error ${response.status}: ${body}`);
    }

    const data = await response.json() as {
      entity:  string;
      count:   number;
      items:   RazorpayPayment[];
    };

    allPayments.push(...(data.items ?? []));

    if ((data.items?.length ?? 0) < SYNC_PAGE_SIZE) {
      break; // Last page
    }
    skip += SYNC_PAGE_SIZE;
  }

  return allPayments;
}

async function fetchRazorpaySubscriptionPayments(
  publicKey:     string,
  secretKey:     string,
  fromTimestamp: number,
  toTimestamp:   number,
): Promise<RazorpayPayment[]> {
  // Fetch subscription charges via the payments endpoint with method=emandate
  // (or other subscription-triggered payment methods)
  // Razorpay doesn't have a distinct endpoint for subscription payments;
  // they appear in the payments list with a subscription_id field.
  // We filter here for payments that have a subscription_id set.
  const allPayments = await fetchRazorpayPayments(
    publicKey, secretKey, fromTimestamp, toTimestamp
  );
  return allPayments.filter((p) => !!p.subscription_id);
}

// =============================================================================
// Utilities
// =============================================================================

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error(`Timeout after ${ms}ms`)), ms)
    ),
  ]);
}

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

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
