-- ============================================================
-- 01_tables.sql
-- Table creation only (no indexes, no RLS policies)
-- Order follows the "Migration Order" section of the blueprint.
-- ============================================================

-- ------------------------------------------------------------
-- Create schemas
-- Note: schema names starting with a digit must always be
-- double-quoted ("1_platform") when referenced in SQL.
-- ------------------------------------------------------------
CREATE SCHEMA IF NOT EXISTS "1_platform";       -- SaaS infrastructure: tenants, users, subscriptions
CREATE SCHEMA IF NOT EXISTS "2_store";          -- Merchant store layer: catalog, categories, promotions, configurations
CREATE SCHEMA IF NOT EXISTS "3_customers";      -- Buyer layer: customers, orders, reviews
CREATE SCHEMA IF NOT EXISTS "4_billing";        -- Money movements: transactions
CREATE SCHEMA IF NOT EXISTS "5_communications"; -- Messaging: msg_templates

-- ------------------------------------------------------------
-- 1. users  →  1_platform.users
-- NOTE: tenants <-> users have a circular FK
-- (tenants.owner_id -> users.id, users.tenant_id -> tenants.id).
-- users is created first WITHOUT the tenant_id FK constraint;
-- the constraint is added after tenants exists (ALTER TABLE below).
-- ------------------------------------------------------------
CREATE TABLE "1_platform".users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id     UUID,                                           -- NULL for developers; FK added below once tenants exists
  auth_uid      UUID UNIQUE NOT NULL,                           -- Supabase auth.users.id
  email         TEXT,
  phone         TEXT,                                           -- optional contact number
  name          TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'staff'
                  CHECK (role IN ('developer','owner','staff')),
  permissions   JSONB DEFAULT '[]',                             -- e.g. ['manage_orders','manage_catalog']
  is_active     BOOLEAN DEFAULT true,
  last_login_at TIMESTAMPTZ,
  created_at    TIMESTAMPTZ DEFAULT now(),
  updated_at    TIMESTAMPTZ DEFAULT now()
);

-- ------------------------------------------------------------
-- 2. tenants  →  1_platform.tenants
-- ------------------------------------------------------------
CREATE TABLE "1_platform".tenants (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name              TEXT NOT NULL,               -- "Sharma Bazaar"
  slug              TEXT NOT NULL UNIQUE,        -- "sharma-bazaar"  (URL key)
  custom_domain     TEXT UNIQUE,                 -- "shop.sharmabazaar.com"
  status            TEXT NOT NULL DEFAULT 'trial'
                      CHECK (status IN ('active','trial','suspended','locked')),
  owner_id          UUID NOT NULL REFERENCES "1_platform".users(id),
  social_links      JSONB DEFAULT '{}',          -- {youtube, instagram, facebook}
  created_at        TIMESTAMPTZ DEFAULT now(),
  updated_at        TIMESTAMPTZ DEFAULT now()
);

-- Resolve the circular dependency: now that tenants exists,
-- add the FK constraint that users.tenant_id references it.
ALTER TABLE "1_platform".users
  ADD CONSTRAINT fk_users_tenant
  FOREIGN KEY (tenant_id) REFERENCES "1_platform".tenants(id) ON DELETE CASCADE;

