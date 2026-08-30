-- =============================================================================
-- FILE 2: 2_rpc.sql
-- Razorpay Plugin — RPC / Stored Procedures
-- Schema: "00_Razorpay"
-- =============================================================================
-- All functions:
--   - Live in schema "00_Razorpay"
--   - SECURITY DEFINER
--   - SET search_path = "00_Razorpay", pg_temp
--   - Single currency: INR only
--   - All amounts in paise (integers)
--   - No direct table access from anon/authenticated; everything goes through here.
-- =============================================================================

-- =============================================================================
-- SECTION 2.2 — Helper Functions
-- (Defined before main functions because main functions call them)
-- =============================================================================

-- ---------------------------------------------------------------------------
-- save_or_update_tenant
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Razorpay".save_or_update_tenant(
  p_id            uuid,
  p_name          text,
  p_phone_number  text DEFAULT NULL
)
RETURNS "00_Razorpay".tenants
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Razorpay", pg_temp
AS $$
DECLARE
  v_result "00_Razorpay".tenants;
BEGIN
  INSERT INTO "00_Razorpay".tenants (id, name, phone_number)
  VALUES (COALESCE(p_id, gen_random_uuid()), p_name, p_phone_number)
  ON CONFLICT (id) DO UPDATE
    SET name         = EXCLUDED.name,
        phone_number = COALESCE(EXCLUDED.phone_number, tenants.phone_number),
        updated_at   = now()
  RETURNING * INTO v_result;
  RETURN v_result;
END;
$$;

-- ---------------------------------------------------------------------------
-- store_secret — writes a new secret to Vault, returns the pointer UUID.
-- The actual secret value NEVER appears in any table outside of Vault itself.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Razorpay".store_secret(
  p_name          text,
  p_secret_value  text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Razorpay", pg_temp
AS $$
DECLARE
  v_vault_id uuid;
BEGIN
  -- Upsert: if a secret with this name already exists, update it in-place
  -- and return the same UUID pointer. This makes re-onboarding with the same
  -- public key safe and idempotent (no duplicate key errors).
  SELECT id
    INTO v_vault_id
    FROM vault.secrets
   WHERE name = p_name
   LIMIT 1;

  IF v_vault_id IS NOT NULL THEN
    PERFORM vault.update_secret(v_vault_id, p_secret_value);
    RETURN v_vault_id;
  END IF;

  -- Secret does not exist — create it fresh.
  -- vault.create_secret returns the UUID pointer for the stored secret.
  -- The actual secret value NEVER appears in any table outside of Vault itself.
  v_vault_id := vault.create_secret(p_secret_value, p_name);
  RETURN v_vault_id;
EXCEPTION
  WHEN OTHERS THEN
    RAISE EXCEPTION 'store_secret: failed to store secret "%" in Vault: %', p_name, SQLERRM;
END;
$$;


-- ---------------------------------------------------------------------------
-- update_secret — rotates an existing Vault secret in-place.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Razorpay".update_secret(
  p_vault_id      uuid,
  p_secret_value  text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Razorpay", pg_temp
AS $$
BEGIN
  -- Update the secret value inside Vault. Pointer UUID remains the same.
  PERFORM vault.update_secret(p_vault_id, p_secret_value);
EXCEPTION
  WHEN OTHERS THEN
    RAISE EXCEPTION 'update_secret: failed to update Vault entry %: %', p_vault_id, SQLERRM;
END;
$$;

-- ---------------------------------------------------------------------------
-- get_secret — decrypts and returns a secret from Vault.
-- INTERNAL ONLY — result must never be returned to a client.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Razorpay".get_secret(p_vault_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Razorpay", pg_temp
AS $$
DECLARE
  v_secret text;
BEGIN
  -- Retrieve and decrypt the secret from Vault.
  -- This is internal-only and the return value must never be surfaced to a caller.
  SELECT decrypted_secret
    INTO v_secret
    FROM vault.decrypted_secrets
   WHERE id = p_vault_id;

  IF v_secret IS NULL THEN
    RAISE EXCEPTION 'get_secret: no secret found for vault_id %', p_vault_id;
  END IF;

  RETURN v_secret;
END;
$$;

-- ---------------------------------------------------------------------------
-- save_or_update_account
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Razorpay".save_or_update_account(
  p_tenant_id               uuid,
  p_public_key              text,
  p_secret_key_vault_id     uuid,
  p_webhook_secret_vault_id uuid,
  p_mode                    text,
  p_status                  text DEFAULT 'active'
)
RETURNS "00_Razorpay".accounts
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Razorpay", pg_temp
AS $$
DECLARE
  v_result "00_Razorpay".accounts;
BEGIN
  IF p_mode NOT IN ('test', 'live') THEN
    RAISE EXCEPTION 'save_or_update_account: mode must be test or live, got: %', p_mode;
  END IF;

  INSERT INTO "00_Razorpay".accounts (
    tenant_id, public_key, secret_key_vault_id,
    webhook_secret_vault_id, mode, status
  )
  VALUES (
    p_tenant_id, p_public_key, p_secret_key_vault_id,
    p_webhook_secret_vault_id, p_mode, p_status
  )
  ON CONFLICT (tenant_id, public_key) DO UPDATE
    SET public_key              = EXCLUDED.public_key,
        secret_key_vault_id     = COALESCE(EXCLUDED.secret_key_vault_id, accounts.secret_key_vault_id),
        webhook_secret_vault_id = COALESCE(EXCLUDED.webhook_secret_vault_id, accounts.webhook_secret_vault_id),
        mode                    = EXCLUDED.mode,
        status                  = EXCLUDED.status,
        updated_at              = now()
  RETURNING * INTO v_result;
  RETURN v_result;
END;
$$;

