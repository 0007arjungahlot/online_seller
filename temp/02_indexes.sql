-- ============================================================
-- 02_indexes.sql
-- Indexes only (tables must already exist via 01_tables.sql)
-- Grouped by schema, then table.
-- Uses IF NOT EXISTS so this file is safe to re-run.
-- ============================================================

-- ------------------------------------------------------------
-- 1_platform.users
-- ------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_users_tenant   ON "1_platform".users(tenant_id);
CREATE INDEX IF NOT EXISTS idx_users_auth_uid ON "1_platform".users(auth_uid);

-- ------------------------------------------------------------
-- 1_platform.subscriptions
-- (tenant_id is already UNIQUE — implicit index, none needed)
-- ------------------------------------------------------------

-- ------------------------------------------------------------
-- 2_store.categories
-- ------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_categories_tenant ON "2_store".categories(tenant_id);
CREATE INDEX IF NOT EXISTS idx_categories_parent ON "2_store".categories(parent_id);

-- ------------------------------------------------------------
-- 2_store.catalog
-- ------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_catalog_tenant   ON "2_store".catalog(tenant_id);
CREATE INDEX IF NOT EXISTS idx_catalog_category ON "2_store".catalog(category_id);
CREATE INDEX IF NOT EXISTS idx_catalog_active   ON "2_store".catalog(tenant_id) WHERE is_active = true; -- fast active-products queries

-- ------------------------------------------------------------
-- 2_store.promotions
-- ------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_promotions_tenant ON "2_store".promotions(tenant_id);

-- ------------------------------------------------------------
-- 2_store.configurations
-- ------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_configurations_tenant_key ON "2_store".configurations(tenant_id, key);

-- ------------------------------------------------------------
-- 3_customers.customers
-- ------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_customers_tenant     ON "3_customers".customers(tenant_id);
CREATE INDEX IF NOT EXISTS idx_customers_phone      ON "3_customers".customers(tenant_id, phone);
CREATE INDEX IF NOT EXISTS idx_customers_last_order ON "3_customers".customers(tenant_id, last_order_at);

-- ------------------------------------------------------------
-- 3_customers.reviews
-- ------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_reviews_tenant   ON "3_customers".reviews(tenant_id);
CREATE INDEX IF NOT EXISTS idx_reviews_product  ON "3_customers".reviews(product_id);
CREATE INDEX IF NOT EXISTS idx_reviews_customer ON "3_customers".reviews(customer_id);

-- ------------------------------------------------------------
-- 3_customers.orders
-- ------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_orders_tenant         ON "3_customers".orders(tenant_id);
CREATE INDEX IF NOT EXISTS idx_orders_customer       ON "3_customers".orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_customer_phone ON "3_customers".orders(tenant_id, customer_phone);
CREATE INDEX IF NOT EXISTS idx_orders_status         ON "3_customers".orders(tenant_id, status);

-- ------------------------------------------------------------
-- 4_billing.transactions
-- ------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_transactions_tenant   ON "4_billing".transactions(tenant_id);
CREATE INDEX IF NOT EXISTS idx_transactions_order    ON "4_billing".transactions(order_id);
CREATE INDEX IF NOT EXISTS idx_transactions_customer ON "4_billing".transactions(customer_id);

-- ------------------------------------------------------------
-- 5_communications.msg_templates
-- ------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_msg_templates_tenant ON "5_communications".msg_templates(tenant_id);
CREATE INDEX IF NOT EXISTS idx_msg_templates_status ON "5_communications".msg_templates(tenant_id, status);