-- ------------------------------------------------------------
-- 3. customers  →  3_customers.customers
-- ------------------------------------------------------------
CREATE TABLE "3_customers".customers (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id        UUID NOT NULL REFERENCES "1_platform".tenants(id) ON DELETE CASCADE,
  phone            TEXT NOT NULL,                              -- primary identifier (WhatsApp number)
  name             TEXT,                                       -- filled from first order
  email            TEXT,                                       -- optional, for email receipts
  cart             UUID[] DEFAULT '{}',                        -- array of catalog IDs (products added to cart)
  wishlist         UUID[] DEFAULT '{}',                        -- array of catalog IDs saved for later
  saved_addresses  JSONB DEFAULT '[]',                         -- [{label, line1, line2, city, state, pin}]
  requests         JSONB DEFAULT '[]',                         -- restock/out-of-stock requests: [{catalog_id, product_name, requested_at}]
  credits_balance  INTEGER DEFAULT 0,                          -- loyalty credit units (160 = ₹10)
  tags             TEXT[] DEFAULT '{}',                        -- e.g. ['vip','bulk_buyer'] for segmentation
  notes            TEXT,                                       -- merchant's internal notes on this customer
  last_order_at    TIMESTAMPTZ,                                -- denormalised for inactive-customer queries
  total_orders     INTEGER DEFAULT 0,                          -- denormalised order count
  total_spent      NUMERIC(12,2) DEFAULT 0,                    -- denormalised lifetime value
  is_active        BOOLEAN DEFAULT true,
  created_at       TIMESTAMPTZ DEFAULT now(),
  updated_at       TIMESTAMPTZ DEFAULT now(),
  UNIQUE (tenant_id, phone)                                    -- one record per phone per store
);

-- ------------------------------------------------------------
-- 4. subscriptions  →  1_platform.subscriptions
-- ------------------------------------------------------------
CREATE TABLE "1_platform".subscriptions (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id               UUID NOT NULL UNIQUE REFERENCES "1_platform".tenants(id) ON DELETE CASCADE,
  plan                    TEXT NOT NULL DEFAULT 'free'
                            CHECK (plan IN ('free','pro','max')),
  billing_cycle           TEXT NOT NULL DEFAULT 'monthly'
                            CHECK (billing_cycle IN ('monthly','yearly')),
  status                  TEXT NOT NULL DEFAULT 'trialing'
                            CHECK (status IN ('trialing','active','past_due','cancelled','paused')),
  current_period_start    TIMESTAMPTZ,
  current_period_end      TIMESTAMPTZ,
  cancel_at_period_end    BOOLEAN DEFAULT false,
  gateway_subscription_id TEXT,                               -- Razorpay subscription ID
  payment_status          TEXT DEFAULT 'pending'
                            CHECK (payment_status IN ('paid','pending','overdue','failed')),
  last_paid_at            TIMESTAMPTZ,
  created_at              TIMESTAMPTZ DEFAULT now(),
  updated_at              TIMESTAMPTZ DEFAULT now()
);

-- ------------------------------------------------------------
-- 5. categories  →  2_store.categories
-- ------------------------------------------------------------
CREATE TABLE "2_store".categories (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id      UUID NOT NULL REFERENCES "1_platform".tenants(id) ON DELETE CASCADE,
  name           TEXT NOT NULL,
  slug           TEXT NOT NULL,
  icon           TEXT,                                          -- emoji or icon name
  parent_id      UUID REFERENCES "2_store".categories(id),     -- for sub-categories later
  sort_order     INTEGER DEFAULT 0,
  meta_structure JSONB DEFAULT '{}',                           -- schema defining expected metadata (e.g. variants/attributes)
  created_at     TIMESTAMPTZ DEFAULT now(),
  updated_at     TIMESTAMPTZ DEFAULT now(),
  UNIQUE (tenant_id, slug)
);

-- ------------------------------------------------------------
-- 6. catalog  →  2_store.catalog
-- ------------------------------------------------------------
CREATE TABLE "2_store".catalog (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id          UUID NOT NULL REFERENCES "1_platform".tenants(id) ON DELETE CASCADE,
  name               TEXT NOT NULL,
  description        TEXT,
  sku                TEXT,                                      -- optional merchant SKU
  price              NUMERIC(10,2) NOT NULL,
  discounted_price   NUMERIC(10,2),
  images             TEXT[] DEFAULT '{}',                       -- always WEBP URLs
  category_id        UUID REFERENCES "2_store".categories(id),
  stock_qty          INTEGER NOT NULL DEFAULT 0,
  stock_status       TEXT NOT NULL DEFAULT 'in_stock'
                       CHECK (stock_status IN ('in_stock','limited','sold_out','out_of_stock')),
  is_active          BOOLEAN DEFAULT true,
  is_limited_time    BOOLEAN DEFAULT false,
  limited_time_start TIMESTAMPTZ,
  limited_time_end   TIMESTAMPTZ,
  tax_rate           NUMERIC(5,2) DEFAULT 0,                   -- GST percentage
  meta               JSONB DEFAULT '{}',                       -- variants (sizes, colors), weight, dimensions, tags
  enquiries          JSONB DEFAULT '[]',                       -- customer questions/enquiries on this product
  created_at         TIMESTAMPTZ DEFAULT now(),
  updated_at         TIMESTAMPTZ DEFAULT now()
);