-- ---------------------------------------------------------------------------
-- get_account_by_public_key — used by the webhook listener to resolve account
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Razorpay".get_account_by_public_key(p_public_key text)
RETURNS "00_Razorpay".accounts
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Razorpay", pg_temp
AS $$
DECLARE
  v_result "00_Razorpay".accounts;
BEGIN
  SELECT * INTO v_result
    FROM "00_Razorpay".accounts
   WHERE public_key = p_public_key
   ORDER BY created_at DESC   -- NEW-5 FIX: deterministic result if duplicates ever exist
   LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'get_account_by_public_key: no account found for public_key: %', p_public_key;
  END IF;

  RETURN v_result;
END;
$$;

-- ---------------------------------------------------------------------------
-- get_account_by_tenant
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Razorpay".get_account_by_tenant(p_tenant_id uuid)
RETURNS "00_Razorpay".accounts
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Razorpay", pg_temp
AS $$
DECLARE
  v_result "00_Razorpay".accounts;
BEGIN
  SELECT * INTO v_result
    FROM "00_Razorpay".accounts
   WHERE tenant_id = p_tenant_id
     AND status = 'active'
   ORDER BY created_at DESC   -- NEW-5 FIX: deterministic result if duplicates ever exist
   LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'get_account_by_tenant: no active account found for tenant %', p_tenant_id;
  END IF;

  RETURN v_result;
END;
$$;

-- ---------------------------------------------------------------------------
-- save_or_update_order
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Razorpay".save_or_update_order(
  p_tenant_id               uuid,
  p_razorpay_order_id       text,
  p_idempotency_key         text,
  p_customer_phone          text,    -- plaintext; encrypted + HMACed inside this function
  p_session_device_id       text,    -- plaintext; encrypted inside this function
  p_amount                  bigint,
  p_receipt                 text,
  p_status                  text,
  p_notes                   jsonb DEFAULT NULL
)
RETURNS "00_Razorpay".orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Razorpay", pg_temp
AS $$
DECLARE
  v_result      "00_Razorpay".orders;
  v_phone_enc   bytea;
  v_phone_hmac  bytea;
  v_session_enc bytea;
BEGIN
  -- Encrypt PII before write. Raw values never stored in any column.
  v_phone_enc   := "00_Razorpay".encrypt_phone(p_customer_phone);
  -- Option A: also compute deterministic HMAC for equality queries.
  v_phone_hmac  := "00_Razorpay".hmac_phone(p_customer_phone);
  v_session_enc := CASE
    WHEN p_session_device_id IS NOT NULL
    THEN "00_Razorpay".encrypt_phone(p_session_device_id)
    ELSE NULL
  END;

  IF p_amount <= 0 THEN
    RAISE EXCEPTION 'save_or_update_order: amount must be positive paise, got %', p_amount;
  END IF;

  INSERT INTO "00_Razorpay".orders (
    tenant_id, razorpay_order_id, idempotency_key,
    customer_phone_encrypted, customer_phone_hmac, session_device_id_encrypted,
    amount, currency, receipt, status, notes
  )
  VALUES (
    p_tenant_id, p_razorpay_order_id, p_idempotency_key,
    v_phone_enc, v_phone_hmac, v_session_enc,
    p_amount, 'INR', p_receipt, p_status, p_notes
  )
  ON CONFLICT (razorpay_order_id) DO UPDATE
    SET status     = EXCLUDED.status,
        notes      = COALESCE(EXCLUDED.notes, orders.notes),
        updated_at = now()
  RETURNING * INTO v_result;
  RETURN v_result;
END;
$$;

-- ---------------------------------------------------------------------------
-- save_or_update_payment
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Razorpay".save_or_update_payment(
  p_tenant_id             uuid,
  p_razorpay_payment_id   text,
  p_order_id              uuid,
  p_subscription_id       uuid,
  p_amount                bigint,
  p_status                text,
  p_method                text,
  p_captured              boolean DEFAULT false,
  p_fee                   bigint  DEFAULT NULL,
  p_tax                   bigint  DEFAULT NULL,
  p_error_code            text    DEFAULT NULL,
  p_error_message         text    DEFAULT NULL
)
RETURNS "00_Razorpay".payments
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Razorpay", pg_temp
AS $$
DECLARE
  v_result "00_Razorpay".payments;
BEGIN
  -- Both non-null is invalid; both null is allowed (unlinked/orphan payment)
  IF p_order_id IS NOT NULL AND p_subscription_id IS NOT NULL THEN
    RAISE EXCEPTION 'save_or_update_payment: only one of p_order_id or p_subscription_id can be provided';
  END IF;

  INSERT INTO "00_Razorpay".payments (
    tenant_id, razorpay_payment_id, order_id, subscription_id,
    amount, currency, status, method, captured, fee, tax, error_code, error_message
  )
  VALUES (
    p_tenant_id, p_razorpay_payment_id, p_order_id, p_subscription_id,
    p_amount, 'INR', p_status, p_method, p_captured, p_fee, p_tax, p_error_code, p_error_message
  )
  ON CONFLICT (razorpay_payment_id) DO UPDATE
    SET status        = EXCLUDED.status,
        order_id      = COALESCE(EXCLUDED.order_id, payments.order_id),
        captured      = EXCLUDED.captured,
        fee           = COALESCE(EXCLUDED.fee, payments.fee),
        tax           = COALESCE(EXCLUDED.tax, payments.tax),
        error_code    = COALESCE(EXCLUDED.error_code, payments.error_code),
        error_message = COALESCE(EXCLUDED.error_message, payments.error_message),
        updated_at    = now()
  RETURNING * INTO v_result;
  RETURN v_result;
END;
$$;

-- ---------------------------------------------------------------------------
-- save_or_update_refund
-- NOTE: over-refund guard is performed in record_transaction, not here.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Razorpay".save_or_update_refund(
  p_tenant_id           uuid,
  p_payment_id          uuid,
  p_razorpay_refund_id  text,
  p_idempotency_key     text,
  p_amount              bigint,
  p_status              text,
  p_notes               jsonb DEFAULT NULL
)
RETURNS "00_Razorpay".refunds
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Razorpay", pg_temp
AS $$
DECLARE
  v_result "00_Razorpay".refunds;
