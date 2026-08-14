-- ============================================================
-- 01_tables_and_indexes.sql
-- Subsystem: Standalone Multi-Tenant WhatsApp Plugin
-- Target Schema: "00_Whatsapp"
-- ============================================================

-- ------------------------------------------------------------
-- 1. Create Schema
-- ------------------------------------------------------------
CREATE SCHEMA IF NOT EXISTS "00_Whatsapp";

-- ------------------------------------------------------------
-- 2. Create Tables in "00_Whatsapp" Schema
-- ------------------------------------------------------------

-- Table 1: whatsapp_phone_numbers
CREATE TABLE IF NOT EXISTS "00_Whatsapp".whatsapp_phone_numbers (
  phone_number_id       TEXT PRIMARY KEY,                     -- Meta Phone Number ID (e.g. '100609346382101')
  waba_id               TEXT NOT NULL,                        -- WhatsApp Business Account ID
  business_id           TEXT,                                 -- Meta Business Manager ID
  display_phone_number TEXT NOT NULL,                        -- E.164 formatted number (e.g. '+1 555 123 4567')
  verified_name         TEXT NOT NULL,                        -- Meta verified business display name
  vault_secret_id       UUID,                                 -- Pointer to secret token in Supabase Vault (never store raw token)
  status                TEXT NOT NULL DEFAULT 'connected'
                          CHECK (status IN ('connected', 'disconnected', 'flagged', 'banned')),
  quality_rating        TEXT DEFAULT 'GREEN'
                          CHECK (quality_rating IN ('GREEN', 'YELLOW', 'RED', 'UNKNOWN')),
  messaging_limit_tier  TEXT DEFAULT 'TIER_250',              -- TIER_250, TIER_1K, TIER_10K, TIER_100K, UNLIMITED
  templates_cache       JSONB NOT NULL DEFAULT '{}'::jsonb,   -- Auto-synced template lookup dictionary
  created_at            TIMESTAMPTZ DEFAULT now(),
  updated_at            TIMESTAMPTZ DEFAULT now()
);

-- Table 2: tenant_phone_numbers (Junction table)
CREATE TABLE IF NOT EXISTS "00_Whatsapp".tenant_phone_numbers (
  tenant_id       UUID NOT NULL,                              -- SaaS Tenant ID
  phone_number_id TEXT NOT NULL REFERENCES "00_Whatsapp".whatsapp_phone_numbers(phone_number_id) ON DELETE CASCADE,
  role            TEXT NOT NULL DEFAULT 'owner'
                    CHECK (role IN ('owner', 'admin', 'operator')),
  created_at      TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (tenant_id, phone_number_id)
);

-- Table 3: wa_flows (Canvas saved diagrams)
CREATE TABLE IF NOT EXISTS "00_Whatsapp".wa_flows (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone_number_id TEXT NOT NULL REFERENCES "00_Whatsapp".whatsapp_phone_numbers(phone_number_id) ON DELETE CASCADE,
  name            TEXT NOT NULL,
  flow_data       JSONB NOT NULL DEFAULT '{}'::jsonb,         -- Canvas nodes, edges & metadata
  is_active       BOOLEAN DEFAULT true,
  version         TEXT DEFAULT '1.0.0',
  created_at      TIMESTAMPTZ DEFAULT now(),
  updated_at      TIMESTAMPTZ DEFAULT now()
);

-- Table 4: wa_templates (Source of truth for templates)
CREATE TABLE IF NOT EXISTS "00_Whatsapp".wa_templates (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone_number_id  TEXT NOT NULL REFERENCES "00_Whatsapp".whatsapp_phone_numbers(phone_number_id) ON DELETE CASCADE,
  name             TEXT NOT NULL,                             -- snake_case identifier (e.g. 'order_update')
  category         TEXT NOT NULL CHECK (category IN ('MARKETING', 'UTILITY', 'AUTHENTICATION')),
  language         TEXT NOT NULL DEFAULT 'en_US',
  components       JSONB NOT NULL DEFAULT '[]'::jsonb,        -- HEADER, BODY, FOOTER, BUTTONS
  status           TEXT NOT NULL DEFAULT 'DRAFT'
                     CHECK (status IN ('DRAFT', 'PENDING', 'APPROVED', 'REJECTED', 'PAUSED')),
  meta_template_id TEXT,                                      -- Meta internal template ID after submission
  rejected_reason  TEXT,
  created_at       TIMESTAMPTZ DEFAULT now(),
  updated_at       TIMESTAMPTZ DEFAULT now(),
  UNIQUE (phone_number_id, name, language)
);

