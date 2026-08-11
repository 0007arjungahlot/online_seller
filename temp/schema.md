# Database Schema Design — Online Seller Platform
> Supabase / PostgreSQL · Row-Level Security (RLS) · Multi-tenant

---

## Architecture Overview

```
tenants ──┬── accounts          (users, staff, customers)
          ├── catalog           (products, SKUs, inventory)
          ├── categories        (product taxonomy)
          ├── orders            (transactions + line items JSONB)
          ├── transactions      (billing ledger)
          ├── subscriptions     (plan memberships)
          ├── promotions        (offers, promo codes, discounts)
          ├── configurations    (settings, branding JSONB)
          └── msg_templates     (WhatsApp + Email templates)
```

All tables carry a `tenant_id UUID NOT NULL` foreign key → `tenants.id`.  
RLS policies enforce `tenant_id = auth.uid()` (or developer role bypass) at the DB level.

---

## 1 · `tenants`

```sql
CREATE TABLE tenants (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name              TEXT NOT NULL,               -- "Sharma Bazaar"
  slug              TEXT NOT NULL UNIQUE,        -- "sharma-bazaar"  (URL key)
  custom_domain     TEXT UNIQUE,                 -- "shop.sharmabazaar.com"
  status            TEXT NOT NULL DEFAULT 'trial'
                      CHECK (status IN ('active','trial','suspended','locked')),
  owner_id          UUID NOT NULL REFERENCES accounts(id),
  social_links      JSONB DEFAULT '{}',          -- {youtube,instagram,facebook}
  created_at        TIMESTAMPTZ DEFAULT now(),
  updated_at        TIMESTAMPTZ DEFAULT now()
);
```

**Notes:**
- `slug` is the public store URL path (`/s/sharma-bazaar`)
- `custom_domain` supports white-label stores on Pro/Max
- `social_links` JSONB matches the existing `Tenant.socialLinks` TypeScript type

---

## 2 · `accounts`

```sql
CREATE TABLE accounts (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id   UUID REFERENCES tenants(id) ON DELETE CASCADE,  -- NULL for developers/admins
  auth_uid    UUID UNIQUE,                                     -- Supabase auth.users.id
  email       TEXT,
  phone       TEXT,                                            -- WhatsApp number / lookup key
  name        TEXT NOT NULL,
  role        TEXT NOT NULL DEFAULT 'customer'
                CHECK (role IN ('developer','owner','staff','customer')),
  permissions JSONB DEFAULT '[]',                              -- staff access control (e.g. ['manage_orders'])
  cart        JSONB DEFAULT '[]',                              -- array of catalog IDs
  wishlist    JSONB DEFAULT '[]',                              -- array of catalog IDs saved for later
  saved_addresses JSONB DEFAULT '[]',                          -- array of address objects
  requests    JSONB DEFAULT '[]',                              -- user feedback IDs, restock & catalog requests
  is_active   BOOLEAN DEFAULT true,
  created_at  TIMESTAMPTZ DEFAULT now()
);
```

**Roles explained:**

| Role | Description |
|---|---|
| `developer` | Platform admin (your team), `tenant_id = NULL` |
| `owner` | Merchant who owns the store |
| `staff` | Staff added by owner |
| `customer` | End buyer — phone is the primary key, no login required |

**Notes:**
- Customers are identified by `phone` (WhatsApp); `auth_uid` is `NULL` for them
- `tenant_id = NULL` on developers allows them to query across all tenants

---

## 3 · `catalog`