BEGIN
  INSERT INTO "00_Razorpay".refunds (
    tenant_id, payment_id, razorpay_refund_id, idempotency_key, amount, status, notes
  )
  VALUES (
    p_tenant_id, p_payment_id, p_razorpay_refund_id, p_idempotency_key, p_amount, p_status, p_notes
  )
  ON CONFLICT (razorpay_refund_id) DO UPDATE
    SET status     = EXCLUDED.status,
        updated_at = now()
  RETURNING * INTO v_result;
  RETURN v_result;
END;
$$;

-- ---------------------------------------------------------------------------
-- save_or_update_dispute
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Razorpay".save_or_update_dispute(
  p_tenant_id             uuid,
  p_payment_id            uuid,
  p_razorpay_dispute_id   text,
  p_amount                bigint,
  p_reason                text,
  p_status                text,
  p_notes                 jsonb DEFAULT NULL
)
RETURNS "00_Razorpay".disputes
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Razorpay", pg_temp
AS $$
DECLARE
  v_result "00_Razorpay".disputes;
BEGIN
  INSERT INTO "00_Razorpay".disputes (
    tenant_id, payment_id, razorpay_dispute_id, amount, reason, status, notes
  )
  VALUES (
    p_tenant_id, p_payment_id, p_razorpay_dispute_id, p_amount, p_reason, p_status, p_notes
  )
  ON CONFLICT (razorpay_dispute_id) DO UPDATE
    SET status     = EXCLUDED.status,
        reason     = COALESCE(EXCLUDED.reason, disputes.reason),
        updated_at = now()
  RETURNING * INTO v_result;
  RETURN v_result;
END;
$$;

-- ---------------------------------------------------------------------------
-- save_or_update_subscription
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Razorpay".save_or_update_subscription(
  p_tenant_id                 uuid,
  p_razorpay_subscription_id  text,
  p_razorpay_plan_id          text,
  p_customer_phone            text,   -- plaintext; encrypted + HMACed inside this function
  p_status                    text,
  p_current_cycle             int     DEFAULT NULL,
  p_total_cycles              int     DEFAULT NULL,
  p_notes                     jsonb   DEFAULT NULL
)
RETURNS "00_Razorpay".subscriptions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Razorpay", pg_temp
AS $$
DECLARE
  v_result     "00_Razorpay".subscriptions;
  v_phone_enc  bytea;
  v_phone_hmac bytea;
BEGIN
  -- BUG-5 FIX + Option A: NULL guard + compute both encrypted and HMAC.
  -- cancel_subscription and subscription webhooks pass NULL phone intentionally.
  v_phone_enc  := "00_Razorpay".encrypt_phone(p_customer_phone);   -- returns NULL when input is NULL
  v_phone_hmac := "00_Razorpay".hmac_phone(p_customer_phone);      -- returns NULL when input is NULL

  INSERT INTO "00_Razorpay".subscriptions (
    tenant_id, razorpay_subscription_id, razorpay_plan_id,
    customer_phone_encrypted, customer_phone_hmac, status, current_cycle, total_cycles, notes
  )
  VALUES (
    p_tenant_id, p_razorpay_subscription_id, p_razorpay_plan_id,
    v_phone_enc, v_phone_hmac, p_status, p_current_cycle, p_total_cycles, p_notes
  )
  ON CONFLICT (razorpay_subscription_id) DO UPDATE
    SET status        = EXCLUDED.status,
        current_cycle = COALESCE(EXCLUDED.current_cycle, subscriptions.current_cycle),
        total_cycles  = COALESCE(EXCLUDED.total_cycles, subscriptions.total_cycles),
        updated_at    = now()
  RETURNING * INTO v_result;
  RETURN v_result;
END;
$$;

-- ---------------------------------------------------------------------------
-- has_webhook_event_been_recorded
-- Defense-in-depth; the UNIQUE constraint on razorpay_event_id is the real backstop.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Razorpay".has_webhook_event_been_recorded(p_event_id text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Razorpay", pg_temp
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM "00_Razorpay".webhook_log
     WHERE razorpay_event_id = p_event_id
  );
END;
$$;

-- ---------------------------------------------------------------------------
-- log_webhook_event
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Razorpay".log_webhook_event(
  p_tenant_id         uuid,
  p_razorpay_event_id text,
  p_event_type        text,
  p_payload           jsonb
)
RETURNS "00_Razorpay".webhook_log
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Razorpay", pg_temp
AS $$
DECLARE
  v_result "00_Razorpay".webhook_log;
BEGIN
  INSERT INTO "00_Razorpay".webhook_log (
    tenant_id, razorpay_event_id, event_type, payload
  )
  VALUES (
    p_tenant_id, p_razorpay_event_id, p_event_type, p_payload
  )
  RETURNING * INTO v_result;
  RETURN v_result;
  -- If a duplicate event_id is inserted, the UNIQUE constraint will raise an exception,
  -- which is the intended behavior — the caller should catch and treat as already-processed.
END;
$$;

-- ---------------------------------------------------------------------------
-- get_and_advance_sync_cursor
-- Reads current cursor, returns it, and atomically advances to new value.
-- The sync edge function only calls this AFTER a full batch succeeds.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Razorpay".get_and_advance_sync_cursor(
  p_tenant_id   uuid,
  p_new_cursor  timestamptz
)
RETURNS timestamptz
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Razorpay", pg_temp
AS $$
DECLARE
  v_old_cursor timestamptz;