-- ------------------------------------------------------------
-- 7. reviews  →  3_customers.reviews
-- ------------------------------------------------------------
CREATE TABLE "3_customers".reviews (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id   UUID NOT NULL REFERENCES "1_platform".tenants(id) ON DELETE CASCADE,
  product_id  UUID NOT NULL REFERENCES "2_store".catalog(id) ON DELETE CASCADE,
  customer_id UUID REFERENCES "3_customers".customers(id) ON DELETE SET NULL,
  rating      INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment     TEXT,
  images      TEXT[] DEFAULT '{}',
  status      TEXT NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending','approved','rejected')),
  created_at  TIMESTAMPTZ DEFAULT now(),
  updated_at  TIMESTAMPTZ DEFAULT now()
);

-- ------------------------------------------------------------
-- 8. orders  →  3_customers.orders
-- ------------------------------------------------------------
CREATE TABLE "3_customers".orders (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id        UUID NOT NULL REFERENCES "1_platform".tenants(id) ON DELETE CASCADE,
  customer_id      UUID REFERENCES "3_customers".customers(id), -- NULL until customer record is created
  customer_name    TEXT NOT NULL,
  customer_phone   TEXT NOT NULL,                               -- denormalised for fast lookup
  address          JSONB NOT NULL,                              -- {line1, line2, city, state, pin}
  items            JSONB NOT NULL,                              -- OrderItem[] array (snapshot at time of purchase)
  subtotal         NUMERIC(10,2) NOT NULL,
  tax_amount       NUMERIC(10,2) DEFAULT 0,                    -- Tax/GST component
  promo_discount   NUMERIC(10,2) DEFAULT 0,
  credits_discount NUMERIC(10,2) DEFAULT 0,
  total            NUMERIC(10,2) NOT NULL,
  promo_code_used  TEXT,
  credits_redeemed INTEGER DEFAULT 0,                          -- raw credit units (160 = ₹10)
  payment_method   TEXT NOT NULL DEFAULT 'cod'
                     CHECK (payment_method IN ('upi','cod')),
  status           TEXT NOT NULL DEFAULT 'placed'
                     CHECK (status IN ('placed','confirmed','shipped','delivered','cancelled')),
  status_history   JSONB DEFAULT '[]',                         -- [{status, timestamp}]
  courier_name     TEXT,                                       -- e.g., Delhivery, Shiprocket
  tracking_number  TEXT,                                       -- AWB
  tracking_url     TEXT,
  notes            TEXT,                                       -- internal merchant notes
  created_at       TIMESTAMPTZ DEFAULT now(),
  updated_at       TIMESTAMPTZ DEFAULT now()
);

-- ------------------------------------------------------------
-- 9. transactions  →  4_billing.transactions
-- ------------------------------------------------------------
CREATE TABLE "4_billing".transactions (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id   UUID NOT NULL REFERENCES "1_platform".tenants(id) ON DELETE CASCADE,
  order_id    UUID REFERENCES "3_customers".orders(id),         -- NULL for subscription/credit payments
  customer_id UUID REFERENCES "3_customers".customers(id) ON DELETE SET NULL, -- for credit_earn / credit_redeem traceability
  amount      NUMERIC(10,2) NOT NULL,
  type        TEXT NOT NULL
                CHECK (type IN ('subscription','order_payment','refund','credit_earn','credit_redeem')),
  status      TEXT NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending','completed','failed','refunded')),
  gateway_ref TEXT,                                            -- Razorpay / Cashfree txn ID
  gateway     TEXT,                                            -- 'razorpay' | 'cashfree' | 'manual'
  meta        JSONB DEFAULT '{}',                              -- raw gateway webhook payload
  created_at  TIMESTAMPTZ DEFAULT now()
);