```sql
CREATE TABLE catalog (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id        UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name             TEXT NOT NULL,
  description      TEXT,
  sku              TEXT,                     -- optional merchant SKU
  price            NUMERIC(10,2) NOT NULL,
  discounted_price NUMERIC(10,2),
  images           TEXT[] DEFAULT '{}',     -- always WEBP URLs
  category_id      UUID REFERENCES categories(id),
  stock_qty        INTEGER NOT NULL DEFAULT 0,
  stock_status     TEXT NOT NULL DEFAULT 'in_stock'
                     CHECK (stock_status IN ('in_stock','limited','sold_out','out_of_stock')),
  is_active        BOOLEAN DEFAULT true,
  is_limited_time  BOOLEAN DEFAULT false,
  limited_time_start TIMESTAMPTZ,
  limited_time_end   TIMESTAMPTZ,
  tax_rate         NUMERIC(5,2) DEFAULT 0,  -- GST percentage
  meta             JSONB DEFAULT '{}',      -- variants (sizes, colors), weight, dimensions, tags
  enquiries        JSONB DEFAULT '[]',      -- customer questions/enquiries on this product
  created_at       TIMESTAMPTZ DEFAULT now(),
  updated_at       TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_catalog_tenant ON catalog(tenant_id);
CREATE INDEX idx_catalog_category ON catalog(category_id);
```

**Maps to:** existing `Product` TypeScript type + `stock_qty` integer replacing the boolean flags where possible.

---

## 4 · `categories`

```sql
CREATE TABLE categories (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id   UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  slug        TEXT NOT NULL,
  icon        TEXT,                     -- emoji or icon name
  parent_id   UUID REFERENCES categories(id),   -- for sub-categories later
  sort_order  INTEGER DEFAULT 0,
  meta_structure JSONB DEFAULT '{}',            -- schema defining expected metadata (e.g. variants/attributes)
  created_at  TIMESTAMPTZ DEFAULT now(),
  UNIQUE (tenant_id, slug)
);
```

---

## 5 · `orders`

```sql
CREATE TABLE orders (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  customer_id     UUID REFERENCES accounts(id),
  customer_name   TEXT NOT NULL,
  customer_phone  TEXT NOT NULL,           -- denormalised for fast lookup
  address         JSONB NOT NULL,          -- {line1,line2,city,state,pin}
  items           JSONB NOT NULL,          -- OrderItem[] array (see below)
  subtotal        NUMERIC(10,2) NOT NULL,
  tax_amount      NUMERIC(10,2) DEFAULT 0, -- Tax/GST component
  promo_discount  NUMERIC(10,2) DEFAULT 0,
  credits_discount NUMERIC(10,2) DEFAULT 0,
  total           NUMERIC(10,2) NOT NULL,
  promo_code_used TEXT,
  credits_redeemed INTEGER DEFAULT 0,     -- raw credit units (160 = ₹10)
  payment_method  TEXT NOT NULL DEFAULT 'cod'
                    CHECK (payment_method IN ('upi','cod')),
  status          TEXT NOT NULL DEFAULT 'placed'
                    CHECK (status IN ('placed','confirmed','shipped','delivered','cancelled')),
  status_history  JSONB DEFAULT '[]',     -- [{status, timestamp}]
  courier_name    TEXT,                   -- e.g., Delhivery, Shiprocket
  tracking_number TEXT,                   -- AWB
  tracking_url    TEXT,
  notes           TEXT,                   -- internal merchant notes
  created_at      TIMESTAMPTZ DEFAULT now(),
  updated_at      TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_orders_tenant ON orders(tenant_id);
CREATE INDEX idx_orders_customer_phone ON orders(tenant_id, customer_phone);
CREATE INDEX idx_orders_status ON orders(tenant_id, status);
```

**`items` JSONB structure** (matches `OrderItem[]`):
```json
[
  {
    "productId": "uuid",
    "productName": "Wireless Earbuds",
    "productImage": "https://...",
    "quantity": 2,
    "unitPrice": 1999
  }
]
```

> [!NOTE]
> Line items are stored as JSONB — not a separate `order_items` table — to match the existing frontend type and avoid a join on every order list render. This is intentional for a small-catalog, high-read pattern.

---

## 6 · `transactions`

```sql
CREATE TABLE transactions (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id    UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  order_id     UUID REFERENCES orders(id),          -- NULL for subscription payments
  amount       NUMERIC(10,2) NOT NULL,
  type         TEXT NOT NULL
                 CHECK (type IN ('subscription','order_payment','refund','credit_earn','credit_redeem')),
  status       TEXT NOT NULL DEFAULT 'pending'
                 CHECK (status IN ('pending','completed','failed','refunded')),
  gateway_ref  TEXT,                                -- Razorpay / Cashfree txn ID
  gateway      TEXT,                                -- 'razorpay' | 'cashfree' | 'manual'
  meta         JSONB DEFAULT '{}',                  -- raw gateway webhook payload
  created_at   TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_transactions_tenant ON transactions(tenant_id);
CREATE INDEX idx_transactions_order ON transactions(order_id);
```

