-- ============================================================
-- 01_tables_and_indexes.sql
-- Subsystem: Standalone Multi-Tenant WhatsApp Plugin
-- Target Schema: "00_Whatsapp"
-- Includes: All 10 Tables, Indexes, RLS Policies, Storage, Schema Grants & Permissions
-- ============================================================

-- ------------------------------------------------------------
-- 1. Create Extensions & Schema
-- Supabase Vault is pre-enabled natively on Supabase Cloud.
-- ------------------------------------------------------------
DO $$ 
BEGIN 
  CREATE EXTENSION IF NOT EXISTS vault WITH SCHEMA vault;
EXCEPTION WHEN OTHERS THEN 
  RAISE NOTICE 'Vault is pre-installed natively by Supabase: %', SQLERRM;
END $$;

CREATE SCHEMA IF NOT EXISTS "00_Whatsapp";

-- ------------------------------------------------------------
-- 2. Schema Grants & Role Access Permissions
-- Custom (non-public) schemas require explicit grants for service_role,
-- authenticated, and anon roles to access tables and PostgREST.
-- ------------------------------------------------------------
GRANT USAGE ON SCHEMA "00_Whatsapp" TO service_role, authenticated, anon;

ALTER DEFAULT PRIVILEGES IN SCHEMA "00_Whatsapp"
  GRANT ALL ON TABLES TO service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA "00_Whatsapp"
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO authenticated, anon;

ALTER DEFAULT PRIVILEGES IN SCHEMA "00_Whatsapp"
  GRANT ALL ON SEQUENCES TO service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA "00_Whatsapp"
  GRANT EXECUTE ON FUNCTIONS TO service_role, postgres, authenticated, anon;

-- ------------------------------------------------------------
-- 3. Create All 10 Tables in "00_Whatsapp" Schema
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

-- Table 5: wa_contacts (End-user phone contacts & language preferences)
CREATE TABLE IF NOT EXISTS "00_Whatsapp".wa_contacts (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone_number_id TEXT NOT NULL REFERENCES "00_Whatsapp".whatsapp_phone_numbers(phone_number_id) ON DELETE CASCADE,
  wa_id           TEXT NOT NULL,                              -- Phone number / WhatsApp ID (E.164 without '+')
  name            TEXT,
  language        TEXT DEFAULT 'english',                     -- Customer preferred language in lowercase (e.g. 'english', 'hindi')
  variables       JSONB DEFAULT '{}'::jsonb,                 -- Custom variables collected during flow executions
  last_inbound_at TIMESTAMPTZ DEFAULT now(),
  created_at      TIMESTAMPTZ DEFAULT now(),
  updated_at      TIMESTAMPTZ DEFAULT now(),
  UNIQUE (phone_number_id, wa_id)
);

-- Ensure column exists if table was created previously
ALTER TABLE IF EXISTS "00_Whatsapp".wa_contacts
  ADD COLUMN IF NOT EXISTS language TEXT DEFAULT 'english';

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
  failure_reason  TEXT DEFAULT NULL,                          -- Plain-English diagnostic reason if message or auto-reply failed
  error_details   JSONB DEFAULT NULL,                         -- Raw Meta API error details / payload for debugging
  created_at      TIMESTAMPTZ DEFAULT now()
);

-- Ensure failure_reason and error_details exist if table was created previously
ALTER TABLE IF EXISTS "00_Whatsapp".wa_messages
  ADD COLUMN IF NOT EXISTS failure_reason TEXT DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS error_details JSONB DEFAULT NULL;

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

-- Table 10: wa_translations (Multi-language matrix per flow node)
CREATE TABLE IF NOT EXISTS "00_Whatsapp".wa_translations (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone_number_id TEXT NOT NULL REFERENCES "00_Whatsapp".whatsapp_phone_numbers(phone_number_id) ON DELETE CASCADE,
  flow_id         UUID NOT NULL REFERENCES "00_Whatsapp".wa_flows(id) ON DELETE CASCADE,
  node_id         TEXT NOT NULL,
  message_title   TEXT,
  english         TEXT NOT NULL,
  hindi           TEXT,
  created_at      TIMESTAMPTZ DEFAULT now(),
  updated_at      TIMESTAMPTZ DEFAULT now(),
  UNIQUE (phone_number_id, flow_id, node_id)
);

-- Ensure column exists if table was created previously
ALTER TABLE IF EXISTS "00_Whatsapp".wa_translations
  ADD COLUMN IF NOT EXISTS hindi TEXT;

-- ------------------------------------------------------------
-- 4. Indexes
-- ------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_tp_tenant ON "00_Whatsapp".tenant_phone_numbers(tenant_id);
CREATE INDEX IF NOT EXISTS idx_tp_phone ON "00_Whatsapp".tenant_phone_numbers(phone_number_id);