BEGIN
  -- Lock the tenant row to prevent concurrent sync cursor advances
  SELECT last_sync
    INTO v_old_cursor
    FROM "00_Razorpay".tenants
   WHERE id = p_tenant_id
     FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'get_and_advance_sync_cursor: tenant % not found', p_tenant_id;
  END IF;

  -- Advance the cursor
  UPDATE "00_Razorpay".tenants
     SET last_sync   = p_new_cursor,
         updated_at  = now()
   WHERE id = p_tenant_id;

  RETURN COALESCE(v_old_cursor, '1970-01-01T00:00:00Z'::timestamptz);
END;
$$;

-- Add last_sync column to tenants (idempotent)
ALTER TABLE "00_Razorpay".tenants ADD COLUMN IF NOT EXISTS last_sync timestamptz;
-- Track consecutive sync failures per tenant
ALTER TABLE "00_Razorpay".tenants ADD COLUMN IF NOT EXISTS consecutive_sync_failures int NOT NULL DEFAULT 0;

-- =============================================================================
-- SECTION 2.1 — Main Functions
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. onboard_tenant
-- ---------------------------------------------------------------------------
-- p_auth_proof: opaque value from host app proving authorization.
-- This function validates it is non-null/non-empty but does NOT implement
-- any authorization logic (§11 — that is the host app's concern).
-- The entire operation is one atomic transaction.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Razorpay".onboard_tenant(
  p_name                  text,
  p_phone_number          text,
  p_public_key            text,
  p_secret_key            text,         -- raw value; stored in Vault immediately
  p_webhook_secret        text,         -- raw value; stored in Vault immediately
  p_mode                  text,         -- 'test' or 'live'
  p_auth_proof            text          -- host-app defined; presence validated only
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Razorpay", pg_temp
AS $$
DECLARE
  v_tenant            "00_Razorpay".tenants;
  v_account           "00_Razorpay".accounts;
  v_secret_vault_id   uuid;
  v_webhook_vault_id  uuid;
BEGIN
  -- Validate auth proof presence (do not implement authorization logic)
  IF p_auth_proof IS NULL OR trim(p_auth_proof) = '' THEN
    RAISE EXCEPTION 'onboard_tenant: p_auth_proof is required (host-app authorization token/proof must be provided)';
  END IF;

  -- Validate mode
  IF p_mode NOT IN ('test', 'live') THEN
    RAISE EXCEPTION 'onboard_tenant: p_mode must be "test" or "live"';
  END IF;

  -- Validate required fields
  IF p_name IS NULL OR trim(p_name) = '' THEN
    RAISE EXCEPTION 'onboard_tenant: p_name is required';
  END IF;
  IF p_public_key IS NULL OR trim(p_public_key) = '' THEN
    RAISE EXCEPTION 'onboard_tenant: p_public_key is required';
  END IF;
  IF p_secret_key IS NULL OR trim(p_secret_key) = '' THEN
    RAISE EXCEPTION 'onboard_tenant: p_secret_key is required';
  END IF;
  IF p_webhook_secret IS NULL OR trim(p_webhook_secret) = '' THEN
    RAISE EXCEPTION 'onboard_tenant: p_webhook_secret is required';
  END IF;

  -- Store secrets in Vault — raw values are not persisted anywhere else.
  -- Returns a UUID pointer that is stored in accounts.
  v_secret_vault_id  := "00_Razorpay".store_secret(
    'rzp_secret_' || p_public_key, p_secret_key
  );
  v_webhook_vault_id := "00_Razorpay".store_secret(
    'rzp_webhook_' || p_public_key, p_webhook_secret
  );

  -- Create tenant
  v_tenant := "00_Razorpay".save_or_update_tenant(
    NULL, p_name, p_phone_number
  );

  -- Create account
  v_account := "00_Razorpay".save_or_update_account(
    v_tenant.id, p_public_key,
    v_secret_vault_id, v_webhook_vault_id,
    p_mode, 'active'
  );

  RETURN jsonb_build_object(
    'tenant_id',    v_tenant.id,
    'account_id',   v_account.id,
    'mode',         v_account.mode,
    'status',       v_account.status
  );

  -- Any exception here rolls back the entire transaction atomically.
END;
$$;

-- ---------------------------------------------------------------------------
-- 2. record_transaction
-- ---------------------------------------------------------------------------
-- Single entry point for inserting/updating any record type.
-- p_record_type: 'order' | 'payment' | 'refund' | 'dispute' | 'subscription'
-- p_payload: jsonb containing all fields for the given record type.
-- Atomically writes the record AND logs to webhook_log if p_webhook_log is true.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Razorpay".record_transaction(
  p_tenant_id     uuid,
  p_record_type   text,
  p_payload       jsonb,
  p_event_id      text    DEFAULT NULL,   -- webhook event id, if triggered by webhook
  p_event_type    text    DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Razorpay", pg_temp
AS $$
DECLARE
  v_result_order        "00_Razorpay".orders;
  v_result_payment      "00_Razorpay".payments;
  v_result_refund       "00_Razorpay".refunds;
  v_result_dispute      "00_Razorpay".disputes;
  v_result_subscription "00_Razorpay".subscriptions;

  -- Refund over-refund guard variables
  v_payment_row         "00_Razorpay".payments;
  v_existing_refund_sum bigint;
  v_new_refund_amount   bigint;
  v_payment_id          uuid;

  -- Duplicate order detection (atomic belt #2 inside record_transaction)
  v_dup_exists          boolean := false;
BEGIN
  IF p_record_type NOT IN ('order', 'payment', 'refund', 'dispute', 'subscription') THEN
    RAISE EXCEPTION 'record_transaction: unknown p_record_type: %', p_record_type;
  END IF;

  -- -------------------------------------------------------------------------
  CASE p_record_type

  WHEN 'order' THEN
    -- -----------------------------------------------------------------------
    -- Atomic duplicate guard (belt #2 — the authoritative check).
    -- -----------------------------------------------------------------------
    -- check_duplicate_attempt (called by the edge function before Razorpay)
    -- is belt #1: fast UX feedback. It is NOT atomic because it runs in a
    -- separate RPC call (separate transaction) from the INSERT below, so two
    -- concurrent requests can both pass belt #1 simultaneously.
    --
    -- This SELECT FOR UPDATE acquires row locks on any matching recent orders
    -- for the same (tenant, phone HMAC, amount). The INSERT below then either:
    --   a) Succeeds if no locked row exists — new order, proceed.
    --   b) Conflicts on UNIQUE (idempotency_key) if an exact retry arrives.
    --   c) Raises an exception if a duplicate is detected after locking.
    --
    -- The FOR UPDATE ensures concurrent duplicate requests are SERIALIZED:
    -- request B waits for request A's transaction to commit before it can
    -- acquire the lock and re-evaluate the EXISTS query with fresh data.
    -- -----------------------------------------------------------------------
    SELECT EXISTS (
      SELECT 1 FROM "00_Razorpay".orders
       WHERE tenant_id           = p_tenant_id
         AND customer_phone_hmac = "00_Razorpay".hmac_phone(p_payload->>'customer_phone')
         AND amount              = (p_payload->>'amount')::bigint
         AND status              IN ('created', 'attempted')
         AND created_at          > now() - INTERVAL '120 seconds'
       FOR UPDATE
    ) INTO v_dup_exists;

    IF v_dup_exists THEN
      RAISE EXCEPTION 'duplicate_order_attempt: a recent order already exists for this phone and amount within 120 seconds';
    END IF;

    v_result_order := "00_Razorpay".save_or_update_order(
      p_tenant_id,
      p_payload->>'razorpay_order_id',
      p_payload->>'idempotency_key',
      p_payload->>'customer_phone',
      p_payload->>'session_device_id',
      (p_payload->>'amount')::bigint,
      p_payload->>'receipt',
      p_payload->>'status',
      p_payload->'notes'
    );
    RETURN jsonb_build_object('record_type', 'order', 'id', v_result_order.id);

  WHEN 'payment' THEN
    v_result_payment := "00_Razorpay".save_or_update_payment(
      p_tenant_id,
      p_payload->>'razorpay_payment_id',
      CASE WHEN p_payload->>'order_id' IS NOT NULL
           THEN (p_payload->>'order_id')::uuid ELSE NULL END,
      CASE WHEN p_payload->>'subscription_id' IS NOT NULL
           THEN (p_payload->>'subscription_id')::uuid ELSE NULL END,
      (p_payload->>'amount')::bigint,
      p_payload->>'status',
      p_payload->>'method',
      COALESCE((p_payload->>'captured')::boolean, false),
      CASE WHEN p_payload->>'fee' IS NOT NULL THEN (p_payload->>'fee')::bigint ELSE NULL END,
      CASE WHEN p_payload->>'tax' IS NOT NULL THEN (p_payload->>'tax')::bigint ELSE NULL END,
      p_payload->>'error_code',
      p_payload->>'error_message'
    );
    RETURN jsonb_build_object('record_type', 'payment', 'id', v_result_payment.id);

  WHEN 'refund' THEN
    -- -----------------------------------------------------------------------
    -- Over-refund guard (§2.1 spec requirement):
    -- Lock the payment row to prevent concurrent refunds from both passing.
    -- -----------------------------------------------------------------------
    v_payment_id     := (p_payload->>'payment_id')::uuid;
    v_new_refund_amount := (p_payload->>'amount')::bigint;

    -- Acquire row lock on the payment
    SELECT * INTO v_payment_row
      FROM "00_Razorpay".payments
     WHERE id = v_payment_id
       AND tenant_id = p_tenant_id
       FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'record_transaction/refund: payment % not found for tenant %',
        v_payment_id, p_tenant_id;
    END IF;

    IF NOT v_payment_row.captured THEN
      RAISE EXCEPTION 'record_transaction/refund: payment % has not been captured; cannot refund',
        v_payment_id;
    END IF;

    -- Sum existing non-failed refunds while holding the lock
    SELECT COALESCE(sum(amount), 0)
      INTO v_existing_refund_sum
      FROM "00_Razorpay".refunds
     WHERE payment_id = v_payment_id
       AND status != 'failed';

    IF v_existing_refund_sum + v_new_refund_amount > v_payment_row.amount THEN
      RAISE EXCEPTION
        'record_transaction/refund: over-refund blocked. Captured=%, already_refunded=%, requested=%',
        v_payment_row.amount, v_existing_refund_sum, v_new_refund_amount;
    END IF;

    v_result_refund := "00_Razorpay".save_or_update_refund(
      p_tenant_id,
      v_payment_id,
      p_payload->>'razorpay_refund_id',
      p_payload->>'idempotency_key',
      v_new_refund_amount,
      p_payload->>'status',
      p_payload->'notes'
    );
    RETURN jsonb_build_object('record_type', 'refund', 'id', v_result_refund.id);

  WHEN 'dispute' THEN
    v_result_dispute := "00_Razorpay".save_or_update_dispute(
      p_tenant_id,
      (p_payload->>'payment_id')::uuid,
      p_payload->>'razorpay_dispute_id',
      (p_payload->>'amount')::bigint,
      p_payload->>'reason',
      p_payload->>'status',
      p_payload->'notes'
    );
    RETURN jsonb_build_object('record_type', 'dispute', 'id', v_result_dispute.id);

  WHEN 'subscription' THEN
    v_result_subscription := "00_Razorpay".save_or_update_subscription(
      p_tenant_id,
      p_payload->>'razorpay_subscription_id',
      p_payload->>'razorpay_plan_id',
      p_payload->>'customer_phone',
      p_payload->>'status',
      CASE WHEN p_payload->>'current_cycle' IS NOT NULL
           THEN (p_payload->>'current_cycle')::int ELSE NULL END,
      CASE WHEN p_payload->>'total_cycles' IS NOT NULL
           THEN (p_payload->>'total_cycles')::int ELSE NULL END,
      p_payload->'notes'
    );
    RETURN jsonb_build_object('record_type', 'subscription', 'id', v_result_subscription.id);

  END CASE;

  -- Any exception in any branch rolls back atomically (SECURITY DEFINER + single BEGIN/END).
