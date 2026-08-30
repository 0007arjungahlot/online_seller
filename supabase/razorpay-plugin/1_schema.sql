-- =============================================================================
-- FILE 1: 1_schema.sql
-- Razorpay Plugin — Schema Definition
-- Schema: "00_Razorpay"
-- =============================================================================
-- IMPORTANT: All tables, views, indexes, RLS policies, and grants are inside
-- the "00_Razorpay" schema. Nothing in public.
--
-- Single currency: INR only. All amounts are integers in paise.
-- Every table has RLS enabled. No direct INSERT/UPDATE/DELETE for anon/authenticated.
-- All writes go through SECURITY DEFINER RPC functions.
-- Secrets are never stored directly — only Vault pointer UUIDs are stored.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Create schema
-- ---------------------------------------------------------------------------
CREATE SCHEMA IF NOT EXISTS "00_Razorpay";

-- ---------------------------------------------------------------------------
-- Helper: generic updated_at trigger function
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Razorpay".set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Razorpay", pg_temp
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- =============================================================================
-- SECTION 1.1 — Tables (created in FK-dependency order)
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. tenants
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "00_Razorpay".tenants (
  id                        uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  name                      text        NOT NULL,
  phone_number              text,                        -- for looking up tenant by linked number
  last_sync                 timestamptz,                 -- timestamp of last successful transaction sync
  consecutive_sync_failures int         NOT NULL DEFAULT 0, -- sync failure streak tracker
  created_at                timestamptz NOT NULL DEFAULT now(),
  updated_at                timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_tenants_updated_at
  BEFORE UPDATE ON "00_Razorpay".tenants
  FOR EACH ROW EXECUTE FUNCTION "00_Razorpay".set_updated_at();

-- ---------------------------------------------------------------------------
-- 2. accounts
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "00_Razorpay".accounts (
  id                      uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id               uuid        NOT NULL REFERENCES "00_Razorpay".tenants(id),
  public_key              text        NOT NULL,
  -- secret_key_vault_id: pointer into Supabase Vault — NEVER the raw secret
  secret_key_vault_id     uuid,
  -- webhook_secret_vault_id: pointer into Supabase Vault — NEVER the raw secret
  webhook_secret_vault_id uuid,
  mode                    text        NOT NULL CHECK (mode IN ('test', 'live')),
  status                  text        NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'disabled')),
  created_at              timestamptz NOT NULL DEFAULT now(),
  updated_at              timestamptz NOT NULL DEFAULT now(),
  -- BUG-3 FIX: Prevents duplicate account rows on re-onboarding with the same public_key.
  -- ON CONFLICT in save_or_update_account now uses this constraint, not the useless (id) conflict.
  CONSTRAINT uq_accounts_tenant_public_key UNIQUE (tenant_id, public_key)
);

-- Idempotent migration for existing deployments (safe to re-run)
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conname = 'uq_accounts_tenant_public_key'
       AND conrelid = '"00_Razorpay".accounts'::regclass
  ) THEN
    ALTER TABLE "00_Razorpay".accounts
      ADD CONSTRAINT uq_accounts_tenant_public_key UNIQUE (tenant_id, public_key);
  END IF;
END $$;

CREATE TRIGGER trg_accounts_updated_at
  BEFORE UPDATE ON "00_Razorpay".accounts
  FOR EACH ROW EXECUTE FUNCTION "00_Razorpay".set_updated_at();