CREATE INDEX IF NOT EXISTS idx_wf_phone ON "00_Whatsapp".wa_flows(phone_number_id);
CREATE INDEX IF NOT EXISTS idx_wt_phone ON "00_Whatsapp".wa_templates(phone_number_id);
CREATE INDEX IF NOT EXISTS idx_wt_status ON "00_Whatsapp".wa_templates(phone_number_id, status);

CREATE INDEX IF NOT EXISTS idx_wc_phone_waid ON "00_Whatsapp".wa_contacts(phone_number_id, wa_id);
CREATE INDEX IF NOT EXISTS idx_contacts_lang ON "00_Whatsapp".wa_contacts(language);

CREATE INDEX IF NOT EXISTS idx_wm_contact ON "00_Whatsapp".wa_messages(contact_id);
CREATE INDEX IF NOT EXISTS idx_wm_phone ON "00_Whatsapp".wa_messages(phone_number_id);
CREATE INDEX IF NOT EXISTS idx_wm_wamid ON "00_Whatsapp".wa_messages(wa_message_id);

CREATE INDEX IF NOT EXISTS idx_wfr_contact ON "00_Whatsapp".wa_flow_runs(contact_id);
CREATE INDEX IF NOT EXISTS idx_wfr_status ON "00_Whatsapp".wa_flow_runs(phone_number_id, run_status);

CREATE INDEX IF NOT EXISTS idx_wmedia_phone ON "00_Whatsapp".wa_media(phone_number_id);
CREATE INDEX IF NOT EXISTS idx_wwe_phone ON "00_Whatsapp".wa_webhook_events(phone_number_id);

CREATE INDEX IF NOT EXISTS idx_trans_phone_flow ON "00_Whatsapp".wa_translations(phone_number_id, flow_id);
CREATE INDEX IF NOT EXISTS idx_trans_node ON "00_Whatsapp".wa_translations(node_id);

-- ------------------------------------------------------------
-- 5. RLS Helper Functions & Policies in "00_Whatsapp"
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

-- Enable RLS on all 10 tables
ALTER TABLE "00_Whatsapp".whatsapp_phone_numbers ENABLE ROW LEVEL SECURITY;
ALTER TABLE "00_Whatsapp".tenant_phone_numbers   ENABLE ROW LEVEL SECURITY;
ALTER TABLE "00_Whatsapp".wa_flows               ENABLE ROW LEVEL SECURITY;
ALTER TABLE "00_Whatsapp".wa_templates           ENABLE ROW LEVEL SECURITY;
ALTER TABLE "00_Whatsapp".wa_contacts            ENABLE ROW LEVEL SECURITY;
ALTER TABLE "00_Whatsapp".wa_messages            ENABLE ROW LEVEL SECURITY;
ALTER TABLE "00_Whatsapp".wa_flow_runs           ENABLE ROW LEVEL SECURITY;
ALTER TABLE "00_Whatsapp".wa_media               ENABLE ROW LEVEL SECURITY;
ALTER TABLE "00_Whatsapp".wa_webhook_events      ENABLE ROW LEVEL SECURITY;
ALTER TABLE "00_Whatsapp".wa_translations        ENABLE ROW LEVEL SECURITY;

