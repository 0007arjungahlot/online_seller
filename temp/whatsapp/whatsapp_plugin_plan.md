# Standalone WhatsApp Plugin Architecture & Implementation Blueprint
> **Target Project**: Separate / Standalone Supabase Instance  
> **Target Schema**: `00_Whatsapp`  
> **Main RPC Prefix**: `main_Whatsapp_`  
> **Helper RPC Prefix**: `helper_Whatsapp_`  
> **Frontend Host**: `wa-flow-builder_1.html`  
> **Media Bucket**: `images` (Public, Max 500KB, WEBP only, NO Video)

---

## 1. Executive Summary & Design Principles

This blueprint details the architecture for a standalone WhatsApp plugin designed to plug into any SaaS application.

### Key Operational Goals:
1. **Frontend-Centric Operations**: All day-to-day tasks (building flows, creating & editing templates, syncing Meta statuses, monitoring logs, sending messages, managing contacts) are executed 100% inside the frontend UI (`wa-flow-builder_1.html`).
2. **Minimal Meta Dashboard Contact**: Meta Dashboard is accessed **only once** during initial setup (to generate access token / WABA ID / Phone Number ID) or when updating credentials.
3. **Separate Supabase Instance**: The plugin runs in its own isolated Supabase database instance under schema `"00_Whatsapp"`.
4. **Strict Security Tiering**: Vault-touching & system functions are strictly isolated from user-callable frontend RPCs using `main_Whatsapp_` and `helper_Whatsapp_` naming conventions.
5. **Strict Media Constraints**:
   - Bucket Name: `images` (Public bucket in Supabase Storage).
   - Image Format: Strictly **`image/webp`** only.
   - Max Image Size: **500 KB** (512,000 bytes).
   - Video Support: **NONE** (Video uploads/sending explicitly prohibited).

---

## 2. Complete Database Schema: `"00_Whatsapp"` (9 Tables)

All tables reside within the dedicated `"00_Whatsapp"` PostgreSQL schema.

```
                         ┌─────────────────────────────┐
                         │   whatsapp_phone_numbers    │
                         │ (phone_number_id, waba, ...)│
                         └──────────────┬──────────────┘
                                        │ 1
                                        │
                                        │ N
   ┌───────────────────┬────────────────┼───────────────────┬───────────────────┐
   │                   │                │                   │                   │
   ▼                   ▼                ▼                   ▼                   ▼
┌───────────────┐ ┌───────────┐ ┌───────────────┐   ┌───────────────┐   ┌───────────────┐
│tenant_phone_  │ │ wa_flows  │ │ wa_templates  │   │   wa_media    │   │wa_webhook_    │
│    numbers    │ │ (canvas)  │ │ (source of    │   │(media handles)│   │    events     │
└───────────────┘ └───────────┘ │    truth)     │   └───────────────┘   └───────────────┘
                                └───────┬───────┘
                                        │ Triggers
                                        ▼
                        templates_cache (JSONB column
                          on whatsapp_phone_numbers)

   ┌────────────────────────────────────┬────────────────────────────────────┐
   │                                    │                                    │
   ▼                                    ▼                                    ▼
┌─────────────────────────┐   ┌──────────────────────────┐   ┌──────────────────────────┐
│       wa_contacts       │   │       wa_messages        │   │       wa_flow_runs       │
│ (id, phone_id, wa_id)   │   │(id, contact_id, direction)   │(id, contact_id, state)   │
└─────────────────────────┘   └──────────────────────────┘   └──────────────────────────┘
```

---

### Table Specifications

