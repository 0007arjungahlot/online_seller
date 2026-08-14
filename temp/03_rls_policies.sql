-- ============================================================
-- 03_rls_policies.sql
-- Row-Level Security policies only.
-- Tables and indexes must already exist (01 and 02 must have run).
--
-- Pattern used across all merchant-facing tables:
--   tenant_isolation  — user sees only their own tenant's rows
--   developer_bypass  — developer role sees all rows across tenants
--
-- customers table gets an additional policy:
--   customer_own_data — storefront: buyer sees only their own row
--                       matched via session variable app.customer_phone
-- ============================================================

-- ------------------------------------------------------------
-- Enable RLS on every table
-- ------------------------------------------------------------
ALTER TABLE "1_platform".users            ENABLE ROW LEVEL SECURITY;
ALTER TABLE "1_platform".tenants          ENABLE ROW LEVEL SECURITY;
ALTER TABLE "1_platform".subscriptions    ENABLE ROW LEVEL SECURITY;
ALTER TABLE "2_store".categories          ENABLE ROW LEVEL SECURITY;
ALTER TABLE "2_store".catalog             ENABLE ROW LEVEL SECURITY;
ALTER TABLE "2_store".promotions          ENABLE ROW LEVEL SECURITY;
ALTER TABLE "2_store".configurations      ENABLE ROW LEVEL SECURITY;
ALTER TABLE "3_customers".customers       ENABLE ROW LEVEL SECURITY;
ALTER TABLE "3_customers".reviews         ENABLE ROW LEVEL SECURITY;
ALTER TABLE "3_customers".orders          ENABLE ROW LEVEL SECURITY;
ALTER TABLE "4_billing".transactions      ENABLE ROW LEVEL SECURITY;
ALTER TABLE "5_communications".msg_templates ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- 1_platform schema policies
-- ============================================================

-- ------------------------------------------------------------
-- 1_platform.users
-- NOTE: subquery uses table alias 'u' to avoid ambiguity since
-- the policy is ON the same users table being queried.
-- ------------------------------------------------------------
CREATE POLICY tenant_isolation ON "1_platform".users
  USING (
    tenant_id = (SELECT u.tenant_id FROM "1_platform".users u WHERE u.auth_uid = auth.uid())
    OR id = (SELECT u.id FROM "1_platform".users u WHERE u.auth_uid = auth.uid())  -- always see yourself
  );

CREATE POLICY developer_bypass ON "1_platform".users
  USING ((SELECT u.role FROM "1_platform".users u WHERE u.auth_uid = auth.uid()) = 'developer');

-- ------------------------------------------------------------
-- 1_platform.tenants
-- ------------------------------------------------------------
CREATE POLICY tenant_isolation ON "1_platform".tenants
  USING (id = (SELECT tenant_id FROM "1_platform".users WHERE auth_uid = auth.uid()));

CREATE POLICY developer_bypass ON "1_platform".tenants
  USING ((SELECT role FROM "1_platform".users WHERE auth_uid = auth.uid()) = 'developer');

-- ------------------------------------------------------------
-- 1_platform.subscriptions
-- ------------------------------------------------------------
CREATE POLICY tenant_isolation ON "1_platform".subscriptions
  USING (tenant_id = (SELECT tenant_id FROM "1_platform".users WHERE auth_uid = auth.uid()));

CREATE POLICY developer_bypass ON "1_platform".subscriptions
  USING ((SELECT role FROM "1_platform".users WHERE auth_uid = auth.uid()) = 'developer');

-- ============================================================
-- 2_store schema policies
-- ============================================================

-- ------------------------------------------------------------
-- 2_store.categories
-- ------------------------------------------------------------
CREATE POLICY tenant_isolation ON "2_store".categories
  USING (tenant_id = (SELECT tenant_id FROM "1_platform".users WHERE auth_uid = auth.uid()));

CREATE POLICY developer_bypass ON "2_store".categories
  USING ((SELECT role FROM "1_platform".users WHERE auth_uid = auth.uid()) = 'developer');

-- ------------------------------------------------------------
-- 2_store.catalog
-- ------------------------------------------------------------
CREATE POLICY tenant_isolation ON "2_store".catalog
  USING (tenant_id = (SELECT tenant_id FROM "1_platform".users WHERE auth_uid = auth.uid()));

CREATE POLICY developer_bypass ON "2_store".catalog
  USING ((SELECT role FROM "1_platform".users WHERE auth_uid = auth.uid()) = 'developer');