-- Policies
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = '00_Whatsapp' AND tablename = 'whatsapp_phone_numbers' AND policyname = 'select_whatsapp_phone_numbers') THEN
    CREATE POLICY select_whatsapp_phone_numbers ON "00_Whatsapp".whatsapp_phone_numbers FOR SELECT USING ("00_Whatsapp".has_phone_access(phone_number_id));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = '00_Whatsapp' AND tablename = 'tenant_phone_numbers' AND policyname = 'select_tenant_phone_numbers') THEN
    CREATE POLICY select_tenant_phone_numbers ON "00_Whatsapp".tenant_phone_numbers FOR SELECT USING (tenant_id = ANY("00_Whatsapp".jwt_tenant_ids()));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = '00_Whatsapp' AND tablename = 'wa_flows' AND policyname = 'select_wa_flows') THEN
    CREATE POLICY select_wa_flows ON "00_Whatsapp".wa_flows FOR SELECT USING ("00_Whatsapp".has_phone_access(phone_number_id));
    CREATE POLICY insert_wa_flows ON "00_Whatsapp".wa_flows FOR INSERT WITH CHECK ("00_Whatsapp".has_phone_access(phone_number_id));
    CREATE POLICY update_wa_flows ON "00_Whatsapp".wa_flows FOR UPDATE USING ("00_Whatsapp".has_phone_access(phone_number_id));
    CREATE POLICY delete_wa_flows ON "00_Whatsapp".wa_flows FOR DELETE USING ("00_Whatsapp".has_phone_access(phone_number_id));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = '00_Whatsapp' AND tablename = 'wa_templates' AND policyname = 'select_wa_templates') THEN
    CREATE POLICY select_wa_templates ON "00_Whatsapp".wa_templates FOR SELECT USING ("00_Whatsapp".has_phone_access(phone_number_id));
    CREATE POLICY insert_wa_templates ON "00_Whatsapp".wa_templates FOR INSERT WITH CHECK ("00_Whatsapp".has_phone_access(phone_number_id));
    CREATE POLICY update_wa_templates ON "00_Whatsapp".wa_templates FOR UPDATE USING ("00_Whatsapp".has_phone_access(phone_number_id));
    CREATE POLICY delete_wa_templates ON "00_Whatsapp".wa_templates FOR DELETE USING ("00_Whatsapp".has_phone_access(phone_number_id));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = '00_Whatsapp' AND tablename = 'wa_contacts' AND policyname = 'select_wa_contacts') THEN
    CREATE POLICY select_wa_contacts ON "00_Whatsapp".wa_contacts FOR SELECT USING ("00_Whatsapp".has_phone_access(phone_number_id));
    CREATE POLICY select_wa_messages ON "00_Whatsapp".wa_messages FOR SELECT USING ("00_Whatsapp".has_phone_access(phone_number_id));
    CREATE POLICY select_wa_flow_runs ON "00_Whatsapp".wa_flow_runs FOR SELECT USING ("00_Whatsapp".has_phone_access(phone_number_id));
    CREATE POLICY select_wa_media ON "00_Whatsapp".wa_media FOR SELECT USING ("00_Whatsapp".has_phone_access(phone_number_id));
    CREATE POLICY insert_wa_media ON "00_Whatsapp".wa_media FOR INSERT WITH CHECK ("00_Whatsapp".has_phone_access(phone_number_id));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = '00_Whatsapp' AND tablename = 'wa_translations' AND policyname = 'select_wa_translations') THEN
    CREATE POLICY select_wa_translations ON "00_Whatsapp".wa_translations FOR SELECT USING ("00_Whatsapp".has_phone_access(phone_number_id));
    CREATE POLICY insert_wa_translations ON "00_Whatsapp".wa_translations FOR INSERT WITH CHECK ("00_Whatsapp".has_phone_access(phone_number_id));
    CREATE POLICY update_wa_translations ON "00_Whatsapp".wa_translations FOR UPDATE USING ("00_Whatsapp".has_phone_access(phone_number_id));
    CREATE POLICY delete_wa_translations ON "00_Whatsapp".wa_translations FOR DELETE USING ("00_Whatsapp".has_phone_access(phone_number_id));
  END IF;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'RLS policies initialized: %', SQLERRM;
END $$;

-- Apply direct table grants for all 10 existing tables
GRANT ALL ON ALL TABLES IN SCHEMA "00_Whatsapp" TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA "00_Whatsapp" TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA "00_Whatsapp" TO authenticated, anon;

-- ------------------------------------------------------------
-- 6. Supabase Storage Bucket Setup ('images')
-- ------------------------------------------------------------
CREATE SCHEMA IF NOT EXISTS storage;

-- Create public 'images' bucket (Max 500KB, image/webp MIME type strictly)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'images',
  'images',
  true,
  512000, -- 500 KB limit in bytes
  ARRAY['image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Enable RLS on storage.objects (Supabase Storage enables this natively)
DO $$
BEGIN
  ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
EXCEPTION WHEN OTHERS THEN
  NULL;
END $$;

-- Policy 1: Public Read Access for 'images' bucket
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Public Read Access for images bucket'
  ) THEN
    CREATE POLICY "Public Read Access for images bucket"
    ON storage.objects FOR SELECT
    USING (bucket_id = 'images');
  END IF;
EXCEPTION WHEN OTHERS THEN
  NULL;
END
$$;

-- Policy 2: Authenticated & Service Role Upload Access for 'images' bucket
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Authenticated Upload Access for images bucket'
  ) THEN
    CREATE POLICY "Authenticated Upload Access for images bucket"
    ON storage.objects FOR INSERT
    TO authenticated, service_role
    WITH CHECK (bucket_id = 'images');
  END IF;
EXCEPTION WHEN OTHERS THEN
  NULL;
END
$$;

-- Policy 3: Authenticated & Service Role Delete Access for 'images' bucket
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Authenticated Delete Access for images bucket'
  ) THEN
    CREATE POLICY "Authenticated Delete Access for images bucket"
    ON storage.objects FOR DELETE
    TO authenticated, service_role
    USING (bucket_id = 'images');
  END IF;
EXCEPTION WHEN OTHERS THEN
  NULL;
END
$$;

-- ------------------------------------------------------------
-- 7. Explicit Schema Grants for Existing Objects
-- ------------------------------------------------------------
GRANT USAGE ON SCHEMA "00_Whatsapp" TO service_role, authenticated, anon;
GRANT ALL ON ALL TABLES IN SCHEMA "00_Whatsapp" TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA "00_Whatsapp" TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA "00_Whatsapp" TO authenticated, anon;
GRANT ALL ON ALL ROUTINES IN SCHEMA "00_Whatsapp" TO service_role, postgres, authenticated, anon;

-- Reload PostgREST Schema Cache
NOTIFY pgrst, 'reload schema';