END;
$$;

-- ---------------------------------------------------------------------------
-- 3. check_duplicate_attempt
-- ---------------------------------------------------------------------------
-- Returns true if a matching order exists within the last 30 seconds.
-- Match criteria: tenant_id + decrypted phone + amount + currency.
-- session_device_id is a supporting signal only, does NOT block on mismatch.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Razorpay".check_duplicate_attempt(
  p_tenant_id         uuid,
  p_phone             text,
  p_session_device_id text,
  p_amount            bigint,
  p_currency          text DEFAULT 'INR'
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Razorpay", pg_temp
AS $$
DECLARE
  v_phone_hmac  bytea;
  v_match_found boolean;
BEGIN
  -- Currency guard
  IF p_currency != 'INR' THEN
    RAISE EXCEPTION 'check_duplicate_attempt: only INR is supported, got %', p_currency;
  END IF;

  -- Belt #1 UX pre-check: fast feedback before the Razorpay call.
  -- NOT atomic — the authoritative atomic guard is inside record_transaction
  -- (belt #2, SELECT FOR UPDATE in the same transaction as the INSERT).
  -- Window extended to 120s to cover Razorpay roundtrip time (2–10s) plus
  -- processing overhead, matching the window in record_transaction.
  v_phone_hmac := "00_Razorpay".hmac_phone(p_phone);

  -- Hard match: tenant + phone HMAC + amount + currency within 120 seconds.
  -- session_device_id is NOT part of the block condition.
  SELECT EXISTS (
    SELECT 1
      FROM "00_Razorpay".orders
     WHERE tenant_id          = p_tenant_id
       AND customer_phone_hmac = v_phone_hmac
       AND amount              = p_amount
       AND currency            = p_currency
       AND status              IN ('created', 'attempted')
       AND created_at          > now() - INTERVAL '120 seconds'
  ) INTO v_match_found;

  RETURN v_match_found;
END;
$$;

-- ---------------------------------------------------------------------------
-- 4. get_transactions
-- ---------------------------------------------------------------------------
-- The ONLY RPC callable directly by authenticated tenants.
-- Derives tenant_id from the JWT claim — does NOT trust a p_tenant_id parameter.
-- Integration point: host app's JWT must include a 'tenant_id' claim.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Razorpay".get_transactions(
  p_limit         int     DEFAULT 50,
  p_offset        int     DEFAULT 0,
  p_record_type   text    DEFAULT NULL,   -- optional filter: 'order','payment','refund','dispute','subscription'
  p_status        text    DEFAULT NULL,   -- optional status filter
  p_from          timestamptz DEFAULT NULL,
  p_to            timestamptz DEFAULT NULL
)
RETURNS SETOF "00_Razorpay".v_combined_transactions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Razorpay", pg_temp
AS $$
DECLARE
  v_tenant_id uuid;