-- Table 5: wa_contacts (End-user phone contacts)
CREATE TABLE IF NOT EXISTS "00_Whatsapp".wa_contacts (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone_number_id TEXT NOT NULL REFERENCES "00_Whatsapp".whatsapp_phone_numbers(phone_number_id) ON DELETE CASCADE,
  wa_id           TEXT NOT NULL,                              -- Phone number / WhatsApp ID (E.164 without '+')
  name            TEXT,
  variables       JSONB DEFAULT '{}'::jsonb,                 -- Custom variables collected during flow executions
  last_inbound_at TIMESTAMPTZ DEFAULT now(),
  created_at      TIMESTAMPTZ DEFAULT now(),
  updated_at      TIMESTAMPTZ DEFAULT now(),
  UNIQUE (phone_number_id, wa_id)
);

-- Table 6: wa_messages (Inbound & Outbound message logs - NO video type)
CREATE TABLE IF NOT EXISTS "00_Whatsapp".wa_messages (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone_number_id TEXT NOT NULL REFERENCES "00_Whatsapp".whatsapp_phone_numbers(phone_number_id) ON DELETE CASCADE,
  contact_id      UUID NOT NULL REFERENCES "00_Whatsapp".wa_contacts(id) ON DELETE CASCADE,
  direction       TEXT NOT NULL CHECK (direction IN ('inbound', 'outbound')),
  wa_message_id   TEXT,                                       -- Meta message ID (wamid.hbg...)
  msg_type        TEXT NOT NULL DEFAULT 'text'
                    CHECK (msg_type IN ('text', 'image', 'document', 'audio', 'interactive', 'template', 'flow', 'button', 'reaction')),
  content         JSONB NOT NULL DEFAULT '{}'::jsonb,
  status          TEXT NOT NULL DEFAULT 'sent'
                    CHECK (status IN ('sent', 'delivered', 'read', 'failed', 'received')),
  created_at      TIMESTAMPTZ DEFAULT now()
);

-- Table 7: wa_flow_runs (Per-contact position inside flow)
CREATE TABLE IF NOT EXISTS "00_Whatsapp".wa_flow_runs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone_number_id TEXT NOT NULL REFERENCES "00_Whatsapp".whatsapp_phone_numbers(phone_number_id) ON DELETE CASCADE,
  contact_id      UUID NOT NULL REFERENCES "00_Whatsapp".wa_contacts(id) ON DELETE CASCADE,
  flow_id         UUID NOT NULL REFERENCES "00_Whatsapp".wa_flows(id) ON DELETE CASCADE,
  current_node_id TEXT,
  state           JSONB DEFAULT '{}'::jsonb,                 -- Step variables & step history
  run_status      TEXT DEFAULT 'active'
                    CHECK (run_status IN ('active', 'completed', 'failed', 'paused')),
  created_at      TIMESTAMPTZ DEFAULT now(),
  updated_at      TIMESTAMPTZ DEFAULT now()
);

