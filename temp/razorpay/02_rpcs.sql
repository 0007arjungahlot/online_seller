-- ============================================================
-- 02_rpcs.sql
-- Subsystem: Standalone Multi-Tenant / Single-Tenant Razorpay Plugin
-- Target Schema: "00_Razorpay"
-- Main Tier Prefix: main_razorpay_   (2 of 3 are service_role only, 1 is authenticated-safe)
-- Helper Tier Prefix: helper_razorpay_ (service_role strictly)
-- Atomicity: every main_razorpay_* function is a single plpgsql function body,
-- so all helper calls inside it run in one implicit transaction - all or nothing.
-- ============================================================

-- Internal secrets fallback table (used only if Supabase Vault extension is unavailable)
CREATE TABLE IF NOT EXISTS "00_Razorpay".rzp_secrets_private (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  secret_value  TEXT NOT NULL,
  description   TEXT,
  created_at    TIMESTAMPTZ DEFAULT now(),
  updated_at    TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- B. HELPER TIER RPCs (helper_razorpay_...)
-- Executed strictly by service_role (Edge Functions / Main RPCs)
-- ============================================================

-- ------------------------------------------------------------
-- 1. helper_razorpay_upsert_tenant(...)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Razorpay".helper_razorpay_upsert_tenant(
  p_tenant_id UUID,
  p_tenant_name TEXT,
  p_phone_numbers TEXT[] DEFAULT '{}'
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Razorpay", public
AS $$
DECLARE
  v_tenant_id UUID;
BEGIN
  INSERT INTO "00_Razorpay".razorpay_tenants (tenant_id, tenant_name, phone_numbers)
  VALUES (p_tenant_id, p_tenant_name, COALESCE(p_phone_numbers, '{}'))
  ON CONFLICT (tenant_id) DO UPDATE
  SET tenant_name = EXCLUDED.tenant_name,
      phone_numbers = EXCLUDED.phone_numbers,
      updated_at = now()
  RETURNING tenant_id INTO v_tenant_id;

  RETURN v_tenant_id;
END;
$$;

-- ------------------------------------------------------------
-- 2. helper_razorpay_store_secret(...) - generic Vault writer (key_secret / webhook_secret)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Razorpay".helper_razorpay_store_secret(
  p_existing_secret_id UUID,
  p_secret_value TEXT,
  p_description TEXT DEFAULT 'Razorpay secret'
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Razorpay", public
AS $$
DECLARE
  v_secret_id UUID;
  v_has_vault BOOLEAN;
BEGIN
  SELECT EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'vault') INTO v_has_vault;

  IF v_has_vault THEN
    IF p_existing_secret_id IS NOT NULL THEN
      EXECUTE 'DELETE FROM vault.secrets WHERE id = $1' USING p_existing_secret_id;
    END IF;

    EXECUTE 'SELECT vault.create_secret($1, $2, $3)'
      INTO v_secret_id
      USING p_secret_value, gen_random_uuid()::text, p_description;
  ELSE
    IF p_existing_secret_id IS NOT NULL THEN
      UPDATE "00_Razorpay".rzp_secrets_private
      SET secret_value = p_secret_value, description = p_description, updated_at = now()
      WHERE id = p_existing_secret_id
      RETURNING id INTO v_secret_id;
    END IF;

    IF v_secret_id IS NULL THEN
      INSERT INTO "00_Razorpay".rzp_secrets_private (secret_value, description)
      VALUES (p_secret_value, p_description)
      RETURNING id INTO v_secret_id;
    END IF;
  END IF;

  RETURN v_secret_id;
END;
$$;

-- ------------------------------------------------------------
-- 3. helper_razorpay_get_secret(...) - generic Vault reader
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Razorpay".helper_razorpay_get_secret(
  p_secret_id UUID
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Razorpay", public
AS $$
DECLARE
  v_value TEXT;
  v_has_vault BOOLEAN;
BEGIN
  IF p_secret_id IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'vault') INTO v_has_vault;

  IF v_has_vault THEN
    EXECUTE 'SELECT decrypted_secret FROM vault.decrypted_secrets WHERE id = $1'
      INTO v_value USING p_secret_id;
  ELSE
    SELECT secret_value INTO v_value FROM "00_Razorpay".rzp_secrets_private WHERE id = p_secret_id;
  END IF;

  RETURN v_value;
END;
$$;