**`type` values explained:**

| Type | When |
|---|---|
| `subscription` | Monthly/yearly plan billing |
| `order_payment` | Customer pays for an order |
| `refund` | Order refund |
| `credit_earn` | Customer earns loyalty credits |
| `credit_redeem` | Customer redeems credits on an order |

---

## 7 · `subscriptions`

```sql
CREATE TABLE subscriptions (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id             UUID NOT NULL UNIQUE REFERENCES tenants(id) ON DELETE CASCADE,
  plan                  TEXT NOT NULL DEFAULT 'free'
                          CHECK (plan IN ('free','pro','max')),
  billing_cycle         TEXT NOT NULL DEFAULT 'monthly'
                          CHECK (billing_cycle IN ('monthly','yearly')),
  status                TEXT NOT NULL DEFAULT 'trialing'
                          CHECK (status IN ('trialing','active','past_due','cancelled','paused')),
  current_period_start  TIMESTAMPTZ,
  current_period_end    TIMESTAMPTZ,
  cancel_at_period_end  BOOLEAN DEFAULT false,
  gateway_subscription_id TEXT,             -- Razorpay subscription ID
  payment_status        TEXT DEFAULT 'pending'
                          CHECK (payment_status IN ('paid','pending','overdue','failed')),
  last_paid_at          TIMESTAMPTZ,
  created_at            TIMESTAMPTZ DEFAULT now(),
  updated_at            TIMESTAMPTZ DEFAULT now()
);
```

**Plan limits** (enforced in API layer):

| Plan | Products | Orders/mo | WhatsApp Blasts | Price |
|---|---|---|---|---|
| `free` | 20 | 100 | ❌ | ₹0 (trial) |
| `pro` | 200 | unlimited | ❌ | ₹999/mo |
| `max` | unlimited | unlimited | ✅ | ₹1,499/mo |

---

## 8 · `promotions`

```sql
CREATE TABLE promotions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  code            TEXT NOT NULL,                   -- "DIWALI50"
  type            TEXT NOT NULL DEFAULT 'percentage'
                    CHECK (type IN ('percentage','fixed_amount')),
  value           NUMERIC(10,2) NOT NULL,          -- 50.00 (50% or ₹50)
  min_order_value NUMERIC(10,2) DEFAULT 0,
  max_discount    NUMERIC(10,2),                   -- cap on percentage discount
  max_uses        INTEGER,                         -- e.g., only first 100 users
  used_count      INTEGER DEFAULT 0,
  start_date      TIMESTAMPTZ,
  end_date        TIMESTAMPTZ,
  is_active       BOOLEAN DEFAULT true,
  applies_to      TEXT DEFAULT 'all'               -- 'all', 'specific_categories', 'specific_products'
                    CHECK (applies_to IN ('all','specific_categories','specific_products')),
  target_ids      UUID[] DEFAULT '{}',             -- category IDs or product IDs
  created_at      TIMESTAMPTZ DEFAULT now(),
  updated_at      TIMESTAMPTZ DEFAULT now(),
  UNIQUE (tenant_id, code)
);

CREATE INDEX idx_promotions_tenant ON promotions(tenant_id);
```

---

## 9 · `configurations`

```sql
CREATE TABLE configurations (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id   UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  key         TEXT NOT NULL,
  value       JSONB NOT NULL DEFAULT '{}',
  updated_at  TIMESTAMPTZ DEFAULT now(),
  UNIQUE (tenant_id, key)
);

CREATE INDEX idx_configurations_tenant_key ON configurations(tenant_id, key);
```

**Standard `key` values:**

