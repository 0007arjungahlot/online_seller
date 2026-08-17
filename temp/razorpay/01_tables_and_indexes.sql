-- ============================================================
-- 01_tables_and_indexes.sql
-- Subsystem: Standalone Multi-Tenant / Single-Tenant Razorpay Plugin
-- Target Schema: "00_Razorpay"
-- Reusable across any SaaS project (multi-tenant) or a single app
-- (single-tenant = plugin provisioned with exactly one tenant row).
-- ============================================================

-- ------------------------------------------------------------
-- 1. Create Schema
-- ------------------------------------------------------------
CREATE SCHEMA IF NOT EXISTS "00_Razorpay";

-- ------------------------------------------------------------
-- 2. Create Tables in "00_Razorpay" Schema
-- ------------------------------------------------------------

-- Table 1: razorpay_tenants (links a SaaS tenant to its contact phone numbers)
CREATE TABLE IF NOT EXISTS "00_Razorpay".razorpay_tenants (
  tenant_id      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_name    TEXT NOT NULL,
  phone_numbers  TEXT[] NOT NULL DEFAULT '{}',   -- one tenant can have multiple linked numbers
  created_at     TIMESTAMPTZ DEFAULT now(),
  updated_at     TIMESTAMPTZ DEFAULT now()
);
-- Single-tenant mode: create exactly one row here (fixed tenant_id) and skip multi-tenant JWT claims.

-- Table 2: razorpay_accounts (Razorpay API credentials, one active account per tenant)
CREATE TABLE IF NOT EXISTS "00_Razorpay".razorpay_accounts (
  id                        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id                 UUID NOT NULL REFERENCES "00_Razorpay".razorpay_tenants(tenant_id) ON DELETE CASCADE,
  key_id                    TEXT NOT NULL,             -- Razorpay public key_id (rzp_test_xxx / rzp_live_xxx)
  vault_secret_id           UUID,                       -- Pointer to key_secret in Supabase Vault (never store raw secret)
  webhook_vault_secret_id   UUID,                       -- Pointer to webhook signing secret in Supabase Vault
  mode                      TEXT NOT NULL DEFAULT 'test' CHECK (mode IN ('test', 'live')),
  status                    TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'disabled')),
  created_at                TIMESTAMPTZ DEFAULT now(),
  updated_at                TIMESTAMPTZ DEFAULT now(),
  UNIQUE (tenant_id)
);

-- Table 3: rzp_orders (Razorpay Order objects - created before checkout)
CREATE TABLE IF NOT EXISTS "00_Razorpay".rzp_orders (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id         UUID NOT NULL REFERENCES "00_Razorpay".razorpay_tenants(tenant_id) ON DELETE CASCADE,
  razorpay_order_id TEXT NOT NULL UNIQUE,               -- order_xxxxx
  amount            INTEGER NOT NULL CHECK (amount > 0), -- smallest currency unit (paise for INR)
  currency          TEXT NOT NULL DEFAULT 'INR',
  receipt           TEXT,
  status            TEXT NOT NULL DEFAULT 'created' CHECK (status IN ('created', 'attempted', 'paid')),
  notes             JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at        TIMESTAMPTZ DEFAULT now(),
  updated_at        TIMESTAMPTZ DEFAULT now()
);

-- Table 4: rzp_payments (Payment records - source of truth for transactions, NO customer PII)
CREATE TABLE IF NOT EXISTS "00_Razorpay".rzp_payments (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id           UUID NOT NULL REFERENCES "00_Razorpay".razorpay_tenants(tenant_id) ON DELETE CASCADE,
  order_id            UUID REFERENCES "00_Razorpay".rzp_orders(id) ON DELETE SET NULL,
  razorpay_payment_id TEXT NOT NULL UNIQUE,             -- pay_xxxxx
  razorpay_order_id   TEXT,
  amount              INTEGER NOT NULL CHECK (amount > 0),
  currency            TEXT NOT NULL DEFAULT 'INR',
  status              TEXT NOT NULL CHECK (status IN ('created', 'authorized', 'captured', 'refunded', 'failed')),
  method              TEXT,                              -- card / upi / netbanking / wallet / emi
  captured            BOOLEAN NOT NULL DEFAULT false,
  fee                 INTEGER,
  tax                 INTEGER,
  error_code          TEXT,
  error_description   TEXT,
  created_at          TIMESTAMPTZ DEFAULT now(),
  updated_at          TIMESTAMPTZ DEFAULT now()
);