-- ------------------------------------------------------------
-- 2_store.promotions
-- ------------------------------------------------------------
CREATE POLICY tenant_isolation ON "2_store".promotions
  USING (tenant_id = (SELECT tenant_id FROM "1_platform".users WHERE auth_uid = auth.uid()));

CREATE POLICY developer_bypass ON "2_store".promotions
  USING ((SELECT role FROM "1_platform".users WHERE auth_uid = auth.uid()) = 'developer');

-- ------------------------------------------------------------
-- 2_store.configurations
-- ------------------------------------------------------------
CREATE POLICY tenant_isolation ON "2_store".configurations
  USING (tenant_id = (SELECT tenant_id FROM "1_platform".users WHERE auth_uid = auth.uid()));

CREATE POLICY developer_bypass ON "2_store".configurations
  USING ((SELECT role FROM "1_platform".users WHERE auth_uid = auth.uid()) = 'developer');

-- ============================================================
-- 3_customers schema policies
-- ============================================================

-- ------------------------------------------------------------
-- 3_customers.customers
-- Three policies:
--   1. tenant_isolation  — merchant/staff can read all their tenant's customers
--   2. developer_bypass  — developer sees all customers across all tenants
--   3. customer_own_data — storefront: buyer sees only their own row
--      (set app.customer_phone via SET LOCAL before the query in your API)
-- ------------------------------------------------------------
CREATE POLICY tenant_isolation ON "3_customers".customers
  USING (tenant_id = (SELECT tenant_id FROM "1_platform".users WHERE auth_uid = auth.uid()));

CREATE POLICY developer_bypass ON "3_customers".customers
  USING ((SELECT role FROM "1_platform".users WHERE auth_uid = auth.uid()) = 'developer');

CREATE POLICY customer_own_data ON "3_customers".customers
  USING (
    phone = current_setting('app.customer_phone', true)
    AND current_setting('app.customer_phone', true) <> ''  -- guard: don't match on empty string
  );

-- ------------------------------------------------------------
-- 3_customers.reviews
-- ------------------------------------------------------------
CREATE POLICY tenant_isolation ON "3_customers".reviews
  USING (tenant_id = (SELECT tenant_id FROM "1_platform".users WHERE auth_uid = auth.uid()));

CREATE POLICY developer_bypass ON "3_customers".reviews
  USING ((SELECT role FROM "1_platform".users WHERE auth_uid = auth.uid()) = 'developer');

-- ------------------------------------------------------------
-- 3_customers.orders
-- ------------------------------------------------------------
CREATE POLICY tenant_isolation ON "3_customers".orders
  USING (tenant_id = (SELECT tenant_id FROM "1_platform".users WHERE auth_uid = auth.uid()));

CREATE POLICY developer_bypass ON "3_customers".orders
  USING ((SELECT role FROM "1_platform".users WHERE auth_uid = auth.uid()) = 'developer');

-- ============================================================
-- 4_billing schema policies
-- ============================================================

-- ------------------------------------------------------------
-- 4_billing.transactions
-- ------------------------------------------------------------
CREATE POLICY tenant_isolation ON "4_billing".transactions
  USING (tenant_id = (SELECT tenant_id FROM "1_platform".users WHERE auth_uid = auth.uid()));

CREATE POLICY developer_bypass ON "4_billing".transactions
  USING ((SELECT role FROM "1_platform".users WHERE auth_uid = auth.uid()) = 'developer');

-- ============================================================
-- 5_communications schema policies
-- ============================================================

-- ------------------------------------------------------------
-- 5_communications.msg_templates
-- NOTE: tenant_id is nullable here (NULL = platform-level system
-- template). The tenant_isolation policy also exposes rows where
-- is_system = true so system templates are visible to all tenants.
-- (NULL = <value> evaluates to NULL in SQL, not TRUE — without
-- the OR clause, system templates would be hidden from everyone.)
-- ------------------------------------------------------------
CREATE POLICY tenant_isolation ON "5_communications".msg_templates
  USING (
    tenant_id = (SELECT tenant_id FROM "1_platform".users WHERE auth_uid = auth.uid())
    OR is_system = true   -- system templates (tenant_id IS NULL) are visible to all tenants
  );

CREATE POLICY developer_bypass ON "5_communications".msg_templates
  USING ((SELECT role FROM "1_platform".users WHERE auth_uid = auth.uid()) = 'developer');
