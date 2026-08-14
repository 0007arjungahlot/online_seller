Here is the complete structural architecture for all **Main (Aggregator)** and **Helper** RPCs across the platform.

The system is organized into **3 primary portals** (Developer, Merchant Owner/Staff, Customer Storefront) plus **1 System Engine**.

---

## 1. Developer Portal Domain (Platform Admin)

Used by your internal team to monitor platform health, manage tenants, inspect subscriptions, and manage global message templates across all stores.

### Main Aggregator RPCs
1. `rpc_get_developer_dashboard`
   - **Purpose**: Loads the entire platform developer dashboard in a single network request.
   - **Calls Helpers**:
     - `_get_platform_system_metrics`
     - `_get_recent_tenant_signups`
     - `_get_platform_revenue_summary`
     - `_get_system_alert_logs`

2. `rpc_manage_tenant_status`
   - **Purpose**: Atomically locks, suspends, or activates a tenant and updates their subscription state.
   - **Calls Helpers**:
     - `_verify_developer_permissions`
     - `_update_tenant_status`
     - `_log_platform_audit_event`

3. `rpc_publish_global_msg_template`
   - **Purpose**: Creates or updates a system-wide WhatsApp/Email template (`is_system = true`) for all merchants.
   - **Calls Helpers**:
     - `_verify_developer_permissions`
     - `_upsert_system_msg_template`

---

### Internal Helper RPCs (`1_platform` / internal)
- `_verify_developer_permissions`: Validates that `auth.uid()` has `role = 'developer'` in `1_platform.users`.
- `_get_platform_system_metrics`: Aggregates total stores, active users, total orders platform-wide, and active WhatsApp blasts.
- `_get_recent_tenant_signups`: Fetches the last N registered stores with owner details.
- `_get_platform_revenue_summary`: Summarizes SaaS subscription revenue (Monthly Recurring Revenue / Annual Recurring Revenue).
- `_get_system_alert_logs`: Retrieves platform errors, failed Razorpay/Cashfree webhook attempts, and WhatsApp Meta API rejection logs.
- `_log_platform_audit_event`: Writes developer administrative actions to an audit log.

---

## 2. Merchant Store Owner & Staff Portal Domain

Used by store owners and staff to manage catalog, process orders, review customers, track inventory, and send marketing blasts.

### Main Aggregator RPCs
1. `rpc_get_merchant_dashboard`
   - **Purpose**: Single atomic load for the merchant's store dashboard on login.
   - **Calls Helpers**:
     - `_get_store_kpi_summary`
     - `_get_recent_store_orders`
     - `_get_low_stock_alerts`
     - `_get_pending_customer_requests`

2. `rpc_process_order_fulfillment`
   - **Purpose**: Updates order status (e.g., `placed` ➔ `confirmed` ➔ `shipped`), updates tracking info, and triggers automated WhatsApp customer notification.
   - **Calls Helpers**:
     - `_update_order_status_history`
     - `_fetch_whatsapp_template_for_event`
     - `_queue_outbound_whatsapp_message`

3. `rpc_apply_customer_loyalty_credits`
   - **Purpose**: Manually awards or deducts loyalty credits for a customer and logs a billing transaction.
   - **Calls Helpers**:
     - `_update_customer_credit_balance`
     - `_record_credit_transaction`

4. `rpc_trigger_whatsapp_blast`
   - **Purpose**: Triggers a marketing blast using an approved template to a target customer segment (e.g., VIPs, inactive > 30 days).
   - **Calls Helpers**:
     - `_segment_customer_phone_list`
     - `_increment_msg_template_send_count`

---

### Internal Helper RPCs (`2_store` & `3_customers`)
- `_get_store_kpi_summary`: Calculates store sales today/this month, order counts, average order value, and active product counts.
- `_get_recent_store_orders`: Fetches top N recent orders with formatted status and buyer info.
- `_get_low_stock_alerts`: Lists items in `catalog` where `stock_qty <= 5` or `stock_status` is `limited`/`out_of_stock`.
- `_get_pending_customer_requests`: Aggregates customer out-of-stock restock requests for popular items.
- `_update_order_status_history`: Appends new status + timestamp into `orders.status_history` JSONB array.
- `_update_customer_credit_balance`: Atomically adjusts `customers.credits_balance`.
- `_record_credit_transaction`: Inserts a `credit_earn` or `credit_redeem` record into `4_billing.transactions`.
- `_segment_customer_phone_list`: Filters customer phone numbers based on tags, order count, or last active date.
- `_increment_msg_template_send_count`: Updates `send_count` and `last_used_at` on `5_communications.msg_templates`.

---

## 3. Customer Storefront Domain (End Buyer)

Used by end buyers browsing the storefront via WhatsApp or Web. Identified by phone number; no password login required.

### Main Aggregator RPCs
1. `rpc_get_storefront_init`
   - **Purpose**: Single atomic load when a customer opens a merchant's store URL (`/s/sharma-bazaar`).
   - **Calls Helpers**:
     - `_get_tenant_branding_config`
     - `_get_active_categories`
     - `_get_featured_catalog_items`
     - `_get_customer_session_state` (if phone number is present in session)