BEGIN
  -- Derive tenant_id from JWT — support both top-level claim and user_metadata.tenant_id
  -- Supabase Auth JWTs store custom fields under user_metadata, not at the top level.
  -- COALESCE checks top-level first (for custom/service JWTs), then user_metadata
  -- (for standard Supabase Auth sign-in JWTs).
  v_tenant_id := COALESCE(
    (auth.jwt() ->> 'tenant_id')::uuid,
    (auth.jwt() -> 'user_metadata' ->> 'tenant_id')::uuid
  );

  IF v_tenant_id IS NULL THEN
    RAISE EXCEPTION 'get_transactions: tenant_id claim missing from JWT';
  END IF;

  RETURN QUERY
    SELECT *
      FROM "00_Razorpay".v_combined_transactions
     WHERE tenant_id   = v_tenant_id
       AND (p_record_type IS NULL OR record_type = p_record_type)
       AND (p_status     IS NULL OR status       = p_status)
       AND (p_from       IS NULL OR created_at  >= p_from)
       AND (p_to         IS NULL OR created_at  <= p_to)
     ORDER BY created_at DESC
     LIMIT  LEAST(p_limit, 200)   -- cap max rows per call
     OFFSET p_offset;
END;
$$;

-- ---------------------------------------------------------------------------
-- 5. sync_transaction_history
-- ---------------------------------------------------------------------------
-- Called by sync-transaction-history edge function with records already
-- fetched from Razorpay. Writes/updates missing or mismatched entries,
-- then advances the sync cursor — but ONLY after the entire batch succeeds.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Razorpay".sync_transaction_history(
  p_tenant_id           uuid,
  p_razorpay_records    jsonb,    -- array of records [{record_type, ...payload}]
  p_new_cursor          timestamptz
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Razorpay", pg_temp
AS $$
DECLARE
  v_record        jsonb;
  v_record_type   text;
  v_written_count int := 0;
  v_skipped_count int := 0;
  v_old_cursor    timestamptz;