#### 1. `"00_Whatsapp".whatsapp_phone_numbers`
Stores connected WhatsApp Business Phone Numbers and auto-synced template cache.
- `phone_number_id` (TEXT, PRIMARY KEY) — Meta Phone Number ID (e.g. `'100609346382101'`).
- `waba_id` (TEXT, NOT NULL) — WhatsApp Business Account ID.
- `business_id` (TEXT) — Meta Business Manager ID.
- `display_phone_number` (TEXT, NOT NULL) — Formatted phone number (e.g. `'+1 555 123 4567'`).
- `verified_name` (TEXT, NOT NULL) — Meta-verified business display name.
- `vault_secret_id` (UUID) — Pointer to secret token in Supabase Vault (never stores raw token).
- `status` (TEXT, DEFAULT `'connected'`) — State: `'connected'`, `'disconnected'`, `'flagged'`, `'banned'`.
- `quality_rating` (TEXT, DEFAULT `'GREEN'`) — Rating: `'GREEN'`, `'YELLOW'`, `'RED'`, `'UNKNOWN'`.
- `messaging_limit_tier` (TEXT, DEFAULT `'TIER_250'`) — Limits: `'TIER_250'`, `'TIER_1K'`, `'TIER_10K'`, `'TIER_100K'`, `'UNLIMITED'`.
- `templates_cache` (JSONB, DEFAULT `'{}'`) — Auto-synced dictionary of all active templates.
- `created_at` / `updated_at` (TIMESTAMPTZ, DEFAULT `now()`).

#### 2. `"00_Whatsapp".tenant_phone_numbers`
Junction table mapping SaaS Tenants to connected phone numbers.
- `tenant_id` (UUID, NOT NULL) — SaaS Tenant ID.
- `phone_number_id` (TEXT, NOT NULL, REFERENCES `"00_Whatsapp".whatsapp_phone_numbers`).
- `role` (TEXT, DEFAULT `'owner'`) — Role: `'owner'`, `'admin'`, `'operator'`.
- **Primary Key**: `(tenant_id, phone_number_id)`.

#### 3. `"00_Whatsapp".wa_flows`
Saved flow canvas definitions built visually in `wa-flow-builder_1.html`.
- `id` (UUID, PRIMARY KEY, DEFAULT `gen_random_uuid()`).
- `phone_number_id` (TEXT, NOT NULL, REFERENCES `"00_Whatsapp".whatsapp_phone_numbers`).
- `name` (TEXT, NOT NULL) — Flow display name.
- `flow_data` (JSONB, NOT NULL) — Complete node, edge, and canvas JSON state export.
- `is_active` (BOOLEAN, DEFAULT `true`).
- `version` (TEXT, DEFAULT `'1.0.0'`).
- `created_at` / `updated_at` (TIMESTAMPTZ).

#### 4. `"00_Whatsapp".wa_templates`
Source of truth for Meta WhatsApp message templates.
- `id` (UUID, PRIMARY KEY, DEFAULT `gen_random_uuid()`).
- `phone_number_id` (TEXT, NOT NULL, REFERENCES `"00_Whatsapp".whatsapp_phone_numbers`).
- `name` (TEXT, NOT NULL) — Snake-case identifier (e.g. `'order_confirmation'`).
- `category` (TEXT, CHECK: `'MARKETING'`, `'UTILITY'`, `'AUTHENTICATION'`).
- `language` (TEXT, DEFAULT `'en_US'`).
- `components` (JSONB, NOT NULL) — Header, Body, Footer, Buttons JSON array (No video headers).
- `status` (TEXT, DEFAULT `'DRAFT'`, CHECK: `'DRAFT'`, `'PENDING'`, `'APPROVED'`, `'REJECTED'`, `'PAUSED'`).
- `meta_template_id` (TEXT) — ID generated by Meta upon submission.
- `rejected_reason` (TEXT) — Rejection note from Meta if applicable.
- `created_at` / `updated_at` (TIMESTAMPTZ).
- **Unique Constraint**: `(phone_number_id, name, language)`.

#### 5. `"00_Whatsapp".wa_contacts`
End-user phone contacts who interact with the WhatsApp business number.
- `id` (UUID, PRIMARY KEY, DEFAULT `gen_random_uuid()`).
- `phone_number_id` (TEXT, NOT NULL, REFERENCES `"00_Whatsapp".whatsapp_phone_numbers`).
- `wa_id` (TEXT, NOT NULL) — End-user WhatsApp ID / E.164 phone number without `+`.
- `name` (TEXT) — Contact display name.
- `variables` (JSONB, DEFAULT `'{}'`) — Custom user variables collected during flow executions.
- `last_inbound_at` (TIMESTAMPTZ, DEFAULT `now()`).
- `created_at` / `updated_at` (TIMESTAMPTZ).
- **Unique Constraint**: `(phone_number_id, wa_id)`.