-- ---------------------------------------------------------------------------
-- 3. orders
-- ---------------------------------------------------------------------------
-- DATA RETENTION (§1.6):
--   Core financial records: retained indefinitely — no automatic deletion.
--   customer_phone_encrypted / session_device_id_encrypted: retained 5 years,
--   then anonymized via anonymize_stale_customer_data() RPC, unless a new
--   transaction from that phone number arrives first (resets the window).
--   An erasure request overrides this and deletes immediately via
--   erase_customer_data() RPC.
--
-- ENCRYPTION (§1.5):
--   customer_phone_encrypted and session_device_id_encrypted are encrypted
--   BEFORE write (using pgsodium/pgcrypto helpers in the RPC layer) and
--   only decrypted inside specific helper functions (duplicate-check, display).
--   There is NO plaintext customer_phone column anywhere in this schema.
CREATE TABLE IF NOT EXISTS "00_Razorpay".orders (
  id                            uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id                     uuid        NOT NULL REFERENCES "00_Razorpay".tenants(id),
  razorpay_order_id             text        NOT NULL UNIQUE,
  idempotency_key               text        NOT NULL UNIQUE,
  -- Encrypted before write (pgsodium secretbox, random nonce prepended); decrypted only inside helper functions.
  customer_phone_encrypted      bytea       NOT NULL,
  -- HMAC-SHA256 of plaintext phone (Option A encryption architecture).
  -- Deterministic: same phone → same HMAC. Safe for WHERE equality queries,
  -- indexes, duplicate-check, and erasure. Uses a separate Vault key from secretbox.
  -- Vault key name: razorpay_phone_hmac_key
  customer_phone_hmac           bytea,
  -- Encrypted before write; used as supporting signal in duplicate-check only.
  session_device_id_encrypted   bytea,
  -- Amount in paise (smallest INR unit). Must be positive.
  amount                        bigint      NOT NULL CHECK (amount > 0),
  currency                      text        NOT NULL DEFAULT 'INR' CHECK (currency = 'INR'),
  receipt                       text,
  status                        text        NOT NULL CHECK (status IN ('created', 'attempted', 'paid')),
  notes                         jsonb,
  created_at                    timestamptz NOT NULL DEFAULT now(),
  updated_at                    timestamptz NOT NULL DEFAULT now()
);

-- Idempotent migration for existing deployments
ALTER TABLE "00_Razorpay".orders
  ADD COLUMN IF NOT EXISTS customer_phone_hmac bytea;

CREATE TRIGGER trg_orders_updated_at
  BEFORE UPDATE ON "00_Razorpay".orders
  FOR EACH ROW EXECUTE FUNCTION "00_Razorpay".set_updated_at();

-- ---------------------------------------------------------------------------
-- 4. subscriptions (declared before payments so payments can FK into it)
-- ---------------------------------------------------------------------------
-- DATA RETENTION (§1.6):
--   Core financial records: retained indefinitely — no automatic deletion.
--   customer_phone_encrypted: retained 5 years then anonymized, same rules
--   as orders.customer_phone_encrypted above.
CREATE TABLE IF NOT EXISTS "00_Razorpay".subscriptions (
  id                            uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id                     uuid        NOT NULL REFERENCES "00_Razorpay".tenants(id),
  razorpay_subscription_id      text        NOT NULL UNIQUE,
  razorpay_plan_id              text        NOT NULL,
  -- Encrypted before write (pgsodium secretbox, random nonce prepended); decrypted only inside helper functions.
  customer_phone_encrypted      bytea       NOT NULL,
  -- HMAC-SHA256 of plaintext phone — same Option A pattern as orders.customer_phone_hmac.
  customer_phone_hmac           bytea,
  status                        text        NOT NULL CHECK (status IN (
                                              'created', 'authenticated', 'active',
                                              'paused', 'halted', 'cancelled',
                                              'completed', 'expired')),
  current_cycle                 int,
  -- null = open-ended subscription
  total_cycles                  int,
  notes                         jsonb,
  created_at                    timestamptz NOT NULL DEFAULT now(),
  updated_at                    timestamptz NOT NULL DEFAULT now()
);

-- Idempotent migration for existing deployments
ALTER TABLE "00_Razorpay".subscriptions
  ADD COLUMN IF NOT EXISTS customer_phone_hmac bytea;

CREATE TRIGGER trg_subscriptions_updated_at
  BEFORE UPDATE ON "00_Razorpay".subscriptions
  FOR EACH ROW EXECUTE FUNCTION "00_Razorpay".set_updated_at();