-- Table 8: wa_media (WebP images <=500KB stored in public bucket 'images', NO video)
CREATE TABLE IF NOT EXISTS "00_Whatsapp".wa_media (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone_number_id TEXT NOT NULL REFERENCES "00_Whatsapp".whatsapp_phone_numbers(phone_number_id) ON DELETE CASCADE,
  meta_media_id   TEXT NOT NULL,                              -- Media handle returned by Meta Graph API
  media_type      TEXT NOT NULL CHECK (media_type IN ('image', 'document', 'audio')), -- NO video allowed
  file_url        TEXT NOT NULL,                              -- Public storage URL in bucket 'images'
  mime_type       TEXT NOT NULL CHECK (mime_type IN ('image/webp', 'application/pdf', 'audio/aac', 'audio/mp4', 'audio/mpeg', 'audio/ogg')),
  file_size       INTEGER NOT NULL CHECK (file_size <= 512000), -- Max 500 KB (512,000 bytes)
  created_at      TIMESTAMPTZ DEFAULT now()
);

-- Table 9: wa_webhook_events (Raw audit log for webhooks)
CREATE TABLE IF NOT EXISTS "00_Whatsapp".wa_webhook_events (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone_number_id TEXT,
  event_type      TEXT NOT NULL,                              -- 'message', 'status', 'template_status_update', 'phone_number_quality_update'
  payload         JSONB NOT NULL DEFAULT '{}'::jsonb,
  processed       BOOLEAN DEFAULT true,
  created_at      TIMESTAMPTZ DEFAULT now()
);

-- ------------------------------------------------------------
-- 3. Indexes
-- ------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_tp_tenant ON "00_Whatsapp".tenant_phone_numbers(tenant_id);
CREATE INDEX IF NOT EXISTS idx_tp_phone ON "00_Whatsapp".tenant_phone_numbers(phone_number_id);

CREATE INDEX IF NOT EXISTS idx_wf_phone ON "00_Whatsapp".wa_flows(phone_number_id);
CREATE INDEX IF NOT EXISTS idx_wt_phone ON "00_Whatsapp".wa_templates(phone_number_id);
CREATE INDEX IF NOT EXISTS idx_wt_status ON "00_Whatsapp".wa_templates(phone_number_id, status);

CREATE INDEX IF NOT EXISTS idx_wc_phone_waid ON "00_Whatsapp".wa_contacts(phone_number_id, wa_id);

CREATE INDEX IF NOT EXISTS idx_wm_contact ON "00_Whatsapp".wa_messages(contact_id);
CREATE INDEX IF NOT EXISTS idx_wm_phone ON "00_Whatsapp".wa_messages(phone_number_id);
CREATE INDEX IF NOT EXISTS idx_wm_wamid ON "00_Whatsapp".wa_messages(wa_message_id);

CREATE INDEX IF NOT EXISTS idx_wfr_contact ON "00_Whatsapp".wa_flow_runs(contact_id);
CREATE INDEX IF NOT EXISTS idx_wfr_status ON "00_Whatsapp".wa_flow_runs(phone_number_id, run_status);

CREATE INDEX IF NOT EXISTS idx_wmedia_phone ON "00_Whatsapp".wa_media(phone_number_id);
CREATE INDEX IF NOT EXISTS idx_wwe_phone ON "00_Whatsapp".wa_webhook_events(phone_number_id);

-- ------------------------------------------------------------
-- 4. RLS Helper Functions & Policies in "00_Whatsapp"
-- ------------------------------------------------------------

-- Helper 1: jwt_tenant_ids()
CREATE OR REPLACE FUNCTION "00_Whatsapp".jwt_tenant_ids()
RETURNS UUID[]
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = "00_Whatsapp", public
AS $$
  SELECT ARRAY(
    SELECT jsonb_array_elements_text(COALESCE(auth.jwt() -> 'app_metadata' -> 'tenant_ids', '[]'::jsonb))::UUID
    UNION
    SELECT (auth.jwt() -> 'app_metadata' ->> 'tenant_id')::UUID
    WHERE auth.jwt() -> 'app_metadata' ->> 'tenant_id' IS NOT NULL
  );
$$;

-- Helper 2: has_phone_access(p_phone_number_id)
CREATE OR REPLACE FUNCTION "00_Whatsapp".has_phone_access(p_phone_number_id TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = "00_Whatsapp", public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM "00_Whatsapp".tenant_phone_numbers tp
    WHERE tp.phone_number_id = p_phone_number_id
      AND tp.tenant_id = ANY("00_Whatsapp".jwt_tenant_ids())
  );