#### 6. `"00_Whatsapp".wa_messages`
Log of all inbound and outbound WhatsApp messages.
- `id` (UUID, PRIMARY KEY, DEFAULT `gen_random_uuid()`).
- `phone_number_id` (TEXT, NOT NULL, REFERENCES `"00_Whatsapp".whatsapp_phone_numbers`).
- `contact_id` (UUID, NOT NULL, REFERENCES `"00_Whatsapp".wa_contacts`).
- `direction` (TEXT, CHECK: `'inbound'`, `'outbound'`).
- `wa_message_id` (TEXT) — Meta message ID (`wamid.hbg...`).
- `msg_type` (TEXT, DEFAULT `'text'`, CHECK: `'text'`, `'image'`, `'document'`, `'audio'`, `'interactive'`, `'template'`, `'flow'`, `'button'`, `'reaction'`) — **NO video type**.
- `content` (JSONB, NOT NULL) — Message body or payload structure.
- `status` (TEXT, DEFAULT `'sent'`, CHECK: `'sent'`, `'delivered'`, `'read'`, `'failed'`, `'received'`).
- `created_at` (TIMESTAMPTZ).

#### 7. `"00_Whatsapp".wa_flow_runs`
Per-contact flow execution position and state tracker.
- `id` (UUID, PRIMARY KEY, DEFAULT `gen_random_uuid()`).
- `phone_number_id` (TEXT, NOT NULL, REFERENCES `"00_Whatsapp".whatsapp_phone_numbers`).
- `contact_id` (UUID, NOT NULL, REFERENCES `"00_Whatsapp".wa_contacts`).
- `flow_id` (UUID, NOT NULL, REFERENCES `"00_Whatsapp".wa_flows`).
- `current_node_id` (TEXT) — Active canvas node identifier.
- `state` (JSONB, DEFAULT `'{}'`) — Step state & variables.
- `run_status` (TEXT, DEFAULT `'active'`, CHECK: `'active'`, `'completed'`, `'failed'`, `'paused'`).
- `created_at` / `updated_at` (TIMESTAMPTZ).

#### 8. `"00_Whatsapp".wa_media` *(Updated: WEBP & 500KB Rule)*
Stores uploaded media handles and headers.
- `id` (UUID, PRIMARY KEY, DEFAULT `gen_random_uuid()`).
- `phone_number_id` (TEXT, NOT NULL, REFERENCES `"00_Whatsapp".whatsapp_phone_numbers`).
- `meta_media_id` (TEXT, NOT NULL) — Media handle returned by Meta Graph API.
- `media_type` (TEXT, CHECK: `'image'`, `'document'`, `'audio'`) — **NO video**.
- `file_url` (TEXT) — URL in public Supabase storage bucket `images`.
- `mime_type` (TEXT, CHECK: `mime_type IN ('image/webp', 'application/pdf', 'audio/aac', 'audio/mp4', 'audio/mpeg', 'audio/ogg')`).
- `file_size` (INTEGER, CHECK: `file_size <= 512000` for images) — Max size 500KB (512,000 bytes).
- `created_at` (TIMESTAMPTZ).

#### 9. `"00_Whatsapp".wa_webhook_events`
Audit trail for raw inbound webhooks from Meta.
- `id` (UUID, PRIMARY KEY, DEFAULT `gen_random_uuid()`).
- `phone_number_id` (TEXT) — Extracted phone number ID.
- `event_type` (TEXT) — E.g. `'message'`, `'status'`, `'template_status_update'`, `'phone_number_quality_update'`.
- `payload` (JSONB, NOT NULL) — Raw JSON payload received from Meta.
- `processed` (BOOLEAN, DEFAULT `true`).
- `created_at` (TIMESTAMPTZ).

---

## 3. Storage Bucket Specification (`images`)

- **Bucket Identifier**: `images`
- **Public Access**: `true` (Public read URL for Meta media dispatches)
- **File Size Limit**: `512000` bytes (500 KB)
- **Allowed MIME Types**: `['image/webp']` for image uploads.
- **Security Policy**:
  - `INSERT`: Authenticated users with active tenant phone access.
  - `SELECT`: Public access (`true`).