-- ---------------------------------------------------------------------------
-- 5. payments
-- ---------------------------------------------------------------------------
-- DATA RETENTION (§1.6): Core financial records — retained indefinitely.
CREATE TABLE IF NOT EXISTS "00_Razorpay".payments (
  id                    uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id             uuid        NOT NULL REFERENCES "00_Razorpay".tenants(id),
  -- Exactly one of order_id / subscription_id must be non-null (never both, never neither).
  order_id              uuid        REFERENCES "00_Razorpay".orders(id),
  subscription_id       uuid        REFERENCES "00_Razorpay".subscriptions(id),
  razorpay_payment_id   text        NOT NULL UNIQUE,
  -- Amount in paise.
  amount                bigint      NOT NULL,
  currency              text        NOT NULL DEFAULT 'INR' CHECK (currency = 'INR'),
  status                text        NOT NULL CHECK (status IN (
                                      'created', 'authorized', 'captured',
                                      'refunded', 'disputed', 'failed')),
  method                text,
  captured              boolean     NOT NULL DEFAULT false,
  -- fee and tax in paise; may be null before capture confirmation.
  fee                   bigint,
  tax                   bigint,
  error_code            text,
  error_message         text,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now(),
  -- At most one of order_id / subscription_id can be non-null (both null = unlinked/orphan payment).
  CONSTRAINT chk_payments_one_or_no_parent
    CHECK (NOT (order_id IS NOT NULL AND subscription_id IS NOT NULL))
);

CREATE TRIGGER trg_payments_updated_at
  BEFORE UPDATE ON "00_Razorpay".payments
  FOR EACH ROW EXECUTE FUNCTION "00_Razorpay".set_updated_at();