2. `rpc_checkout_place_order`
   - **Purpose**: Atomically validates stock, calculates discounts/taxes/credits, creates customer record if new, places order, updates stock levels, and records transaction.
   - **Calls Helpers**:
     - `_get_or_create_customer_by_phone`
     - `_validate_and_deduct_catalog_stock`
     - `_validate_and_apply_promo_code`
     - `_calculate_loyalty_credits_redemption`
     - `_create_order_record`
     - `_record_order_payment_transaction`

3. `rpc_submit_product_restock_request`
   - **Purpose**: Allows a buyer to request a notification when a sold-out item is restocked.
   - **Calls Helpers**:
     - `_get_or_create_customer_by_phone`
     - `_append_customer_product_request`

---

### Internal Helper RPCs (`2_store` & `3_customers`)
- `_get_tenant_branding_config`: Fetches store name, logo, primary color, and social links from `configurations`.
- `_get_active_categories`: Fetches category taxonomy tree for the tenant.
- `_get_featured_catalog_items`: Retrieves active catalog items with discounts and WEBP image arrays.
- `_get_customer_session_state`: Reads buyer cart, wishlist, saved addresses, and credits balance for a given phone number.
- `_get_or_create_customer_by_phone`: Finds existing customer by `(tenant_id, phone)` or creates a new record if first-time buyer.
- `_validate_and_deduct_catalog_stock`: Ensures all items in cart have sufficient stock and reduces `stock_qty` atomically.
- `_validate_and_apply_promo_code`: Verifies code expiry, usage limits, minimum order value, and increments `used_count`.
- `_calculate_loyalty_credits_redemption`: Converts redeemed credits to rupee discount based on tenant configuration ratios.
- `_create_order_record`: Inserts the final payload into `3_customers.orders`.
- `_append_customer_product_request`: Appends restock request object into `customers.requests` JSONB array.

---

## 4. System & Integration Domain (Webhooks & Auth)

Used by backend webhooks (Supabase Auth, Razorpay/Cashfree, Meta WhatsApp Webhooks).

### Main Aggregator RPCs
1. `rpc_handle_supabase_user_signup`
   - **Purpose**: Trigger function run when a new user signs up via Supabase Auth. Syncs `auth.users` into `1_platform.users`.
   - **Calls Helpers**:
     - `_create_platform_user_entry`

2. `rpc_handle_meta_whatsapp_webhook`
   - **Purpose**: Receives template status updates (approved/rejected) or customer WhatsApp response callbacks.
   - **Calls Helpers**:
     - `_update_msg_template_status`
     - `_log_whatsapp_inbound_reply`

3. `rpc_handle_payment_gateway_webhook`
   - **Purpose**: Process Razorpay/Cashfree webhooks for subscription billing or order payments.
   - **Calls Helpers**:
     - `_update_transaction_status`
     - `_update_tenant_subscription_period`

---

### Internal Helper RPCs (`1_platform`, `4_billing`, `5_communications`)
- `_create_platform_user_entry`: Maps `auth_uid`, `email`, `name`, `role` into `1_platform.users`.
- `_update_msg_template_status`: Updates Meta template status (`approved`/`rejected`) and records `rejection_reason` if failed.
- `_update_transaction_status`: Marks transaction as `completed` or `failed` by `gateway_ref`.
- `_update_tenant_subscription_period`: Extends `current_period_end` date on `subscriptions` upon successful payment.

---

## Summary Diagram of RPC Execution Flow

```
                               ┌──────────────────────────────────────────────┐
                               │            FRONTEND / API CLIENT             │
                               └──────────────────────┬───────────────────────┘
                                                      │ 1 single .rpc() call
                                                      ▼
 ┌────────────────────────────────────────────────────────────────────────────────────────────────────────┐
 │ MAIN RPC AGGREGATOR (e.g. get_developer_portal_data / rpc_get_storefront_init)                       │
 │  - Verifies Security & Roles                                                                           │
 │  - Begins Atomic Transaction                                                                           │
 └───────┬────────────────────────────┬────────────────────────────┬────────────────────────────┬─────────┘
         │                            │                            │                            │
         ▼                            ▼                            ▼                            ▼
┌──────────────────┐         ┌──────────────────┐         ┌──────────────────┐         ┌──────────────────┐
│ Helper RPC 1     │         │ Helper RPC 2     │         │ Helper RPC 3     │         │ Helper RPC 4     │
│ (Fetch Stats)    │         │ (Fetch Catalog)  │         │ (Validate Stock) │         │ (Fetch Config)   │
└────────┬─────────┘         └────────┬─────────┘         └────────┬─────────┘         └────────┬─────────┘
         │                            │                            │                            │
         └────────────────────────────┴──────────────┬─────────────┴────────────────────────────┘
                                                     │ Aggregate into single JSONB
                                                     ▼
                               ┌──────────────────────────────────────────────┐
                               │           FINAL COMPOSITE PAYLOAD            │
                               │ { "stats": ..., "catalog": ..., "config":.. }│
                               └──────────────────────────────────────────────┘
```

This clean architecture keeps your SQL code modular, enforces strict security boundaries, and gives your React/Next.js frontend maximum speed and simplicity.