-- Table 5: rzp_refunds
CREATE TABLE IF NOT EXISTS "00_Razorpay".rzp_refunds (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id          UUID NOT NULL REFERENCES "00_Razorpay".razorpay_tenants(tenant_id) ON DELETE CASCADE,
  payment_id         UUID NOT NULL REFERENCES "00_Razorpay".rzp_payments(id) ON DELETE CASCADE,
  razorpay_refund_id TEXT NOT NULL UNIQUE,               -- rfnd_xxxxx
  amount             INTEGER NOT NULL CHECK (amount > 0),
  status             TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processed', 'failed')),
  notes              JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at         TIMESTAMPTZ DEFAULT now(),
  updated_at         TIMESTAMPTZ DEFAULT now()
);

-- Table 6: rzp_webhook_events (Raw audit log for Razorpay webhooks)
CREATE TABLE IF NOT EXISTS "00_Razorpay".rzp_webhook_events (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id   UUID,
  event_type  TEXT NOT NULL,                             -- 'order' | 'payment' | 'refund' | raw Razorpay event name
  payload     JSONB NOT NULL DEFAULT '{}'::jsonb,
  processed   BOOLEAN DEFAULT true,
  created_at  TIMESTAMPTZ DEFAULT now()
);

-- ------------------------------------------------------------
-- 3. Indexes
-- ------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_rt_phone_numbers ON "00_Razorpay".razorpay_tenants USING GIN (phone_numbers);

CREATE INDEX IF NOT EXISTS idx_ra_tenant ON "00_Razorpay".razorpay_accounts(tenant_id);
CREATE INDEX IF NOT EXISTS idx_ra_key_id ON "00_Razorpay".razorpay_accounts(key_id);