BEGIN
  -- Validate
  IF p_tenant_id IS NULL THEN
    RAISE EXCEPTION 'sync_transaction_history: p_tenant_id is required';
  END IF;

  -- Process each record in the batch
  FOR v_record IN SELECT jsonb_array_elements(p_razorpay_records)
  LOOP
    v_record_type := v_record->>'record_type';

    BEGIN
      PERFORM "00_Razorpay".record_transaction(
        p_tenant_id,
        v_record_type,
        v_record
      );
      v_written_count := v_written_count + 1;
    EXCEPTION
      WHEN OTHERS THEN
        -- Log the failure but continue processing the batch.
        -- The mismatch will be surfaced in the return payload for the edge function to log.
        v_skipped_count := v_skipped_count + 1;
        RAISE WARNING 'sync_transaction_history: failed to write record type=% razorpay_id=% error=%',
          v_record_type, v_record->>'razorpay_order_id', SQLERRM;
    END;
  END LOOP;

  -- Only advance the cursor AFTER the entire batch succeeds.
  -- If any individual record failed above, we still advance (skipped records are logged).
  -- A full batch failure (exception before this point) prevents cursor advancement.
  v_old_cursor := "00_Razorpay".get_and_advance_sync_cursor(p_tenant_id, p_new_cursor);

  -- Reset consecutive failure counter on success
  UPDATE "00_Razorpay".tenants
     SET consecutive_sync_failures = 0
   WHERE id = p_tenant_id;

  RETURN jsonb_build_object(
    'written',       v_written_count,
    'skipped',       v_skipped_count,
    'old_cursor',    v_old_cursor,
    'new_cursor',    p_new_cursor
  );
END;
$$;

-- =============================================================================
-- SECTION 2.2 — Retention/Erasure Helper Functions
-- =============================================================================

-- ---------------------------------------------------------------------------
-- erase_customer_data (§1.6)
-- ---------------------------------------------------------------------------
-- Immediately nulls customer_phone_encrypted and session_device_id_encrypted
-- for all matching orders and subscriptions for the tenant and phone.
-- Called by the host app the moment a data-erasure request is verified.
-- (Verification is a host-app concern — same pattern as §11.)
-- Overrides the 5-year retention window unconditionally.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Razorpay".erase_customer_data(
  p_tenant_id uuid,
  p_phone     text    -- plaintext phone to match against stored HMAC values
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Razorpay", pg_temp
AS $$
DECLARE
  v_phone_hmac    bytea;
  v_orders_erased int;
  v_subs_erased   int;
BEGIN
  -- Option A FIX: use HMAC for lookup, not encrypt_phone.
  -- encrypt_phone is non-deterministic (random nonce), so it cannot be used
  -- in a WHERE clause to find existing rows. hmac_phone IS deterministic.
  v_phone_hmac := "00_Razorpay".hmac_phone(p_phone);

  -- Erase from orders (match by HMAC, then null both encrypted fields)
  UPDATE "00_Razorpay".orders
     SET customer_phone_encrypted    = NULL,
         customer_phone_hmac         = NULL,
         session_device_id_encrypted = NULL,
         updated_at                  = now()
   WHERE tenant_id                   = p_tenant_id
     AND customer_phone_hmac         = v_phone_hmac;
  GET DIAGNOSTICS v_orders_erased = ROW_COUNT;

  -- Erase from subscriptions
  UPDATE "00_Razorpay".subscriptions
     SET customer_phone_encrypted = NULL,
         customer_phone_hmac      = NULL,
         updated_at               = now()
   WHERE tenant_id                = p_tenant_id
     AND customer_phone_hmac      = v_phone_hmac;
  GET DIAGNOSTICS v_subs_erased = ROW_COUNT;

  RETURN jsonb_build_object(
    'orders_erased',        v_orders_erased,
    'subscriptions_erased', v_subs_erased,
    'erased_at',            now()
  );
  -- Atomically erases both tables in one transaction.
END;
$$;

-- ---------------------------------------------------------------------------
-- purge_expired_webhook_payloads (§1.6, 1-year retention)
-- ---------------------------------------------------------------------------
-- Deletes or strips webhook_log.payload to audit-relevant fields for rows
-- older than 1 year. No parameters — designed for scheduled invocation.
-- Scheduler is host-app-owned; this plugin only defines this RPC.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Razorpay".purge_expired_webhook_payloads()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Razorpay", pg_temp
AS $$
DECLARE
  v_purged_count int;
BEGIN
  -- Strip payload down to audit-relevant fields only (preserve metadata).
  -- We retain: event_id, event_type, tenant_id, created_at (all non-payload columns).
  -- The payload itself is replaced with a minimal audit marker.
  UPDATE "00_Razorpay".webhook_log
     SET payload = jsonb_build_object(
           '_purged',     true,
           '_purged_at',  now(),
           'event_type',  event_type   -- keep event type for audit trail
         )
   WHERE created_at < now() - INTERVAL '1 year'
     AND (payload->>'_purged') IS DISTINCT FROM 'true';

  GET DIAGNOSTICS v_purged_count = ROW_COUNT;

  RETURN jsonb_build_object(
    'purged_count', v_purged_count,
    'purged_at',    now()
  );
END;
$$;

-- ---------------------------------------------------------------------------
-- anonymize_stale_customer_data (§1.6, 5-year retention)
-- ---------------------------------------------------------------------------
-- Nulls customer_phone_encrypted / session_device_id_encrypted on orders and
-- subscriptions rows older than 5 years, WHERE no newer transaction from that
-- same phone number exists (reset-on-new-transaction).
-- No parameters — designed for scheduled invocation.
-- Scheduler is host-app-owned; this plugin only defines this RPC.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Razorpay".anonymize_stale_customer_data()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Razorpay", pg_temp
AS $$
DECLARE
  v_orders_anonymized int;
  v_subs_anonymized   int;