---

## 4. Row-Level Security (RLS) & Helper Functions

### Helper Functions in `"00_Whatsapp"`

1. **`"00_Whatsapp".jwt_tenant_ids()`**
   - Returns: `UUID[]`
   - Purpose: Extracts tenant UUID claims from JWT (`auth.jwt() -> 'app_metadata' -> 'tenant_ids'`) or session context.

2. **`"00_Whatsapp".has_phone_access(p_phone_number_id TEXT)`**
   - Returns: `BOOLEAN`
   - Purpose: Checks if `p_phone_number_id` exists in `"00_Whatsapp".tenant_phone_numbers` for any tenant ID returned by `jwt_tenant_ids()`.

### Table Policy Matrix

| Table | Policy Type | Allowed Operations | Condition / Gate |
|---|---|---|---|
| `whatsapp_phone_numbers` | SELECT | Read Only | `has_phone_access(phone_number_id)` |
| `tenant_phone_numbers` | SELECT | Read Only | `tenant_id = ANY(jwt_tenant_ids())` |
| `wa_flows` | CRUD | Select, Insert, Update, Delete | `has_phone_access(phone_number_id)` |
| `wa_templates` | CRUD | Select, Insert, Update, Delete | `has_phone_access(phone_number_id)` |
| `wa_contacts` | SELECT | Read Only | `has_phone_access(phone_number_id)` |
| `wa_messages` | SELECT | Read Only | `has_phone_access(phone_number_id)` |
| `wa_flow_runs` | SELECT | Read Only | `has_phone_access(phone_number_id)` |
| `wa_media` | SELECT/INSERT | Read & Create handles | `has_phone_access(phone_number_id)` |
| `wa_webhook_events` | NONE | Restricted to service_role | System log only |

---

## 5. RPC Functions Specifications (Complete List)

Functions are strictly separated by execution tier and naming convention.

### A. Main Tier RPCs (`main_Whatsapp_...`) — 10 Functions
> **Privilege**: Callable by Authenticated session (Anon / Logged-in user)  
> **Security**: Internally validates `has_phone_access` / tenant claims before execution. Never returns or touches access token secrets.

1. **`"00_Whatsapp".main_Whatsapp_get_tenant_phone_numbers()`**: List all connected numbers accessible by tenant.
2. **`"00_Whatsapp".main_Whatsapp_claim_phone_number(p_phone_number_id, p_tenant_id)`**: Link a phone number to tenant.
3. **`"00_Whatsapp".main_Whatsapp_get_wa_flows(p_phone_number_id)`**: List all saved flows for active phone number.
4. **`"00_Whatsapp".main_Whatsapp_upsert_wa_flow(p_id, p_phone_number_id, p_name, p_flow_data, p_is_active, p_version)`**: Save/update flow canvas diagram.
5. **`"00_Whatsapp".main_Whatsapp_delete_wa_flow(p_flow_id, p_phone_number_id)`**: Delete a flow diagram.
6. **`"00_Whatsapp".main_Whatsapp_get_wa_templates(p_phone_number_id)`**: List all template drafts & approved templates.
7. **`"00_Whatsapp".main_Whatsapp_upsert_wa_template(p_id, p_phone_number_id, p_name, p_category, p_language, p_components, p_status)`**: Save/update draft template.
8. **`"00_Whatsapp".main_Whatsapp_delete_wa_template(p_template_id, p_phone_number_id)`**: Delete a draft template.
9. **`"00_Whatsapp".main_Whatsapp_get_wa_contacts(p_phone_number_id, p_limit, p_offset)`**: List contacts for inbox view.
10. **`"00_Whatsapp".main_Whatsapp_get_wa_messages(p_phone_number_id, p_contact_id, p_limit, p_offset)`**: List conversation message history for a contact.

---

### B. Helper Tier RPCs (`helper_Whatsapp_...`) — 13 Functions
> **Privilege**: Executable strictly by `service_role` (Edge Functions / Webhooks)  
> **Security**: `REVOKE EXECUTE ON FUNCTION ... FROM PUBLIC, anon, authenticated;`