CREATE INDEX IF NOT EXISTS idx_orders_tenant ON "00_Razorpay".rzp_orders(tenant_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON "00_Razorpay".rzp_orders(tenant_id, status);

CREATE INDEX IF NOT EXISTS idx_payments_tenant ON "00_Razorpay".rzp_payments(tenant_id);
CREATE INDEX IF NOT EXISTS idx_payments_order ON "00_Razorpay".rzp_payments(order_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON "00_Razorpay".rzp_payments(tenant_id, status);

CREATE INDEX IF NOT EXISTS idx_refunds_tenant ON "00_Razorpay".rzp_refunds(tenant_id);
CREATE INDEX IF NOT EXISTS idx_refunds_payment ON "00_Razorpay".rzp_refunds(payment_id);

CREATE INDEX IF NOT EXISTS idx_webhook_tenant ON "00_Razorpay".rzp_webhook_events(tenant_id);
CREATE INDEX IF NOT EXISTS idx_webhook_event_type ON "00_Razorpay".rzp_webhook_events(event_type);

-- ------------------------------------------------------------
-- 4. Views (DRY reusable read shapes - queried internally by RPCs,
--    NOT granted directly to anon/authenticated to keep secrets/joins centralized)
-- ------------------------------------------------------------

-- view_rzp_transactions: unified payment + order + refund-total feed
CREATE OR REPLACE VIEW "00_Razorpay".view_rzp_transactions AS
SELECT
  p.id                                                AS payment_id,
  p.tenant_id,
  p.razorpay_payment_id,
  COALESCE(o.razorpay_order_id, p.razorpay_order_id)  AS razorpay_order_id,
  p.amount,
  p.currency,
  p.status,
  p.method,
  p.captured,
  p.fee,
  p.tax,
  p.error_code,
  p.error_description,
  COALESCE(r.refunded_amount, 0)                      AS refunded_amount,
  p.created_at,
  p.updated_at
FROM "00_Razorpay".rzp_payments p
LEFT JOIN "00_Razorpay".rzp_orders o ON o.id = p.order_id
LEFT JOIN (
  SELECT payment_id, SUM(amount) AS refunded_amount
  FROM "00_Razorpay".rzp_refunds
  WHERE status = 'processed'
  GROUP BY payment_id
) r ON r.payment_id = p.id;

-- view_rzp_account_public: safe (non-secret) account fields for internal RPC/edge-function reuse
CREATE OR REPLACE VIEW "00_Razorpay".view_rzp_account_public AS
SELECT
  a.tenant_id,
  t.tenant_name,
  t.phone_numbers,
  a.id      AS account_id,
  a.key_id,
  a.mode,
  a.status,
  a.created_at,
  a.updated_at
FROM "00_Razorpay".razorpay_accounts a
JOIN "00_Razorpay".razorpay_tenants t ON t.tenant_id = a.tenant_id;

-- ------------------------------------------------------------
-- 5. RLS Helper Functions & Policies in "00_Razorpay"
-- ------------------------------------------------------------

-- Helper 1: jwt_tenant_ids()
CREATE OR REPLACE FUNCTION "00_Razorpay".jwt_tenant_ids()
RETURNS UUID[]
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = "00_Razorpay", public
AS $$
  SELECT ARRAY(
    SELECT jsonb_array_elements_text(COALESCE(auth.jwt() -> 'app_metadata' -> 'tenant_ids', '[]'::jsonb))::UUID
    UNION
    SELECT (auth.jwt() -> 'app_metadata' ->> 'tenant_id')::UUID
    WHERE auth.jwt() -> 'app_metadata' ->> 'tenant_id' IS NOT NULL
  );
$$;

-- Helper 2: has_tenant_access(p_tenant_id)
-- Multi-tenant mode: requires an explicit tenant_id / tenant_ids JWT claim match.
-- Single-tenant mode: if the session carries NO tenant claim at all AND exactly one
-- tenant row is provisioned in razorpay_tenants, access is granted implicitly.
CREATE OR REPLACE FUNCTION "00_Razorpay".has_tenant_access(p_tenant_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = "00_Razorpay", public
AS $$
DECLARE
  v_claims UUID[];
BEGIN
  v_claims := "00_Razorpay".jwt_tenant_ids();

  IF cardinality(v_claims) > 0 THEN
    RETURN p_tenant_id = ANY(v_claims);
  END IF;

  RETURN (SELECT count(*) FROM "00_Razorpay".razorpay_tenants) = 1
     AND EXISTS (SELECT 1 FROM "00_Razorpay".razorpay_tenants WHERE tenant_id = p_tenant_id);
END;
$$;

-- Enable RLS on all 6 tables
ALTER TABLE "00_Razorpay".razorpay_tenants   ENABLE ROW LEVEL SECURITY;
ALTER TABLE "00_Razorpay".razorpay_accounts  ENABLE ROW LEVEL SECURITY;
ALTER TABLE "00_Razorpay".rzp_orders         ENABLE ROW LEVEL SECURITY;
ALTER TABLE "00_Razorpay".rzp_payments       ENABLE ROW LEVEL SECURITY;
ALTER TABLE "00_Razorpay".rzp_refunds        ENABLE ROW LEVEL SECURITY;
ALTER TABLE "00_Razorpay".rzp_webhook_events ENABLE ROW LEVEL SECURITY;

-- Policies: read-only direct access for authenticated tenants. ALL writes go through
-- SECURITY DEFINER main_/helper_ RPCs (service_role / function-owner context) - no
-- direct INSERT/UPDATE/DELETE policies are granted here, on purpose.
CREATE POLICY select_razorpay_tenants ON "00_Razorpay".razorpay_tenants
  FOR SELECT USING ("00_Razorpay".has_tenant_access(tenant_id));

CREATE POLICY select_rzp_orders ON "00_Razorpay".rzp_orders
  FOR SELECT USING ("00_Razorpay".has_tenant_access(tenant_id));

CREATE POLICY select_rzp_payments ON "00_Razorpay".rzp_payments
  FOR SELECT USING ("00_Razorpay".has_tenant_access(tenant_id));

CREATE POLICY select_rzp_refunds ON "00_Razorpay".rzp_refunds
  FOR SELECT USING ("00_Razorpay".has_tenant_access(tenant_id));

-- Note: razorpay_accounts has NO policy (holds vault secret pointers) - accessible
-- strictly via SECURITY DEFINER RPCs / service_role, never direct PostgREST reads.
-- Note: rzp_webhook_events has NO policy - accessible strictly by service_role.