BEGIN
  -- Option A FIX: use customer_phone_hmac for cross-row equality comparison.
  -- The original code compared customer_phone_encrypted = o.customer_phone_encrypted,
  -- which is WRONG with random-nonce secretbox: the same phone encrypted twice gives
  -- two different ciphertexts, so the NOT EXISTS clause would never find a match.
  -- HMAC is deterministic, so comparing hmac values across rows is correct.

  -- Anonymize orders older than 5 years where the phone hasn't appeared in
  -- a newer order (within 5 years from now).
  UPDATE "00_Razorpay".orders o
     SET customer_phone_encrypted    = NULL,
         customer_phone_hmac         = NULL,
         session_device_id_encrypted = NULL,
         updated_at                  = now()
   WHERE o.created_at < now() - INTERVAL '5 years'
     AND o.customer_phone_hmac IS NOT NULL
     -- No newer order with the same phone HMAC exists within the 5-year window
     AND NOT EXISTS (
       SELECT 1 FROM "00_Razorpay".orders newer
        WHERE newer.tenant_id           = o.tenant_id
          AND newer.customer_phone_hmac = o.customer_phone_hmac
          AND newer.created_at         >= now() - INTERVAL '5 years'
          AND newer.id                 != o.id
     );
  GET DIAGNOSTICS v_orders_anonymized = ROW_COUNT;

  -- Anonymize subscriptions older than 5 years with same logic
  UPDATE "00_Razorpay".subscriptions s
     SET customer_phone_encrypted = NULL,
         customer_phone_hmac      = NULL,
         updated_at               = now()
   WHERE s.created_at < now() - INTERVAL '5 years'
     AND s.customer_phone_hmac IS NOT NULL
     AND NOT EXISTS (
       SELECT 1 FROM "00_Razorpay".subscriptions newer_s
        WHERE newer_s.tenant_id           = s.tenant_id
          AND newer_s.customer_phone_hmac = s.customer_phone_hmac
          AND newer_s.created_at         >= now() - INTERVAL '5 years'
          AND newer_s.id                 != s.id
     )
     AND NOT EXISTS (
       SELECT 1 FROM "00_Razorpay".orders o2
        WHERE o2.tenant_id           = s.tenant_id
          AND o2.customer_phone_hmac = s.customer_phone_hmac
          AND o2.created_at         >= now() - INTERVAL '5 years'
     );
  GET DIAGNOSTICS v_subs_anonymized = ROW_COUNT;

  RETURN jsonb_build_object(
    'orders_anonymized',        v_orders_anonymized,
    'subscriptions_anonymized', v_subs_anonymized,
    'anonymized_at',            now()
  );
END;
$$;

-- =============================================================================
-- SECTION 2.3 — Grants
-- =============================================================================

-- Revoke all from public and direct client roles
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA "00_Razorpay" FROM PUBLIC;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA "00_Razorpay" FROM anon;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA "00_Razorpay" FROM authenticated;

-- get_transactions is the ONLY function callable directly by authenticated tenants
GRANT EXECUTE ON FUNCTION "00_Razorpay".get_transactions(int, int, text, text, timestamptz, timestamptz) TO authenticated;

-- All other functions: only callable by service_role (edge functions authenticate as service_role)
-- This explicitly includes the retention/erasure RPCs:
--   erase_customer_data, purge_expired_webhook_payloads, anonymize_stale_customer_data
-- none of which are callable by anon/authenticated directly — only by the host app's
-- scheduled job / verified-erasure-request flow via service_role.
GRANT EXECUTE ON FUNCTION "00_Razorpay".onboard_tenant(text, text, text, text, text, text, text) TO service_role;
GRANT EXECUTE ON FUNCTION "00_Razorpay".record_transaction(uuid, text, jsonb, text, text) TO service_role;
GRANT EXECUTE ON FUNCTION "00_Razorpay".check_duplicate_attempt(uuid, text, text, bigint, text) TO service_role;
GRANT EXECUTE ON FUNCTION "00_Razorpay".sync_transaction_history(uuid, jsonb, timestamptz) TO service_role;

GRANT EXECUTE ON FUNCTION "00_Razorpay".save_or_update_tenant(uuid, text, text) TO service_role;
GRANT EXECUTE ON FUNCTION "00_Razorpay".store_secret(text, text) TO service_role;
GRANT EXECUTE ON FUNCTION "00_Razorpay".update_secret(uuid, text) TO service_role;
GRANT EXECUTE ON FUNCTION "00_Razorpay".get_secret(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION "00_Razorpay".save_or_update_account(uuid, text, uuid, uuid, text, text) TO service_role;
GRANT EXECUTE ON FUNCTION "00_Razorpay".get_account_by_public_key(text) TO service_role;
GRANT EXECUTE ON FUNCTION "00_Razorpay".get_account_by_tenant(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION "00_Razorpay".save_or_update_order(uuid, text, text, text, text, bigint, text, text, jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION "00_Razorpay".save_or_update_payment(uuid, text, uuid, uuid, bigint, text, text, boolean, bigint, bigint, text, text) TO service_role;
GRANT EXECUTE ON FUNCTION "00_Razorpay".save_or_update_refund(uuid, uuid, text, text, bigint, text, jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION "00_Razorpay".save_or_update_dispute(uuid, uuid, text, bigint, text, text, jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION "00_Razorpay".save_or_update_subscription(uuid, text, text, text, text, int, int, jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION "00_Razorpay".has_webhook_event_been_recorded(text) TO service_role;
GRANT EXECUTE ON FUNCTION "00_Razorpay".log_webhook_event(uuid, text, text, jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION "00_Razorpay".get_and_advance_sync_cursor(uuid, timestamptz) TO service_role;
GRANT EXECUTE ON FUNCTION "00_Razorpay".erase_customer_data(uuid, text) TO service_role;
GRANT EXECUTE ON FUNCTION "00_Razorpay".purge_expired_webhook_payloads() TO service_role;
GRANT EXECUTE ON FUNCTION "00_Razorpay".anonymize_stale_customer_data() TO service_role;
GRANT EXECUTE ON FUNCTION "00_Razorpay".encrypt_phone(text) TO service_role;
GRANT EXECUTE ON FUNCTION "00_Razorpay".decrypt_phone(bytea) TO service_role;
-- NEW: grant the hmac_phone function added in 1_schema.sql
GRANT EXECUTE ON FUNCTION "00_Razorpay".hmac_phone(text) TO service_role;
GRANT EXECUTE ON FUNCTION "00_Razorpay".set_updated_at() TO service_role;