1. **`"00_Whatsapp".helper_Whatsapp_upsert_wa_token(p_phone_number_id, p_access_token)`**: Save access token in Supabase Vault securely.
2. **`"00_Whatsapp".helper_Whatsapp_get_wa_token(p_phone_number_id)`**: Decrypt & return access token for Edge Functions.
3. **`"00_Whatsapp".helper_Whatsapp_disconnect_wa_phone(p_phone_number_id)`**: Wipe token secret & mark status disconnected.
4. **`"00_Whatsapp".helper_Whatsapp_upsert_wa_contact(p_phone_number_id, p_wa_id, p_name, p_variables)`**: Ingress contact profile updater.
5. **`"00_Whatsapp".helper_Whatsapp_log_wa_message(p_phone_number_id, p_contact_id, p_direction, p_wa_message_id, p_msg_type, p_content, p_status)`**: Log message.
6. **`"00_Whatsapp".helper_Whatsapp_update_message_status(p_wa_message_id, p_status)`**: Update status (`sent` -> `delivered` -> `read` / `failed`) on webhook callback.
7. **`"00_Whatsapp".helper_Whatsapp_update_template_status(p_phone_number_id, p_name, p_language, p_status, p_meta_template_id, p_rejected_reason)`**: Update template status on webhook callback.
8. **`"00_Whatsapp".helper_Whatsapp_update_phone_quality(p_phone_number_id, p_quality_rating, p_messaging_limit_tier)`**: Update quality rating & tier on webhook callback.
9. **`"00_Whatsapp".helper_Whatsapp_log_webhook_event(p_phone_number_id, p_event_type, p_payload)`**: Log raw webhook event to audit table.
10. **`"00_Whatsapp".helper_Whatsapp_upsert_wa_media(p_phone_number_id, p_meta_media_id, p_media_type, p_file_url, p_mime_type, p_file_size)`**: Record uploaded media handle (enforces WEBP & <=500KB for images).
11. **`"00_Whatsapp".helper_Whatsapp_upsert_flow_run(p_phone_number_id, p_contact_id, p_flow_id, p_current_node_id, p_state, p_run_status)`**: Track flow state position.
12. **`"00_Whatsapp".helper_Whatsapp_link_tenant_phone(p_tenant_id, p_phone_number_id, p_role)`**: Link tenant number on onboarding.
13. **`"00_Whatsapp".helper_Whatsapp_unlink_tenant_phone(p_tenant_id, p_phone_number_id)`**: Remove tenant number linkage.

---

### C. Trigger-Driven Cache Mechanism

#### `"00_Whatsapp".refresh_templates_cache()`
- **Event**: `AFTER INSERT OR UPDATE OR DELETE ON "00_Whatsapp".wa_templates`
- **Action**: Aggregates all templates for the affected `phone_number_id` into a JSON dictionary and updates `"00_Whatsapp".whatsapp_phone_numbers.templates_cache`.

---

## 6. Supabase Edge Functions Architecture (7 Functions)

```
 ┌───────────────────────┐
 │ onboard-phone-number  │ ──► helper_Whatsapp_upsert_wa_token + helper_Whatsapp_link_tenant_phone
 └───────────────────────┘
 ┌───────────────────────┐
 │    webhook-receive    │ ──► Multi-tenant webhooks ──► Update messages/templates/quality
 └───────────────────────┘
 ┌───────────────────────┐
 │     send-message      │ ──► Verify access ──► helper_Whatsapp_get_wa_token ──► Meta Graph API
 └───────────────────────┘
 ┌───────────────────────┐
 │    submit-template    │ ──► Verify access ──► helper_Whatsapp_get_wa_token ──► Meta Graph API
 └───────────────────────┘
 ┌───────────────────────┐
 │    delete-template    │ ──► Verify access ──► helper_Whatsapp_get_wa_token ──► Meta Graph API
 └───────────────────────┘
 ┌───────────────────────┐
 │     sync-templates    │ ──► Verify access ──► helper_Whatsapp_get_wa_token ──► Meta Graph API
 └───────────────────────┘
 ┌───────────────────────┐
 │     upload-media      │ ──► Enforce WEBP & <=500KB ──► Upload to bucket `images` ──► Meta API
 └───────────────────────┘
```