-- ------------------------------------------------------------
-- 4. helper_razorpay_upsert_account(...)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Razorpay".helper_razorpay_upsert_account(
  p_tenant_id UUID,
  p_key_id TEXT,
  p_vault_secret_id UUID,
  p_webhook_vault_secret_id UUID,
  p_mode TEXT DEFAULT 'test'
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Razorpay", public
AS $$
DECLARE
  v_account_id UUID;
BEGIN
  INSERT INTO "00_Razorpay".razorpay_accounts (tenant_id, key_id, vault_secret_id, webhook_vault_secret_id, mode, status)
  VALUES (p_tenant_id, p_key_id, p_vault_secret_id, p_webhook_vault_secret_id, COALESCE(p_mode, 'test'), 'active')
  ON CONFLICT (tenant_id) DO UPDATE
  SET key_id = EXCLUDED.key_id,
      vault_secret_id = EXCLUDED.vault_secret_id,
      webhook_vault_secret_id = EXCLUDED.webhook_vault_secret_id,
      mode = EXCLUDED.mode,
      status = 'active',
      updated_at = now()
  RETURNING id INTO v_account_id;

  RETURN v_account_id;
END;
$$;

-- ------------------------------------------------------------
-- 5. helper_razorpay_get_account_by_key(...) - used by the webhook edge function
--    to resolve tenant + webhook secret from the ?account_id=<key_id> query param
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Razorpay".helper_razorpay_get_account_by_key(
  p_key_id TEXT
)
RETURNS TABLE (
  tenant_id UUID,
  account_id UUID,
  vault_secret_id UUID,
  webhook_vault_secret_id UUID,
  mode TEXT,
  status TEXT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = "00_Razorpay", public
AS $$
  SELECT a.tenant_id, a.id, a.vault_secret_id, a.webhook_vault_secret_id, a.mode, a.status
  FROM "00_Razorpay".razorpay_accounts a
  WHERE a.key_id = p_key_id;
$$;

-- ------------------------------------------------------------
-- 6. helper_razorpay_get_account_by_tenant(...) - used by the api edge function
--    when the caller already knows tenant_id (create-order, refund, etc.)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Razorpay".helper_razorpay_get_account_by_tenant(
  p_tenant_id UUID
)
RETURNS TABLE (
  account_id UUID,
  key_id TEXT,
  vault_secret_id UUID,
  webhook_vault_secret_id UUID,
  mode TEXT,
  status TEXT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = "00_Razorpay", public
AS $$
  SELECT a.id, a.key_id, a.vault_secret_id, a.webhook_vault_secret_id, a.mode, a.status
  FROM "00_Razorpay".razorpay_accounts a
  WHERE a.tenant_id = p_tenant_id;
$$;

-- ------------------------------------------------------------
-- 7. helper_razorpay_upsert_order(...)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Razorpay".helper_razorpay_upsert_order(
  p_tenant_id UUID,
  p_razorpay_order_id TEXT,
  p_amount INTEGER,
  p_currency TEXT DEFAULT 'INR',
  p_receipt TEXT DEFAULT NULL,
  p_status TEXT DEFAULT 'created',
  p_notes JSONB DEFAULT '{}'::jsonb
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Razorpay", public
AS $$
DECLARE
  v_order_id UUID;
BEGIN
  INSERT INTO "00_Razorpay".rzp_orders (tenant_id, razorpay_order_id, amount, currency, receipt, status, notes)
  VALUES (p_tenant_id, p_razorpay_order_id, p_amount, COALESCE(p_currency, 'INR'), p_receipt, COALESCE(p_status, 'created'), COALESCE(p_notes, '{}'::jsonb))
  ON CONFLICT (razorpay_order_id) DO UPDATE
  SET status = EXCLUDED.status,
      notes = EXCLUDED.notes,
      updated_at = now()
  RETURNING id INTO v_order_id;

  RETURN v_order_id;
END;
$$;

-- ------------------------------------------------------------
-- 8. helper_razorpay_upsert_payment(...)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Razorpay".helper_razorpay_upsert_payment(
  p_tenant_id UUID,
  p_order_id UUID,
  p_razorpay_payment_id TEXT,
  p_razorpay_order_id TEXT,
  p_amount INTEGER,
  p_currency TEXT DEFAULT 'INR',
  p_status TEXT DEFAULT 'created',
  p_method TEXT DEFAULT NULL,
  p_captured BOOLEAN DEFAULT false,
  p_fee INTEGER DEFAULT NULL,
  p_tax INTEGER DEFAULT NULL,
  p_error_code TEXT DEFAULT NULL,
  p_error_description TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Razorpay", public
AS $$
DECLARE
  v_payment_id UUID;
  v_order_id UUID := p_order_id;
BEGIN
  IF v_order_id IS NULL AND p_razorpay_order_id IS NOT NULL THEN
    SELECT id INTO v_order_id FROM "00_Razorpay".rzp_orders WHERE razorpay_order_id = p_razorpay_order_id;
  END IF;

  INSERT INTO "00_Razorpay".rzp_payments (
    tenant_id, order_id, razorpay_payment_id, razorpay_order_id, amount, currency,
    status, method, captured, fee, tax, error_code, error_description
  )
  VALUES (
    p_tenant_id, v_order_id, p_razorpay_payment_id, p_razorpay_order_id, p_amount, COALESCE(p_currency, 'INR'),
    p_status, p_method, COALESCE(p_captured, false), p_fee, p_tax, p_error_code, p_error_description
  )
  ON CONFLICT (razorpay_payment_id) DO UPDATE
  SET status = EXCLUDED.status,
      order_id = COALESCE(EXCLUDED.order_id, "00_Razorpay".rzp_payments.order_id),
      method = COALESCE(EXCLUDED.method, "00_Razorpay".rzp_payments.method),
      captured = (EXCLUDED.captured OR "00_Razorpay".rzp_payments.captured),
      fee = COALESCE(EXCLUDED.fee, "00_Razorpay".rzp_payments.fee),
      tax = COALESCE(EXCLUDED.tax, "00_Razorpay".rzp_payments.tax),
      error_code = EXCLUDED.error_code,
      error_description = EXCLUDED.error_description,
      updated_at = now()
  RETURNING id INTO v_payment_id;

  IF p_status = 'captured' AND v_order_id IS NOT NULL THEN
    UPDATE "00_Razorpay".rzp_orders SET status = 'paid', updated_at = now() WHERE id = v_order_id;
  END IF;

  RETURN v_payment_id;
END;
$$;

-- ------------------------------------------------------------
-- 9. helper_razorpay_upsert_refund(...)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Razorpay".helper_razorpay_upsert_refund(
  p_tenant_id UUID,
  p_payment_id UUID,
  p_razorpay_refund_id TEXT,
  p_amount INTEGER,
  p_status TEXT DEFAULT 'pending',
  p_notes JSONB DEFAULT '{}'::jsonb
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Razorpay", public
AS $$
DECLARE
  v_refund_id UUID;
BEGIN
  INSERT INTO "00_Razorpay".rzp_refunds (tenant_id, payment_id, razorpay_refund_id, amount, status, notes)
  VALUES (p_tenant_id, p_payment_id, p_razorpay_refund_id, p_amount, COALESCE(p_status, 'pending'), COALESCE(p_notes, '{}'::jsonb))
  ON CONFLICT (razorpay_refund_id) DO UPDATE
  SET status = EXCLUDED.status,
      updated_at = now()
  RETURNING id INTO v_refund_id;

  IF p_status = 'processed' THEN
    -- Only mark as 'refunded' if the total refunded amount covers the full payment amount.
    -- Partial refunds should keep the payment in 'captured' status.
    UPDATE "00_Razorpay".rzp_payments
    SET status = CASE
          WHEN (p.amount <= (
            SELECT COALESCE(SUM(r.amount), 0)
            FROM "00_Razorpay".rzp_refunds r
            WHERE r.payment_id = p_payment_id AND r.status = 'processed'
          )) THEN 'refunded'
          ELSE status
        END,
        updated_at = now()
    FROM "00_Razorpay".rzp_payments p
    WHERE p.id = p_payment_id
      AND "00_Razorpay".rzp_payments.id = p_payment_id;
  END IF;

  RETURN v_refund_id;
END;
$$;

-- ------------------------------------------------------------
-- 10. helper_razorpay_log_webhook_event(...)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Razorpay".helper_razorpay_log_webhook_event(
  p_tenant_id UUID,
  p_event_type TEXT,
  p_payload JSONB
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Razorpay", public
AS $$
DECLARE
  v_id UUID;
BEGIN
  INSERT INTO "00_Razorpay".rzp_webhook_events (tenant_id, event_type, payload)
  VALUES (p_tenant_id, p_event_type, p_payload)
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

-- ============================================================
-- A. MAIN TIER RPCs (main_razorpay_...)
-- Orchestrators: call helper_razorpay_* internally, return data in one go.
-- Each function body = one Postgres transaction = atomic.
-- ============================================================

-- ------------------------------------------------------------
-- 1. main_razorpay_onboard_tenant(...) - service_role only (called from the api edge function)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Razorpay".main_razorpay_onboard_tenant(
  p_tenant_id UUID,
  p_tenant_name TEXT,
  p_phone_numbers TEXT[],
  p_key_id TEXT,
  p_key_secret TEXT,
  p_webhook_secret TEXT,
  p_mode TEXT DEFAULT 'test'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Razorpay", public
AS $$
DECLARE
  v_existing_key_secret_id UUID;
  v_existing_webhook_secret_id UUID;
  v_key_secret_id UUID;
  v_webhook_secret_id UUID;
  v_account_id UUID;
BEGIN
  IF p_tenant_id IS NULL OR p_tenant_name IS NULL OR p_key_id IS NULL OR p_key_secret IS NULL OR p_webhook_secret IS NULL THEN
    RAISE EXCEPTION 'Missing required onboarding fields';
  END IF;

  PERFORM "00_Razorpay".helper_razorpay_upsert_tenant(p_tenant_id, p_tenant_name, p_phone_numbers);

  SELECT vault_secret_id, webhook_vault_secret_id
  INTO v_existing_key_secret_id, v_existing_webhook_secret_id
  FROM "00_Razorpay".razorpay_accounts WHERE tenant_id = p_tenant_id;

  v_key_secret_id := "00_Razorpay".helper_razorpay_store_secret(v_existing_key_secret_id, p_key_secret, 'Razorpay key_secret - ' || p_tenant_name);
  v_webhook_secret_id := "00_Razorpay".helper_razorpay_store_secret(v_existing_webhook_secret_id, p_webhook_secret, 'Razorpay webhook_secret - ' || p_tenant_name);

  v_account_id := "00_Razorpay".helper_razorpay_upsert_account(p_tenant_id, p_key_id, v_key_secret_id, v_webhook_secret_id, p_mode);

  RETURN jsonb_build_object(
    'success', true,
    'tenant_id', p_tenant_id,
    'account_id', v_account_id,
    'key_id', p_key_id,
    'mode', COALESCE(p_mode, 'test')
  );
END;
$$;

-- ------------------------------------------------------------
-- 2. main_razorpay_record_transaction(...) - service_role only (api + webhook edge functions)
--    p_event_type: 'order' | 'payment' | 'refund' - dispatches to the matching helper,
--    always logs the raw payload for audit, returns the result in one JSONB payload.
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Razorpay".main_razorpay_record_transaction(
  p_tenant_id UUID,
  p_event_type TEXT,
  p_data JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Razorpay", public
AS $$
DECLARE
  v_row_id UUID;
  v_result JSONB;
BEGIN
  IF p_event_type = 'order' THEN
    v_row_id := "00_Razorpay".helper_razorpay_upsert_order(
      p_tenant_id,
      p_data->>'razorpay_order_id',
      (p_data->>'amount')::INTEGER,
      COALESCE(p_data->>'currency', 'INR'),
      p_data->>'receipt',
      COALESCE(p_data->>'status', 'created'),
      COALESCE(p_data->'notes', '{}'::jsonb)
    );
    v_result := jsonb_build_object('type', 'order', 'order_id', v_row_id);

  ELSIF p_event_type = 'payment' THEN
    v_row_id := "00_Razorpay".helper_razorpay_upsert_payment(
      p_tenant_id,
      NULLIF(p_data->>'order_id', '')::UUID,
      p_data->>'razorpay_payment_id',
      p_data->>'razorpay_order_id',
      (p_data->>'amount')::INTEGER,
      COALESCE(p_data->>'currency', 'INR'),
      COALESCE(p_data->>'status', 'created'),
      p_data->>'method',
      COALESCE((p_data->>'captured')::BOOLEAN, false),
      NULLIF(p_data->>'fee', '')::INTEGER,
      NULLIF(p_data->>'tax', '')::INTEGER,
      p_data->>'error_code',
      p_data->>'error_description'
    );
    v_result := jsonb_build_object('type', 'payment', 'payment_id', v_row_id);

  ELSIF p_event_type = 'refund' THEN
    v_row_id := "00_Razorpay".helper_razorpay_upsert_refund(
      p_tenant_id,
      (p_data->>'payment_id')::UUID,
      p_data->>'razorpay_refund_id',
      (p_data->>'amount')::INTEGER,
      COALESCE(p_data->>'status', 'pending'),
      COALESCE(p_data->'notes', '{}'::jsonb)
    );
    v_result := jsonb_build_object('type', 'refund', 'refund_id', v_row_id);

  ELSE
    -- Unknown / unhandled Razorpay event types (e.g. settlement.processed, dispute.created).
    -- Do NOT raise an exception here — that would prevent the audit log write below.
    -- Simply record the raw event for audit and return a logged flag.
    v_result := jsonb_build_object('type', p_event_type, 'logged', true);
  END IF;

  PERFORM "00_Razorpay".helper_razorpay_log_webhook_event(p_tenant_id, p_event_type, p_data);

  RETURN jsonb_build_object('success', true) || v_result;
END;
$$;

-- ------------------------------------------------------------
-- 3. main_razorpay_get_transactions(...) - authenticated-safe (frontend dashboard reads)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Razorpay".main_razorpay_get_transactions(
  p_tenant_id UUID,
  p_limit INT DEFAULT 50,
  p_offset INT DEFAULT 0
)
RETURNS TABLE (
  payment_id UUID,
  razorpay_payment_id TEXT,
  razorpay_order_id TEXT,
  amount INTEGER,
  currency TEXT,
  status TEXT,
  method TEXT,
  captured BOOLEAN,
  refunded_amount BIGINT,
  created_at TIMESTAMPTZ
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = "00_Razorpay", public
AS $$
BEGIN
  IF NOT "00_Razorpay".has_tenant_access(p_tenant_id) THEN
    RAISE EXCEPTION 'Unauthorized tenant_id access';
  END IF;

  RETURN QUERY
  SELECT v.payment_id, v.razorpay_payment_id, v.razorpay_order_id, v.amount, v.currency,
         v.status, v.method, v.captured, v.refunded_amount, v.created_at
  FROM "00_Razorpay".view_rzp_transactions v
  WHERE v.tenant_id = p_tenant_id
  ORDER BY v.created_at DESC
  LIMIT p_limit OFFSET p_offset;
END;
$$;

-- ============================================================
-- REVOKE EXECUTION FROM PUBLIC, ANON, AUTHENTICATED
-- Only service_role can execute helper_razorpay_ functions, plus the two
-- money-moving main_razorpay_ functions. main_razorpay_get_transactions is
-- left executable by authenticated (it self-gates via has_tenant_access).
-- ============================================================
REVOKE EXECUTE ON FUNCTION "00_Razorpay".main_razorpay_onboard_tenant(UUID, TEXT, TEXT[], TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION "00_Razorpay".main_razorpay_record_transaction(UUID, TEXT, JSONB) FROM PUBLIC, anon, authenticated;

REVOKE EXECUTE ON FUNCTION "00_Razorpay".helper_razorpay_upsert_tenant(UUID, TEXT, TEXT[]) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION "00_Razorpay".helper_razorpay_store_secret(UUID, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION "00_Razorpay".helper_razorpay_get_secret(UUID) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION "00_Razorpay".helper_razorpay_upsert_account(UUID, TEXT, UUID, UUID, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION "00_Razorpay".helper_razorpay_get_account_by_key(TEXT) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION "00_Razorpay".helper_razorpay_get_account_by_tenant(UUID) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION "00_Razorpay".helper_razorpay_upsert_order(UUID, TEXT, INTEGER, TEXT, TEXT, TEXT, JSONB) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION "00_Razorpay".helper_razorpay_upsert_payment(UUID, UUID, TEXT, TEXT, INTEGER, TEXT, TEXT, TEXT, BOOLEAN, INTEGER, INTEGER, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION "00_Razorpay".helper_razorpay_upsert_refund(UUID, UUID, TEXT, INTEGER, TEXT, JSONB) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION "00_Razorpay".helper_razorpay_log_webhook_event(UUID, TEXT, JSONB) FROM PUBLIC, anon, authenticated;
