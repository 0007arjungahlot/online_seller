-- ============================================================
-- 02_indexes.sql
-- Indexes only (tables and RLS policies must already exist)
-- Grouped by table, same order as 01_tables.sql
-- ============================================================

-- users
CREATE INDEX idx_users_tenant ON users(tenant_id);
CREATE INDEX idx_users_auth_uid ON users(auth_uid);

-- customers
CREATE INDEX idx_customers_tenant ON customers(tenant_id);
CREATE INDEX idx_customers_phone ON customers(tenant_id, phone);
CREATE INDEX idx_customers_last_order ON customers(tenant_id, last_order_at);

-- catalog
CREATE INDEX idx_catalog_tenant ON catalog(tenant_id);
CREATE INDEX idx_catalog_category ON catalog(category_id);

-- reviews
CREATE INDEX idx_reviews_tenant ON reviews(tenant_id);
CREATE INDEX idx_reviews_product ON reviews(product_id);

-- orders
CREATE INDEX idx_orders_tenant ON orders(tenant_id);
CREATE INDEX idx_orders_customer ON orders(customer_id);
CREATE INDEX idx_orders_customer_phone ON orders(tenant_id, customer_phone);
CREATE INDEX idx_orders_status ON orders(tenant_id, status);

-- transactions
CREATE INDEX idx_transactions_tenant ON transactions(tenant_id);
CREATE INDEX idx_transactions_order ON transactions(order_id);

-- promotions
CREATE INDEX idx_promotions_tenant ON promotions(tenant_id);

-- configurations
CREATE INDEX idx_configurations_tenant_key ON configurations(tenant_id, key);

-- msg_templates
CREATE INDEX idx_msg_templates_tenant ON msg_templates(tenant_id);
CREATE INDEX idx_msg_templates_status ON msg_templates(tenant_id, status);