| Key | `value` shape | Purpose |
|---|---|---|
| `branding` | `{primaryColor, logoUrl, storeName, tagline}` | Store theming |
| `credits_config` | `{enabled, earnRatio, redeemRatio}` | Loyalty credits |
| `shipping` | `{freeAbove, baseCharge, estimatedDays}` | Shipping rules |
| `notifications` | `{orderPlaced, orderShipped, whatsappEnabled}` | Notification flags |
| `social_links` | `{youtube, instagram, facebook}` | Store social |

> [!TIP]
> Using a single `configurations` table with JSONB values keeps store settings flexible without schema migrations for every new feature. Each `key` is a namespace. Fetch all settings for a tenant with a single `SELECT * FROM configurations WHERE tenant_id = $1`.

---

## 10 · `msg_templates`

This is the most layered table. Here is the **full structure** designed for both backend storage and REST API views.

```sql
CREATE TABLE msg_templates (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id        UUID REFERENCES tenants(id) ON DELETE CASCADE,
                   -- NULL = platform-level template (created by developer)
  name             TEXT NOT NULL,                 -- snake_case, e.g. "order_confirmation"
  channel          TEXT NOT NULL DEFAULT 'whatsapp'
                     CHECK (channel IN ('whatsapp','email')),

  -- ── WhatsApp Meta fields ──────────────────────────────────────
  meta_template_id TEXT,                          -- Meta's template ID after approval
  language         TEXT NOT NULL DEFAULT 'en',   -- 'en', 'hi', 'mr', etc.
  category         TEXT NOT NULL
                     CHECK (category IN ('marketing','utility','authentication')),
  status           TEXT NOT NULL DEFAULT 'draft'
                     CHECK (status IN ('draft','pending','approved','rejected','paused')),
  rejection_reason TEXT,                          -- populated by Meta webhook

  -- ── Template Body ─────────────────────────────────────────────
  header           JSONB,
  -- Shape: { "type": "text"|"image"|"video"|"document", "content": "..." }

  body             TEXT NOT NULL,
  -- Uses {{1}}, {{2}} Meta-style placeholders

  footer           TEXT,

  buttons          JSONB DEFAULT '[]',
  -- Shape: [{ "type": "quick_reply"|"call_to_action", "label": "Track Order", "value": "https://..." }]

  -- ── Variable Map (for backend substitution) ───────────────────
  variable_map     JSONB DEFAULT '{}',
  -- Shape: { "1": "customer_name", "2": "order_id", "3": "total_amount" }
  -- Maps placeholder index → field name from customer/order context

  -- ── Usage & Metadata ──────────────────────────────────────────
  is_system        BOOLEAN DEFAULT false,        -- true = created by developer, shared across tenants
  send_count       INTEGER DEFAULT 0,            -- total times this template was dispatched
  last_used_at     TIMESTAMPTZ,
  created_by       UUID REFERENCES accounts(id),
  created_at       TIMESTAMPTZ DEFAULT now(),
  updated_at       TIMESTAMPTZ DEFAULT now(),

  UNIQUE (tenant_id, name, channel)
);

CREATE INDEX idx_msg_templates_tenant ON msg_templates(tenant_id);
CREATE INDEX idx_msg_templates_status ON msg_templates(tenant_id, status);
```

---

### REST API Views for `msg_templates`

#### `GET /api/templates` — Tenant list view

```
Fields returned:
  id, name, channel, category, status, meta_template_id,
  language, body (truncated to 120 chars), header->>'type',
  send_count, last_used_at, created_at
```

**Example response row:**
```json
{
  "id": "tmpl-uuid",
  "name": "order_confirmation",
  "channel": "whatsapp",
  "category": "utility",
  "status": "approved",
  "meta_template_id": "1234567890",
  "language": "en",
  "body_preview": "Hi {{1}}, your order #{{2}} has been confirmed...",
  "send_count": 142,
  "last_used_at": "2026-08-10T14:30:00Z",
  "created_at": "2026-07-01T00:00:00Z"
}
```

#### `GET /api/templates/:id` — Full detail view

```
Fields returned: all columns, including full body, header JSONB,
buttons JSONB, variable_map JSONB, rejection_reason
```