-- ------------------------------------------------------------
-- 10. promotions  →  2_store.promotions
-- ------------------------------------------------------------
CREATE TABLE "2_store".promotions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       UUID NOT NULL REFERENCES "1_platform".tenants(id) ON DELETE CASCADE,
  code            TEXT NOT NULL,                               -- "DIWALI50"
  type            TEXT NOT NULL DEFAULT 'percentage'
                    CHECK (type IN ('percentage','fixed_amount')),
  value           NUMERIC(10,2) NOT NULL,                      -- 50.00 (50% or ₹50)
  min_order_value NUMERIC(10,2) DEFAULT 0,
  max_discount    NUMERIC(10,2),                               -- cap on percentage discount
  max_uses        INTEGER,                                     -- e.g., only first 100 customers
  used_count      INTEGER DEFAULT 0,
  start_date      TIMESTAMPTZ,
  end_date        TIMESTAMPTZ,
  is_active       BOOLEAN DEFAULT true,
  applies_to      TEXT DEFAULT 'all'
                    CHECK (applies_to IN ('all','specific_categories','specific_products')),
  target_ids      UUID[] DEFAULT '{}',                         -- category IDs or product IDs
  created_at      TIMESTAMPTZ DEFAULT now(),
  updated_at      TIMESTAMPTZ DEFAULT now(),
  UNIQUE (tenant_id, code)
);

-- ------------------------------------------------------------
-- 11. configurations  →  2_store.configurations
-- ------------------------------------------------------------
CREATE TABLE "2_store".configurations (
  id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES "1_platform".tenants(id) ON DELETE CASCADE,
  key       TEXT NOT NULL,
  value     JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE (tenant_id, key)
);

-- ------------------------------------------------------------
-- 12. msg_templates  →  5_communications.msg_templates
-- ------------------------------------------------------------
CREATE TABLE "5_communications".msg_templates (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id        UUID REFERENCES "1_platform".tenants(id) ON DELETE CASCADE,
                   -- NULL = platform-level template (created by developer)
  name             TEXT NOT NULL,                              -- snake_case, e.g. "order_confirmation"
  channel          TEXT NOT NULL DEFAULT 'whatsapp'
                     CHECK (channel IN ('whatsapp','email')),

  -- WhatsApp Meta fields
  meta_template_id TEXT,                                       -- Meta's template ID after approval
  language         TEXT NOT NULL DEFAULT 'en',                -- 'en', 'hi', 'mr', etc.
  category         TEXT NOT NULL
                     CHECK (category IN ('marketing','utility','authentication')),
  status           TEXT NOT NULL DEFAULT 'draft'
                     CHECK (status IN ('draft','pending','approved','rejected','paused')),
  rejection_reason TEXT,                                       -- populated by Meta webhook

  -- Template Body
  header           JSONB,
  -- Shape: { "type": "text"|"image"|"video"|"document", "content": "..." }

  body             TEXT NOT NULL,
  -- Uses {{1}}, {{2}} Meta-style placeholders

  footer           TEXT,

  buttons          JSONB DEFAULT '[]',
  -- Shape: [{ "type": "quick_reply"|"call_to_action", "label": "Track Order", "value": "https://..." }]

  -- Variable Map (for backend substitution)
  variable_map     JSONB DEFAULT '{}',
  -- Shape: { "1": "customer_name", "2": "order_id", "3": "total_amount" }

  -- Usage & Metadata
  is_system        BOOLEAN DEFAULT false,                      -- true = created by developer, shared across tenants
  send_count       INTEGER DEFAULT 0,                          -- total times this template was dispatched
  last_used_at     TIMESTAMPTZ,
  created_by       UUID REFERENCES "1_platform".users(id),
  created_at       TIMESTAMPTZ DEFAULT now(),
  updated_at       TIMESTAMPTZ DEFAULT now(),

  UNIQUE (tenant_id, name, channel)
);
