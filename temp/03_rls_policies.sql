-- ============================================================
-- 03_rls_policies.sql
-- Row-Level Security policies only (tables and indexes must
-- already exist).
--
-- Per the blueprint's "Cross-Table RLS Summary":
--   - catalog carries the reference pattern (tenant_isolation +
--     developer_bypass)
--   - "Same pattern applied to: orders, transactions,
--     subscriptions, configurations, msg_templates, categories"
--   - customers uses a separate phone-based policy since
--     customers do not have Supabase Auth accounts
-- ============================================================

-- Enable RLS on every table that receives a policy below
ALTER TABLE catalog        ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders         ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions   ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions  ENABLE ROW LEVEL SECURITY;
ALTER TABLE configurations ENABLE ROW LEVEL SECURITY;
ALTER TABLE msg_templates  ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories     ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers      ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews        ENABLE ROW LEVEL SECURITY;
ALTER TABLE promotions     ENABLE ROW LEVEL SECURITY;

-- ------------------------------------------------------------
-- catalog (reference pattern from the blueprint)
-- ------------------------------------------------------------
CREATE POLICY tenant_isolation ON catalog
  USING (tenant_id = (SELECT tenant_id FROM users WHERE auth_uid = auth.uid()));

CREATE POLICY developer_bypass ON catalog
  USING ((SELECT role FROM users WHERE auth_uid = auth.uid()) = 'developer');

-- ------------------------------------------------------------
-- orders
-- ------------------------------------------------------------
CREATE POLICY tenant_isolation ON orders
  USING (tenant_id = (SELECT tenant_id FROM users WHERE auth_uid = auth.uid()));

CREATE POLICY developer_bypass ON orders
  USING ((SELECT role FROM users WHERE auth_uid = auth.uid()) = 'developer');

-- ------------------------------------------------------------
-- transactions
-- ------------------------------------------------------------
CREATE POLICY tenant_isolation ON transactions
  USING (tenant_id = (SELECT tenant_id FROM users WHERE auth_uid = auth.uid()));

CREATE POLICY developer_bypass ON transactions
  USING ((SELECT role FROM users WHERE auth_uid = auth.uid()) = 'developer');

-- ------------------------------------------------------------
-- subscriptions
-- ------------------------------------------------------------
CREATE POLICY tenant_isolation ON subscriptions
  USING (tenant_id = (SELECT tenant_id FROM users WHERE auth_uid = auth.uid()));

CREATE POLICY developer_bypass ON subscriptions
  USING ((SELECT role FROM users WHERE auth_uid = auth.uid()) = 'developer');

-- ------------------------------------------------------------
-- configurations
-- ------------------------------------------------------------
CREATE POLICY tenant_isolation ON configurations
  USING (tenant_id = (SELECT tenant_id FROM users WHERE auth_uid = auth.uid()));

CREATE POLICY developer_bypass ON configurations
  USING ((SELECT role FROM users WHERE auth_uid = auth.uid()) = 'developer');

-- ------------------------------------------------------------
-- msg_templates
-- NOTE: tenant_id is nullable here (NULL = platform-level system
-- template). The tenant_isolation policy must also expose rows
-- where is_system = true so system templates are visible to all
-- authenticated tenant users (NULL = <value> evaluates to NULL,
-- not TRUE, so without the OR clause system templates are hidden).
-- ------------------------------------------------------------
CREATE POLICY tenant_isolation ON msg_templates
  USING (
    tenant_id = (SELECT tenant_id FROM users WHERE auth_uid = auth.uid())
    OR is_system = true   -- system templates (tenant_id IS NULL) visible to all tenants
  );

CREATE POLICY developer_bypass ON msg_templates
  USING ((SELECT role FROM users WHERE auth_uid = auth.uid()) = 'developer');

-- ------------------------------------------------------------
-- categories
-- ------------------------------------------------------------
CREATE POLICY tenant_isolation ON categories
  USING (tenant_id = (SELECT tenant_id FROM users WHERE auth_uid = auth.uid()));

CREATE POLICY developer_bypass ON categories
  USING ((SELECT role FROM users WHERE auth_uid = auth.uid()) = 'developer');

-- ------------------------------------------------------------
-- reviews
-- ------------------------------------------------------------
CREATE POLICY tenant_isolation ON reviews
  USING (tenant_id = (SELECT tenant_id FROM users WHERE auth_uid = auth.uid()));

CREATE POLICY developer_bypass ON reviews
  USING ((SELECT role FROM users WHERE auth_uid = auth.uid()) = 'developer');

-- ------------------------------------------------------------
-- promotions
-- ------------------------------------------------------------
CREATE POLICY tenant_isolation ON promotions
  USING (tenant_id = (SELECT tenant_id FROM users WHERE auth_uid = auth.uid()));

CREATE POLICY developer_bypass ON promotions
  USING ((SELECT role FROM users WHERE auth_uid = auth.uid()) = 'developer');

-- ------------------------------------------------------------
-- customers (storefront access — matched by session phone claim,
-- since customers do not have Supabase Auth accounts)
-- ------------------------------------------------------------
CREATE POLICY customer_own_data ON customers
  USING (phone = current_setting('app.customer_phone', true));