#### `POST /api/templates` — Create & submit to Meta

```json
{
  "name": "birthday_offer",
  "channel": "whatsapp",
  "category": "marketing",
  "language": "en",
  "header": { "type": "text", "content": "🎂 Happy Birthday {{1}}!" },
  "body": "Celebrate with {{2}}% off. Code: {{3}}. Valid till {{4}}.",
  "footer": "Reply STOP to unsubscribe.",
  "buttons": [{ "type": "quick_reply", "label": "Shop Now" }],
  "variable_map": {
    "1": "customer_name",
    "2": "discount_value",
    "3": "promo_code",
    "4": "expiry_date"
  }
}
```

On `POST`, backend sets `status = 'pending'` and submits to Meta Cloud API. Webhook from Meta updates `status` + `meta_template_id`.

#### `POST /api/templates/:id/send` — Trigger a blast

```json
{
  "audience": "inactive_30d",      // or "all_customers", "segment_id"
  "variable_values": {
    "1": "{{ customer.name }}",
    "2": "{{ store.name }}",
    "3": "{{ promo.code }}"
  }
}
```

Backend resolves `variable_values` per customer at send time using the `variable_map` as the field-name dictionary.

---

### `msg_templates` — Key Design Decisions

| Decision | Rationale |
|---|---|
| `tenant_id` nullable | Platform-level system templates (created by dev) are shared; `is_system = true` |
| `variable_map` JSONB | Decouples the `{{1}}` placeholder from hardcoded logic — backend can swap in any field |
| `status` mirrors Meta states | `draft → pending → approved/rejected/paused` follows Meta template lifecycle exactly |
| `send_count` + `last_used_at` | Allows usage analytics without a separate table join |
| `channel` enum | Designed to extend to `email` without schema changes |
| `header`, `buttons` as JSONB | Matches Meta's flexible component structure cleanly |
| `UNIQUE(tenant_id, name, channel)` | Prevents duplicate template names per channel per store |

---

## 11 · `reviews`

```sql
CREATE TABLE reviews (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id   UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  product_id  UUID NOT NULL REFERENCES catalog(id) ON DELETE CASCADE,
  customer_id UUID REFERENCES accounts(id),
  rating      INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment     TEXT,
  images      TEXT[] DEFAULT '{}',
  status      TEXT NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at  TIMESTAMPTZ DEFAULT now(),
  updated_at  TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_reviews_tenant ON reviews(tenant_id);
CREATE INDEX idx_reviews_product ON reviews(product_id);
```

**Notes:**
- Tracks customer feedback and ratings on individual products.
- Includes a status workflow (`pending`, `approved`, `rejected`) so merchants can moderate reviews before they appear publicly.

---

## Cross-Table RLS Summary

```sql
-- Tenants can only see their own rows
CREATE POLICY tenant_isolation ON catalog
  USING (tenant_id = (SELECT tenant_id FROM accounts WHERE auth_uid = auth.uid()));

-- Developers (role='developer') bypass isolation
CREATE POLICY developer_bypass ON catalog
  USING ((SELECT role FROM accounts WHERE auth_uid = auth.uid()) = 'developer');
```

Same pattern applied to: `orders`, `transactions`, `subscriptions`, `configurations`, `msg_templates`, `categories`.

---

## Migration Order

```
1. accounts       (no FK deps)
2. tenants        (FK → accounts.owner_id)
3. subscriptions  (FK → tenants)
4. categories     (FK → tenants)
5. catalog        (FK → tenants, categories)
6. reviews        (FK → tenants, catalog, accounts)
7. orders         (FK → tenants, accounts)
8. transactions   (FK → tenants, orders)
9. promotions     (FK → tenants)
10. configurations (FK → tenants)
11. msg_templates (FK → tenants, accounts)
```

> [!WARNING]
> `tenants` and `accounts` have a circular FK (`tenants.owner_id → accounts.id` and `accounts.tenant_id → tenants.id`). Resolve by: creating `accounts` first without the FK constraint, then creating `tenants`, then adding the FK with `ALTER TABLE`.