$$;

-- Enable RLS on all 9 tables
ALTER TABLE "00_Whatsapp".whatsapp_phone_numbers ENABLE ROW LEVEL SECURITY;
ALTER TABLE "00_Whatsapp".tenant_phone_numbers   ENABLE ROW LEVEL SECURITY;
ALTER TABLE "00_Whatsapp".wa_flows               ENABLE ROW LEVEL SECURITY;
ALTER TABLE "00_Whatsapp".wa_templates           ENABLE ROW LEVEL SECURITY;
ALTER TABLE "00_Whatsapp".wa_contacts            ENABLE ROW LEVEL SECURITY;
ALTER TABLE "00_Whatsapp".wa_messages            ENABLE ROW LEVEL SECURITY;
ALTER TABLE "00_Whatsapp".wa_flow_runs           ENABLE ROW LEVEL SECURITY;
ALTER TABLE "00_Whatsapp".wa_media               ENABLE ROW LEVEL SECURITY;
ALTER TABLE "00_Whatsapp".wa_webhook_events      ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY select_whatsapp_phone_numbers ON "00_Whatsapp".whatsapp_phone_numbers
  FOR SELECT USING ("00_Whatsapp".has_phone_access(phone_number_id));

CREATE POLICY select_tenant_phone_numbers ON "00_Whatsapp".tenant_phone_numbers
  FOR SELECT USING (tenant_id = ANY("00_Whatsapp".jwt_tenant_ids()));

CREATE POLICY select_wa_flows ON "00_Whatsapp".wa_flows FOR SELECT USING ("00_Whatsapp".has_phone_access(phone_number_id));
CREATE POLICY insert_wa_flows ON "00_Whatsapp".wa_flows FOR INSERT WITH CHECK ("00_Whatsapp".has_phone_access(phone_number_id));
CREATE POLICY update_wa_flows ON "00_Whatsapp".wa_flows FOR UPDATE USING ("00_Whatsapp".has_phone_access(phone_number_id));
CREATE POLICY delete_wa_flows ON "00_Whatsapp".wa_flows FOR DELETE USING ("00_Whatsapp".has_phone_access(phone_number_id));

CREATE POLICY select_wa_templates ON "00_Whatsapp".wa_templates FOR SELECT USING ("00_Whatsapp".has_phone_access(phone_number_id));
CREATE POLICY insert_wa_templates ON "00_Whatsapp".wa_templates FOR INSERT WITH CHECK ("00_Whatsapp".has_phone_access(phone_number_id));
CREATE POLICY update_wa_templates ON "00_Whatsapp".wa_templates FOR UPDATE USING ("00_Whatsapp".has_phone_access(phone_number_id));
CREATE POLICY delete_wa_templates ON "00_Whatsapp".wa_templates FOR DELETE USING ("00_Whatsapp".has_phone_access(phone_number_id));

CREATE POLICY select_wa_contacts ON "00_Whatsapp".wa_contacts FOR SELECT USING ("00_Whatsapp".has_phone_access(phone_number_id));
CREATE POLICY select_wa_messages ON "00_Whatsapp".wa_messages FOR SELECT USING ("00_Whatsapp".has_phone_access(phone_number_id));
CREATE POLICY select_wa_flow_runs ON "00_Whatsapp".wa_flow_runs FOR SELECT USING ("00_Whatsapp".has_phone_access(phone_number_id));

CREATE POLICY select_wa_media ON "00_Whatsapp".wa_media FOR SELECT USING ("00_Whatsapp".has_phone_access(phone_number_id));
CREATE POLICY insert_wa_media ON "00_Whatsapp".wa_media FOR INSERT WITH CHECK ("00_Whatsapp".has_phone_access(phone_number_id));

-- Note: wa_webhook_events has NO public policy, accessible strictly by service_role