-- ---------------------------------------------------------------------------
-- 6. refunds
-- ---------------------------------------------------------------------------
-- DATA RETENTION (§1.6): Core financial records — retained indefinitely.
--
-- NOTE ON OVER-REFUND GUARD:
--   A table-level CHECK cannot safely enforce "sum of refunds <= captured amount"
--   under concurrent transactions (two concurrent inserts can both read the same
--   sum and both pass). That check is performed inside record_transaction() RPC
--   using SELECT ... FOR UPDATE on the parent payment row, making it atomic.
--   This comment documents that design decision intentionally.
CREATE TABLE IF NOT EXISTS "00_Razorpay".refunds (
  id                    uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id             uuid        NOT NULL REFERENCES "00_Razorpay".tenants(id),
  payment_id            uuid        NOT NULL REFERENCES "00_Razorpay".payments(id),
  razorpay_refund_id    text        NOT NULL UNIQUE,
  idempotency_key       text        NOT NULL UNIQUE,
  -- Amount in paise. Must be positive.
  amount                bigint      NOT NULL CHECK (amount > 0),
  status                text        NOT NULL CHECK (status IN ('pending', 'processed', 'failed')),
  notes                 jsonb,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_refunds_updated_at
  BEFORE UPDATE ON "00_Razorpay".refunds
  FOR EACH ROW EXECUTE FUNCTION "00_Razorpay".set_updated_at();

-- ---------------------------------------------------------------------------
-- 7. disputes
-- ---------------------------------------------------------------------------
-- DATA RETENTION (§1.6): Core financial records — retained indefinitely.
CREATE TABLE IF NOT EXISTS "00_Razorpay".disputes (
  id                    uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id             uuid        NOT NULL REFERENCES "00_Razorpay".tenants(id),
  payment_id            uuid        NOT NULL REFERENCES "00_Razorpay".payments(id),
  razorpay_dispute_id   text        NOT NULL UNIQUE,
  -- Amount in paise.
  amount                bigint      NOT NULL,
  reason                text,
  status                text        NOT NULL CHECK (status IN ('open', 'under_review', 'won', 'lost')),
  notes                 jsonb,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_disputes_updated_at
  BEFORE UPDATE ON "00_Razorpay".disputes
  FOR EACH ROW EXECUTE FUNCTION "00_Razorpay".set_updated_at();

-- ---------------------------------------------------------------------------
-- 8. webhook_log
-- ---------------------------------------------------------------------------
-- This table is append-only — no updated_at column.
--
-- DEDUP GUARANTEE: The real deduplication guarantee is the UNIQUE constraint on
-- razorpay_event_id. The application-level check (has_webhook_event_been_recorded)
-- is defense-in-depth only. Two near-simultaneous webhook deliveries of the same
-- event ID will both be stopped by the unique constraint even if they race past
-- the application check.
--
-- DATA RETENTION (§1.6):
--   webhook_log.payload: retained 1 year, then deleted/stripped to audit-relevant
--   fields only. Enacted by purge_expired_webhook_payloads() RPC, invoked by a
--   host-app-owned scheduled job. This file only defines the RPC (in 2_rpc.sql),
--   not the scheduler.
--
-- NOTE ON JURISDICTION:
--   The 1-year webhook-payload and 5-year phone/session retention periods are
--   this plugin's stated defaults, not a legal determination. The host app MUST
--   confirm these against its own jurisdiction (plugin targets India/DPDP Act
--   expectations) before treating them as final.
CREATE TABLE IF NOT EXISTS "00_Razorpay".webhook_log (
  id                    uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  -- nullable: event may arrive before tenant is identifiable
  tenant_id             uuid        REFERENCES "00_Razorpay".tenants(id),
  -- UNIQUE constraint is the real dedup guarantee (see note above)
  razorpay_event_id     text        NOT NULL UNIQUE,
  event_type            text        NOT NULL,
  payload               jsonb       NOT NULL,
  -- append-only; no updated_at
  created_at            timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 9. plugin_version  (§15 — single-row marker table)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "00_Razorpay".plugin_version (
  version     text        NOT NULL,
  updated_at  timestamptz NOT NULL DEFAULT now()
);

-- Seed the version row (upsert-safe: only insert if table is empty)
INSERT INTO "00_Razorpay".plugin_version (version)
SELECT '1.0.0'
WHERE NOT EXISTS (SELECT 1 FROM "00_Razorpay".plugin_version);

-- =============================================================================
-- SECTION 1.2 — Indexes
-- =============================================================================

-- accounts
CREATE INDEX IF NOT EXISTS idx_accounts_tenant_id      ON "00_Razorpay".accounts (tenant_id);
CREATE INDEX IF NOT EXISTS idx_accounts_public_key     ON "00_Razorpay".accounts (public_key);
CREATE INDEX IF NOT EXISTS idx_accounts_status         ON "00_Razorpay".accounts (status);

-- orders
CREATE INDEX IF NOT EXISTS idx_orders_tenant_id        ON "00_Razorpay".orders (tenant_id);
CREATE INDEX IF NOT EXISTS idx_orders_status           ON "00_Razorpay".orders (status);
-- Composite index for 30-second duplicate-check lookup (§2.1 check_duplicate_attempt)
CREATE INDEX IF NOT EXISTS idx_orders_dup_check
  ON "00_Razorpay".orders (tenant_id, customer_phone_encrypted, session_device_id_encrypted, amount, currency, created_at);

-- payments
CREATE INDEX IF NOT EXISTS idx_payments_tenant_id      ON "00_Razorpay".payments (tenant_id);
CREATE INDEX IF NOT EXISTS idx_payments_order_id       ON "00_Razorpay".payments (order_id);
CREATE INDEX IF NOT EXISTS idx_payments_subscription_id ON "00_Razorpay".payments (subscription_id);
CREATE INDEX IF NOT EXISTS idx_payments_status         ON "00_Razorpay".payments (status);

-- refunds
CREATE INDEX IF NOT EXISTS idx_refunds_tenant_id       ON "00_Razorpay".refunds (tenant_id);
CREATE INDEX IF NOT EXISTS idx_refunds_payment_id      ON "00_Razorpay".refunds (payment_id);
CREATE INDEX IF NOT EXISTS idx_refunds_status          ON "00_Razorpay".refunds (status);

-- disputes
CREATE INDEX IF NOT EXISTS idx_disputes_tenant_id      ON "00_Razorpay".disputes (tenant_id);
CREATE INDEX IF NOT EXISTS idx_disputes_payment_id     ON "00_Razorpay".disputes (payment_id);
CREATE INDEX IF NOT EXISTS idx_disputes_status         ON "00_Razorpay".disputes (status);

-- subscriptions
CREATE INDEX IF NOT EXISTS idx_subscriptions_tenant_id ON "00_Razorpay".subscriptions (tenant_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_status    ON "00_Razorpay".subscriptions (status);

-- Phone HMAC indexes (Option A) — fast equality for duplicate-check, erasure, anonymization
CREATE INDEX IF NOT EXISTS idx_orders_phone_hmac
  ON "00_Razorpay".orders (tenant_id, customer_phone_hmac)
  WHERE customer_phone_hmac IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_subscriptions_phone_hmac
  ON "00_Razorpay".subscriptions (tenant_id, customer_phone_hmac)
  WHERE customer_phone_hmac IS NOT NULL;

-- webhook_log
-- razorpay_event_id already has a unique index from the UNIQUE constraint.
-- Confirm explicitly:
CREATE UNIQUE INDEX IF NOT EXISTS idx_webhook_log_event_id
  ON "00_Razorpay".webhook_log (razorpay_event_id);
CREATE INDEX IF NOT EXISTS idx_webhook_log_tenant_id   ON "00_Razorpay".webhook_log (tenant_id);
CREATE INDEX IF NOT EXISTS idx_webhook_log_created_at  ON "00_Razorpay".webhook_log (created_at);

-- =============================================================================
-- SECTION 1.3 — Views (read-only, inside 00_Razorpay)
-- =============================================================================

-- ---------------------------------------------------------------------------
-- v_combined_transactions — unified feed per tenant
-- ---------------------------------------------------------------------------
CREATE OR REPLACE VIEW "00_Razorpay".v_combined_transactions AS
  -- Orders
  SELECT
    'order'           AS record_type,
    o.id,
    o.tenant_id,
    o.razorpay_order_id   AS razorpay_id,
    NULL::text            AS razorpay_payment_id,
    NULL::text            AS razorpay_refund_id,
    NULL::text            AS razorpay_dispute_id,
    NULL::text            AS razorpay_subscription_id,
    o.amount,
    o.currency,
    o.status,
    o.receipt,
    o.notes,
    NULL::boolean         AS captured,
    NULL::bigint          AS fee,
    NULL::bigint          AS tax,
    NULL::text            AS method,
    NULL::text            AS error_code,
    NULL::text            AS error_message,
    NULL::text            AS reason,
    o.created_at,
    o.updated_at
  FROM "00_Razorpay".orders o

UNION ALL

  -- Payments
  SELECT
    'payment'             AS record_type,
    p.id,
    p.tenant_id,
    NULL::text            AS razorpay_id,
    p.razorpay_payment_id,
    NULL::text            AS razorpay_refund_id,
    NULL::text            AS razorpay_dispute_id,
    NULL::text            AS razorpay_subscription_id,
    p.amount,
    p.currency,
    p.status,
    NULL::text            AS receipt,
    NULL::jsonb           AS notes,
    p.captured,
    p.fee,
    p.tax,
    p.method,
    p.error_code,
    p.error_message,
    NULL::text            AS reason,
    p.created_at,
    p.updated_at
  FROM "00_Razorpay".payments p

UNION ALL

  -- Refunds
  SELECT
    'refund'              AS record_type,
    r.id,
    r.tenant_id,
    NULL::text            AS razorpay_id,
    NULL::text            AS razorpay_payment_id,
    r.razorpay_refund_id,
    NULL::text            AS razorpay_dispute_id,
    NULL::text            AS razorpay_subscription_id,
    r.amount,
    'INR'::text           AS currency,
    r.status,
    NULL::text            AS receipt,
    r.notes,
    NULL::boolean         AS captured,
    NULL::bigint          AS fee,
    NULL::bigint          AS tax,
    NULL::text            AS method,
    NULL::text            AS error_code,
    NULL::text            AS error_message,
    NULL::text            AS reason,
    r.created_at,
    r.updated_at
  FROM "00_Razorpay".refunds r

UNION ALL

  -- Disputes
  SELECT
    'dispute'             AS record_type,
    d.id,
    d.tenant_id,
    NULL::text            AS razorpay_id,
    NULL::text            AS razorpay_payment_id,
    NULL::text            AS razorpay_refund_id,
    d.razorpay_dispute_id,
    NULL::text            AS razorpay_subscription_id,
    d.amount,
    'INR'::text           AS currency,
    d.status,
    NULL::text            AS receipt,
    d.notes,
    NULL::boolean         AS captured,
    NULL::bigint          AS fee,
    NULL::bigint          AS tax,
    NULL::text            AS method,
    NULL::text            AS error_code,
    NULL::text            AS error_message,
    d.reason,
    d.created_at,
    d.updated_at
  FROM "00_Razorpay".disputes d

UNION ALL

  -- Subscriptions
  SELECT
    'subscription'        AS record_type,
    s.id,
    s.tenant_id,
    s.razorpay_subscription_id AS razorpay_id,
    NULL::text            AS razorpay_payment_id,
    NULL::text            AS razorpay_refund_id,
    NULL::text            AS razorpay_dispute_id,
    s.razorpay_subscription_id,
    NULL::bigint          AS amount,
    'INR'::text           AS currency,
    s.status,
    NULL::text            AS receipt,
    s.notes,
    NULL::boolean         AS captured,
    NULL::bigint          AS fee,
    NULL::bigint          AS tax,
    NULL::text            AS method,
    NULL::text            AS error_code,
    NULL::text            AS error_message,
    NULL::text            AS reason,
    s.created_at,
    s.updated_at
  FROM "00_Razorpay".subscriptions s;

-- ---------------------------------------------------------------------------
-- v_safe_account_info — public-safe view of accounts (no vault pointers)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE VIEW "00_Razorpay".v_safe_account_info AS
  SELECT
    tenant_id,
    public_key,
    mode,
    status
  FROM "00_Razorpay".accounts;

-- =============================================================================
-- SECTION 1.4 — Row-Level Security Policies
-- =============================================================================
-- Integration point: The host app's JWT must include a 'tenant_id' claim.
-- This plugin reads it via: auth.jwt() ->> 'tenant_id'
-- The host app is responsible for populating this claim in user JWTs.
-- =============================================================================

-- tenants
ALTER TABLE "00_Razorpay".tenants ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenants_tenant_isolation ON "00_Razorpay".tenants
  FOR ALL
  USING (id::text = (auth.jwt() ->> 'tenant_id'));

-- accounts — NO direct access policies for anon/authenticated.
-- All access is through SECURITY DEFINER functions only.
ALTER TABLE "00_Razorpay".accounts ENABLE ROW LEVEL SECURITY;
-- (No policies added — effectively blocks all direct access from anon/authenticated)

-- orders
ALTER TABLE "00_Razorpay".orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY orders_tenant_isolation ON "00_Razorpay".orders
  FOR ALL
  USING (tenant_id::text = (auth.jwt() ->> 'tenant_id'));

-- payments
ALTER TABLE "00_Razorpay".payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY payments_tenant_isolation ON "00_Razorpay".payments
  FOR ALL
  USING (tenant_id::text = (auth.jwt() ->> 'tenant_id'));

-- refunds
ALTER TABLE "00_Razorpay".refunds ENABLE ROW LEVEL SECURITY;
CREATE POLICY refunds_tenant_isolation ON "00_Razorpay".refunds
  FOR ALL
  USING (tenant_id::text = (auth.jwt() ->> 'tenant_id'));

-- disputes
ALTER TABLE "00_Razorpay".disputes ENABLE ROW LEVEL SECURITY;
CREATE POLICY disputes_tenant_isolation ON "00_Razorpay".disputes
  FOR ALL
  USING (tenant_id::text = (auth.jwt() ->> 'tenant_id'));

-- subscriptions
ALTER TABLE "00_Razorpay".subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY subscriptions_tenant_isolation ON "00_Razorpay".subscriptions
  FOR ALL
  USING (tenant_id::text = (auth.jwt() ->> 'tenant_id'));

-- webhook_log — NO policies for anon/authenticated (internal only).
ALTER TABLE "00_Razorpay".webhook_log ENABLE ROW LEVEL SECURITY;
-- (No policies added)

-- plugin_version — read-only for authenticated; no writes from anon/authenticated.
ALTER TABLE "00_Razorpay".plugin_version ENABLE ROW LEVEL SECURITY;
CREATE POLICY plugin_version_read_authenticated ON "00_Razorpay".plugin_version
  FOR SELECT
  TO authenticated
  USING (true);

-- =============================================================================
-- SECTION 1.5 — Column-Level Encryption (Documentation + Stubs)
-- =============================================================================
-- The columns customer_phone_encrypted and session_device_id_encrypted on the
-- orders and subscriptions tables are ALWAYS encrypted before being written.
-- The encryption/decryption is performed inside specific helper functions:
--   - encrypt_phone(p_phone text) → bytea   (used before INSERT in save_or_update_order/subscription)
--   - decrypt_phone(p_enc bytea) → text     (used inside check_duplicate_attempt only)
--
-- Using pgsodium (available in Supabase): secretbox with a key stored in Vault.
-- The raw phone/session strings NEVER appear in any table column, log, or error message.
--
-- Stubs — replace with real pgsodium calls using a key from Vault:

CREATE OR REPLACE FUNCTION "00_Razorpay".encrypt_phone(p_plaintext text)
RETURNS bytea
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Razorpay", pg_temp
AS $$
DECLARE
  v_key   bytea;
  v_nonce bytea;
BEGIN
  -- BUG-1 + BUG-5 FIX: Real pgsodium secretbox encryption.
  -- NULL guard: cancel_subscription and webhook flows pass NULL phone.
  IF p_plaintext IS NULL THEN
    RETURN NULL;
  END IF;

  -- Fetch secretbox key from Vault.
  -- PREREQUISITE: create this key in Vault before running any tenant onboarding.
  --   INSERT INTO vault.secrets (name, secret) VALUES ('razorpay_phone_encryption_key', gen_random_bytes(32)::text);
  v_key := vault.decrypted_secret('razorpay_phone_encryption_key')::bytea;

  -- Generate a fresh random nonce for each call (non-deterministic per-write).
  v_nonce := pgsodium.crypto_secretbox_noncegen();

  -- Format stored: [24-byte nonce] || [secretbox ciphertext]
  -- The nonce is needed for decryption and is safe to store alongside the ciphertext.
  RETURN v_nonce || pgsodium.crypto_secretbox(p_plaintext::bytea, v_nonce, v_key);
END;
$$;

CREATE OR REPLACE FUNCTION "00_Razorpay".decrypt_phone(p_ciphertext bytea)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Razorpay", pg_temp
AS $$
DECLARE
  v_key   bytea;
  v_nonce bytea;
  v_ct    bytea;
BEGIN
  IF p_ciphertext IS NULL THEN
    RETURN NULL;
  END IF;

  v_key := vault.decrypted_secret('razorpay_phone_encryption_key')::bytea;

  -- Extract the prepended 24-byte nonce, then the actual ciphertext.
  v_nonce := substring(p_ciphertext FROM 1 FOR 24);
  v_ct    := substring(p_ciphertext FROM 25);

  RETURN convert_from(
    pgsodium.crypto_secretbox_open(v_ct, v_nonce, v_key),
    'UTF8'
  );
END;
$$;

-- ---------------------------------------------------------------------------
-- hmac_phone — deterministic HMAC of phone number for equality-safe lookups.
-- ---------------------------------------------------------------------------
-- Option A design: secretbox (encrypt_phone) for privacy, HMAC (hmac_phone)
-- for deterministic equality. Uses a SEPARATE Vault key so a key compromise
-- of one does not affect the other.
--
-- Used by: check_duplicate_attempt, erase_customer_data, anonymize_stale_customer_data
-- NEVER used to reconstruct the plaintext — use decrypt_phone for that.
--
-- PREREQUISITE: create this key in Vault before running any tenant onboarding:
--   INSERT INTO vault.secrets (name, secret) VALUES ('razorpay_phone_hmac_key', gen_random_bytes(32)::text);
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Razorpay".hmac_phone(p_plaintext text)
RETURNS bytea
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Razorpay", pg_temp
AS $$
DECLARE
  v_key bytea;
BEGIN
  IF p_plaintext IS NULL THEN
    RETURN NULL;
  END IF;

  -- Fetch the HMAC key from Vault (separate from the secretbox key).
  v_key := vault.decrypted_secret('razorpay_phone_hmac_key')::bytea;

  -- pgsodium.crypto_auth = HMAC-SHA512256 (32 bytes, deterministic).
  -- Same plaintext + same key = same output every call.
  RETURN pgsodium.crypto_auth(p_plaintext::bytea, v_key);
END;
$$;

-- =============================================================================
-- SECTION 1.6 — Data Retention (documented as SQL comments above each table)
-- See the comments directly above each table definition above.
-- Summary:
--   orders, payments, refunds, disputes, subscriptions: indefinite retention
--   webhook_log.payload: 1 year → purge_expired_webhook_payloads() RPC
--   customer_phone_encrypted / session_device_id_encrypted: 5 years →
--     anonymize_stale_customer_data() RPC (reset-on-new-transaction; immediate
--     erasure via erase_customer_data() on verified request)
-- Schedulers are host-app-owned; this plugin only defines the RPCs.
-- These are the plugin's stated defaults — not a legal determination.
-- Host app MUST confirm against its own jurisdiction (India/DPDP Act).
-- =============================================================================

-- =============================================================================
-- SECTION 1.7 — Grants
-- =============================================================================

-- Revoke all default privileges
REVOKE ALL ON ALL TABLES    IN SCHEMA "00_Razorpay" FROM PUBLIC;
REVOKE ALL ON ALL TABLES    IN SCHEMA "00_Razorpay" FROM anon;
REVOKE ALL ON ALL TABLES    IN SCHEMA "00_Razorpay" FROM authenticated;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA "00_Razorpay" FROM PUBLIC;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA "00_Razorpay" FROM anon;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA "00_Razorpay" FROM authenticated;

-- Grant schema USAGE so roles can resolve RPCs
GRANT USAGE ON SCHEMA "00_Razorpay" TO anon;
GRANT USAGE ON SCHEMA "00_Razorpay" TO authenticated;
GRANT USAGE ON SCHEMA "00_Razorpay" TO service_role;

-- Views: grant SELECT only to service_role (used inside controlled SECURITY DEFINER functions)
-- anon/authenticated access these views indirectly through RPCs, never directly.
GRANT SELECT ON "00_Razorpay".v_combined_transactions TO service_role;
GRANT SELECT ON "00_Razorpay".v_safe_account_info     TO service_role;

-- plugin_version: allow authenticated to read (informational)
GRANT SELECT ON "00_Razorpay".plugin_version TO authenticated;