1. **`onboard-phone-number`**: Receives 1-time setup data -> stores secret via `helper_Whatsapp_upsert_wa_token` -> registers number record -> links tenant.
2. **`webhook-receive`**: Single ingress endpoint for Meta webhooks (`messages`, `statuses`, `template_status_update`, `phone_number_quality_update`).
3. **`send-message`**: Verifies user access -> gets token -> sends message via Graph API (`/v18.0/{phone_number_id}/messages`) -> logs to `wa_messages`.
4. **`submit-template`**: Verifies access -> gets token -> POSTs draft template to Meta (`/v18.0/{waba_id}/message_templates`) -> updates template status to `PENDING`.
5. **`delete-template`**: Verifies access -> gets token -> DELETEs template from Meta (`/v18.0/{waba_id}/message_templates?name=...`) -> removes local template row.
6. **`sync-templates`**: Verifies access -> gets token -> GETs templates from Meta -> updates `"00_Whatsapp".wa_templates` statuses & re-triggers cache refresh.
7. **`upload-media`**:
   - Rejects video files completely.
   - Validates image file size (`<= 500 KB / 512,000 bytes`).
   - Validates MIME type (`image/webp` strictly).
   - Uploads to public bucket `images`.
   - Dispatches file URL to Meta Graph API (`/v18.0/{phone_number_id}/media`) to obtain `meta_media_id` handle.

---

## 7. Frontend Integration Blueprint (`wa-flow-builder_1.html`)

### 1. Onboarding Button & Modal
- Dedicated **"+ Onboard New Tenant / Connect Phone"** primary button in toolbar & menu.
- **Form Inputs**:
  - `Tenant ID` (UUID / text selector)
  - `WhatsApp Phone Number ID` (`phone_number_id`)
  - `WABA ID` (`waba_id`)
  - `Meta Business Manager ID` (`business_id`)
  - `Display Phone Number` (e.g. `+1 555 123 4567`)
  - `Verified Business Name` (e.g. `Acme Store`)
  - `Permanent Access Token` (`access_token`)
  - `Webhook Verification Token`
- **Actions**:
  - "Test Connection" (validates credentials with Meta Graph API test call).
  - "Save & Onboard Tenant" (dispatches payload to `onboard-phone-number` Edge Function).

### 2. Tenant & Phone Selector
- Active Phone Number switcher dropdown in header.
- Displays: Active number, display name, WABA ID, quality rating badge, messaging limit.
- Automatically reloads flows and template cache when switching active number.

### 3. Template Manager Modal / Drawer
- Full template editor UI inside `wa-flow-builder_1.html`:
  - List existing templates for active phone number with status badges (`DRAFT`, `PENDING`, `APPROVED`, `REJECTED`).
  - Template Builder form: Name, Category, Language, Header (Text / WEBP Image only, NO Video), Body (with `{{1}}`, `{{2}}` variables), Footer, Buttons (Quick Reply / CTA).
  - **"Upload Header WebP Image (Max 500KB)"** input -> validates WEBP format & file size before dispatching to `upload-media` Edge Function.
  - **"Submit to Meta for Approval"** button -> calls `submit-template` Edge Function.
  - **"Delete Template"** button -> calls `delete-template` Edge Function.
  - **"Sync Templates from Meta"** button -> calls `sync-templates` Edge Function.

### 4. Visual Flow Persistence
- **"Save Flow"** button -> invokes `main_Whatsapp_upsert_wa_flow`.
- **"Load Flow"** dropdown -> calls `main_Whatsapp_get_wa_flows`.
- **"Delete Flow"** button -> calls `main_Whatsapp_delete_wa_flow`.

### 5. Live Conversation Inbox & Simulation Dock
- **Live Chat / Inbox Drawer**: Displays contacts (`main_Whatsapp_get_wa_contacts`) and message history (`main_Whatsapp_get_wa_messages`).
- Test sending flows or templates to a test WhatsApp number directly from UI via `send-message` Edge Function.
