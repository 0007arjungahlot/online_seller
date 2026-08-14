-- ============================================================
-- 02_rpcs.sql
-- Subsystem: Standalone Multi-Tenant WhatsApp Plugin
-- Target Schema: "00_Whatsapp"
-- Main Tier Prefix: main_Whatsapp_ (Authenticated safe)
-- Helper Tier Prefix: helper_Whatsapp_ (Service Role strictly)
-- ============================================================

-- ============================================================
-- C. TRIGGER-DRIVEN: Auto-refresh templates_cache
-- ============================================================
CREATE OR REPLACE FUNCTION "00_Whatsapp".refresh_templates_cache()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Whatsapp", public
AS $$
DECLARE
  v_phone_id TEXT;
  v_cache JSONB;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_phone_id := OLD.phone_number_id;
  ELSE
    v_phone_id := NEW.phone_number_id;
  END IF;

  SELECT COALESCE(
    jsonb_object_agg(
      name,
      jsonb_build_object(
        'id', id,
        'name', name,
        'category', category,
        'language', language,
        'status', status,
        'components', components,
        'meta_template_id', meta_template_id,
        'rejected_reason', rejected_reason
      )
    ),
    '{}'::jsonb
  )
  INTO v_cache
  FROM "00_Whatsapp".wa_templates
  WHERE phone_number_id = v_phone_id;

  UPDATE "00_Whatsapp".whatsapp_phone_numbers
  SET templates_cache = v_cache,
      updated_at = now()
  WHERE phone_number_id = v_phone_id;

  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_refresh_templates_cache ON "00_Whatsapp".wa_templates;
CREATE TRIGGER trg_refresh_templates_cache
AFTER INSERT OR UPDATE OR DELETE ON "00_Whatsapp".wa_templates
FOR EACH ROW EXECUTE FUNCTION "00_Whatsapp".refresh_templates_cache();

-- ============================================================
-- A. MAIN TIER RPCs (main_Whatsapp_...)
-- Callable by authenticated frontend sessions. Self-gated.
-- ============================================================

-- ------------------------------------------------------------
-- 1. main_Whatsapp_get_tenant_phone_numbers()
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Whatsapp".main_Whatsapp_get_tenant_phone_numbers()
RETURNS TABLE (
  phone_number_id TEXT,
  waba_id TEXT,
  business_id TEXT,
  display_phone_number TEXT,
  verified_name TEXT,
  status TEXT,
  quality_rating TEXT,
  messaging_limit_tier TEXT,
  templates_cache JSONB,
  role TEXT,
  created_at TIMESTAMPTZ
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = "00_Whatsapp", public
AS $$
  SELECT 
    wp.phone_number_id,
    wp.waba_id,
    wp.business_id,
    wp.display_phone_number,
    wp.verified_name,
    wp.status,
    wp.quality_rating,
    wp.messaging_limit_tier,
    wp.templates_cache,
    tp.role,
    wp.created_at
  FROM "00_Whatsapp".whatsapp_phone_numbers wp
  JOIN "00_Whatsapp".tenant_phone_numbers tp ON wp.phone_number_id = tp.phone_number_id
  WHERE tp.tenant_id = ANY("00_Whatsapp".jwt_tenant_ids());
$$;

-- ------------------------------------------------------------
-- 2. main_Whatsapp_claim_phone_number(...)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Whatsapp".main_Whatsapp_claim_phone_number(
  p_phone_number_id TEXT,
  p_tenant_id UUID DEFAULT NULL
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Whatsapp", public
AS $$
DECLARE
  v_target_tenant UUID;
BEGIN
  IF p_tenant_id IS NOT NULL THEN
    IF NOT (p_tenant_id = ANY("00_Whatsapp".jwt_tenant_ids())) THEN
      RAISE EXCEPTION 'Unauthorized: tenant_id does not match session claims';
    END IF;
    v_target_tenant := p_tenant_id;
  ELSE
    SELECT ("00_Whatsapp".jwt_tenant_ids())[1] INTO v_target_tenant;
  END IF;

  IF v_target_tenant IS NULL THEN
    RAISE EXCEPTION 'No active tenant session found';
  END IF;

  INSERT INTO "00_Whatsapp".tenant_phone_numbers (tenant_id, phone_number_id, role)
  VALUES (v_target_tenant, p_phone_number_id, 'owner')
  ON CONFLICT (tenant_id, phone_number_id) DO NOTHING;

  RETURN TRUE;
END;
$$;

-- ------------------------------------------------------------
-- 3. main_Whatsapp_get_wa_flows(...)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Whatsapp".main_Whatsapp_get_wa_flows(
  p_phone_number_id TEXT
)
RETURNS TABLE (
  id UUID,
  name TEXT,
  flow_data JSONB,
  is_active BOOLEAN,
  version TEXT,
  updated_at TIMESTAMPTZ
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = "00_Whatsapp", public
AS $$
BEGIN
  IF NOT "00_Whatsapp".has_phone_access(p_phone_number_id) THEN
    RAISE EXCEPTION 'Unauthorized phone_number_id access';
  END IF;

  RETURN QUERY
  SELECT wf.id, wf.name, wf.flow_data, wf.is_active, wf.version, wf.updated_at
  FROM "00_Whatsapp".wa_flows wf
  WHERE wf.phone_number_id = p_phone_number_id
  ORDER BY wf.updated_at DESC;
END;
$$;

-- ------------------------------------------------------------
-- 4. main_Whatsapp_upsert_wa_flow(...)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Whatsapp".main_Whatsapp_upsert_wa_flow(
  p_id UUID,
  p_phone_number_id TEXT,
  p_name TEXT,
  p_flow_data JSONB,
  p_is_active BOOLEAN DEFAULT true,
  p_version TEXT DEFAULT '1.0.0'
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Whatsapp", public
AS $$
DECLARE
  v_flow_id UUID;
BEGIN
  IF NOT "00_Whatsapp".has_phone_access(p_phone_number_id) THEN
    RAISE EXCEPTION 'Unauthorized phone_number_id access';
  END IF;

  IF p_id IS NOT NULL THEN
    UPDATE "00_Whatsapp".wa_flows
    SET name = p_name,
        flow_data = p_flow_data,
        is_active = p_is_active,
        version = p_version,
        updated_at = now()
    WHERE id = p_id AND phone_number_id = p_phone_number_id
    RETURNING id INTO v_flow_id;
  ELSE
    INSERT INTO "00_Whatsapp".wa_flows (phone_number_id, name, flow_data, is_active, version)
    VALUES (p_phone_number_id, p_name, p_flow_data, p_is_active, p_version)
    RETURNING id INTO v_flow_id;
  END IF;

  RETURN v_flow_id;
END;
$$;

-- ------------------------------------------------------------
-- 5. main_Whatsapp_delete_wa_flow(...)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Whatsapp".main_Whatsapp_delete_wa_flow(
  p_flow_id UUID,
  p_phone_number_id TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Whatsapp", public
AS $$
BEGIN
  IF NOT "00_Whatsapp".has_phone_access(p_phone_number_id) THEN
    RAISE EXCEPTION 'Unauthorized phone_number_id access';
  END IF;

  DELETE FROM "00_Whatsapp".wa_flows
  WHERE id = p_flow_id AND phone_number_id = p_phone_number_id;

  RETURN TRUE;
END;
$$;

-- ------------------------------------------------------------
-- 6. main_Whatsapp_get_wa_templates(...)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Whatsapp".main_Whatsapp_get_wa_templates(
  p_phone_number_id TEXT
)
RETURNS TABLE (
  id UUID,
  name TEXT,
  category TEXT,
  language TEXT,
  components JSONB,
  status TEXT,
  meta_template_id TEXT,
  rejected_reason TEXT,
  updated_at TIMESTAMPTZ
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = "00_Whatsapp", public
AS $$
BEGIN
  IF NOT "00_Whatsapp".has_phone_access(p_phone_number_id) THEN
    RAISE EXCEPTION 'Unauthorized phone_number_id access';
  END IF;

  RETURN QUERY
  SELECT wt.id, wt.name, wt.category, wt.language, wt.components, wt.status, wt.meta_template_id, wt.rejected_reason, wt.updated_at
  FROM "00_Whatsapp".wa_templates wt
  WHERE wt.phone_number_id = p_phone_number_id
  ORDER BY wt.updated_at DESC;
END;
$$;

-- ------------------------------------------------------------
-- 7. main_Whatsapp_upsert_wa_template(...)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Whatsapp".main_Whatsapp_upsert_wa_template(
  p_id UUID,
  p_phone_number_id TEXT,
  p_name TEXT,
  p_category TEXT,
  p_language TEXT,
  p_components JSONB,
  p_status TEXT DEFAULT 'DRAFT'
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Whatsapp", public
AS $$
DECLARE
  v_template_id UUID;
BEGIN
  IF NOT "00_Whatsapp".has_phone_access(p_phone_number_id) THEN
    RAISE EXCEPTION 'Unauthorized phone_number_id access';
  END IF;

  INSERT INTO "00_Whatsapp".wa_templates (id, phone_number_id, name, category, language, components, status)
  VALUES (COALESCE(p_id, gen_random_uuid()), p_phone_number_id, p_name, p_category, p_language, p_components, p_status)
  ON CONFLICT (phone_number_id, name, language) DO UPDATE
  SET category = EXCLUDED.category,
      components = EXCLUDED.components,
      status = EXCLUDED.status,
      updated_at = now()
  RETURNING id INTO v_template_id;

  RETURN v_template_id;
END;
$$;

-- ------------------------------------------------------------
-- 8. main_Whatsapp_delete_wa_template(...)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Whatsapp".main_Whatsapp_delete_wa_template(
  p_template_id UUID,
  p_phone_number_id TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Whatsapp", public
AS $$
BEGIN
  IF NOT "00_Whatsapp".has_phone_access(p_phone_number_id) THEN
    RAISE EXCEPTION 'Unauthorized phone_number_id access';
  END IF;

  DELETE FROM "00_Whatsapp".wa_templates
  WHERE id = p_template_id AND phone_number_id = p_phone_number_id;

  RETURN TRUE;
END;
$$;

-- ------------------------------------------------------------
-- 9. main_Whatsapp_get_wa_contacts(...)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Whatsapp".main_Whatsapp_get_wa_contacts(
  p_phone_number_id TEXT,
  p_limit INT DEFAULT 50,
  p_offset INT DEFAULT 0
)
RETURNS TABLE (
  id UUID,
  wa_id TEXT,
  name TEXT,
  variables JSONB,
  last_inbound_at TIMESTAMPTZ
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = "00_Whatsapp", public
AS $$
BEGIN
  IF NOT "00_Whatsapp".has_phone_access(p_phone_number_id) THEN
    RAISE EXCEPTION 'Unauthorized phone_number_id access';
  END IF;

  RETURN QUERY
  SELECT wc.id, wc.wa_id, wc.name, wc.variables, wc.last_inbound_at
  FROM "00_Whatsapp".wa_contacts wc
  WHERE wc.phone_number_id = p_phone_number_id
  ORDER BY wc.last_inbound_at DESC
  LIMIT p_limit OFFSET p_offset;
END;
$$;

-- ------------------------------------------------------------
-- 10. main_Whatsapp_get_wa_messages(...)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Whatsapp".main_Whatsapp_get_wa_messages(
  p_phone_number_id TEXT,
  p_contact_id UUID,
  p_limit INT DEFAULT 50,
  p_offset INT DEFAULT 0
)
RETURNS TABLE (
  id UUID,
  direction TEXT,
  wa_message_id TEXT,
  msg_type TEXT,
  content JSONB,
  status TEXT,
  created_at TIMESTAMPTZ
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = "00_Whatsapp", public
AS $$
BEGIN
  IF NOT "00_Whatsapp".has_phone_access(p_phone_number_id) THEN
    RAISE EXCEPTION 'Unauthorized phone_number_id access';
  END IF;

  RETURN QUERY
  SELECT wm.id, wm.direction, wm.wa_message_id, wm.msg_type, wm.content, wm.status, wm.created_at
  FROM "00_Whatsapp".wa_messages wm
  WHERE wm.phone_number_id = p_phone_number_id AND wm.contact_id = p_contact_id
  ORDER BY wm.created_at ASC
  LIMIT p_limit OFFSET p_offset;
END;
$$;

-- ============================================================
-- B. HELPER TIER RPCs (helper_Whatsapp_...)
-- Executed strictly by service_role (Edge Functions / Webhooks)
-- ============================================================

-- Internal secrets fallback table in schema 00_Whatsapp
CREATE TABLE IF NOT EXISTS "00_Whatsapp".wa_tokens_private (
  phone_number_id TEXT PRIMARY KEY REFERENCES "00_Whatsapp".whatsapp_phone_numbers(phone_number_id) ON DELETE CASCADE,
  access_token TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ------------------------------------------------------------
-- 1. helper_Whatsapp_upsert_wa_token(...)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Whatsapp".helper_Whatsapp_upsert_wa_token(
  p_phone_number_id TEXT,
  p_access_token TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Whatsapp", public
AS $$
DECLARE
  v_secret_id UUID;
  v_has_vault BOOLEAN;
BEGIN
  SELECT EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'vault') INTO v_has_vault;

  IF v_has_vault THEN
    SELECT vault_secret_id INTO v_secret_id FROM "00_Whatsapp".whatsapp_phone_numbers WHERE phone_number_id = p_phone_number_id;
    IF v_secret_id IS NOT NULL THEN
      EXECUTE 'DELETE FROM vault.secrets WHERE id = $1' USING v_secret_id;
    END IF;

    EXECUTE 'SELECT vault.create_secret($1, $2, $3)'
      INTO v_secret_id
      USING p_access_token, p_phone_number_id, 'WhatsApp Meta Access Token';
  ELSE
    v_secret_id := gen_random_uuid();
    INSERT INTO "00_Whatsapp".wa_tokens_private (phone_number_id, access_token)
    VALUES (p_phone_number_id, p_access_token)
    ON CONFLICT (phone_number_id) DO UPDATE
    SET access_token = EXCLUDED.access_token, updated_at = now();
  END IF;

  UPDATE "00_Whatsapp".whatsapp_phone_numbers
  SET vault_secret_id = v_secret_id, status = 'connected', updated_at = now()
  WHERE phone_number_id = p_phone_number_id;

  RETURN v_secret_id;
END;
$$;

-- ------------------------------------------------------------
-- 2. helper_Whatsapp_get_wa_token(...)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Whatsapp".helper_Whatsapp_get_wa_token(
  p_phone_number_id TEXT
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Whatsapp", public
AS $$
DECLARE
  v_secret_id UUID;
  v_token TEXT;
  v_has_vault BOOLEAN;
BEGIN
  SELECT vault_secret_id INTO v_secret_id FROM "00_Whatsapp".whatsapp_phone_numbers WHERE phone_number_id = p_phone_number_id;
  SELECT EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'vault') INTO v_has_vault;

  IF v_has_vault AND v_secret_id IS NOT NULL THEN
    EXECUTE 'SELECT decrypted_secret FROM vault.decrypted_secrets WHERE id = $1'
      INTO v_token
      USING v_secret_id;
  END IF;

  IF v_token IS NULL THEN
    SELECT access_token INTO v_token FROM "00_Whatsapp".wa_tokens_private WHERE phone_number_id = p_phone_number_id;
  END IF;

  RETURN v_token;
END;
$$;

-- ------------------------------------------------------------
-- 3. helper_Whatsapp_disconnect_wa_phone(...)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Whatsapp".helper_Whatsapp_disconnect_wa_phone(
  p_phone_number_id TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Whatsapp", public
AS $$
DECLARE
  v_secret_id UUID;
  v_has_vault BOOLEAN;
BEGIN
  SELECT vault_secret_id INTO v_secret_id FROM "00_Whatsapp".whatsapp_phone_numbers WHERE phone_number_id = p_phone_number_id;
  SELECT EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'vault') INTO v_has_vault;

  IF v_has_vault AND v_secret_id IS NOT NULL THEN
    EXECUTE 'DELETE FROM vault.secrets WHERE id = $1' USING v_secret_id;
  END IF;

  DELETE FROM "00_Whatsapp".wa_tokens_private WHERE phone_number_id = p_phone_number_id;

  UPDATE "00_Whatsapp".whatsapp_phone_numbers
  SET vault_secret_id = NULL, status = 'disconnected', updated_at = now()
  WHERE phone_number_id = p_phone_number_id;

  RETURN TRUE;
END;
$$;

-- ------------------------------------------------------------
-- 4. helper_Whatsapp_upsert_wa_contact(...)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Whatsapp".helper_Whatsapp_upsert_wa_contact(
  p_phone_number_id TEXT,
  p_wa_id TEXT,
  p_name TEXT DEFAULT NULL,
  p_variables JSONB DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Whatsapp", public
AS $$
DECLARE
  v_contact_id UUID;
BEGIN
  INSERT INTO "00_Whatsapp".wa_contacts (phone_number_id, wa_id, name, variables, last_inbound_at)
  VALUES (p_phone_number_id, p_wa_id, p_name, COALESCE(p_variables, '{}'::jsonb), now())
  ON CONFLICT (phone_number_id, wa_id) DO UPDATE
  SET name = COALESCE(EXCLUDED.name, "00_Whatsapp".wa_contacts.name),
      variables = CASE WHEN EXCLUDED.variables IS NOT NULL AND EXCLUDED.variables <> '{}'::jsonb 
                       THEN "00_Whatsapp".wa_contacts.variables || EXCLUDED.variables 
                       ELSE "00_Whatsapp".wa_contacts.variables END,
      last_inbound_at = now(),
      updated_at = now()
  RETURNING id INTO v_contact_id;

  RETURN v_contact_id;
END;
$$;

-- ------------------------------------------------------------
-- 5. helper_Whatsapp_log_wa_message(...)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Whatsapp".helper_Whatsapp_log_wa_message(
  p_phone_number_id TEXT,
  p_contact_id UUID,
  p_direction TEXT,
  p_wa_message_id TEXT,
  p_msg_type TEXT,
  p_content JSONB,
  p_status TEXT DEFAULT 'sent'
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Whatsapp", public
AS $$
DECLARE
  v_message_id UUID;
BEGIN
  INSERT INTO "00_Whatsapp".wa_messages (phone_number_id, contact_id, direction, wa_message_id, msg_type, content, status)
  VALUES (p_phone_number_id, p_contact_id, p_direction, p_wa_message_id, p_msg_type, p_content, p_status)
  RETURNING id INTO v_message_id;

  RETURN v_message_id;
END;
$$;

-- ------------------------------------------------------------
-- 6. helper_Whatsapp_update_message_status(...)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Whatsapp".helper_Whatsapp_update_message_status(
  p_wa_message_id TEXT,
  p_status TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Whatsapp", public
AS $$
BEGIN
  UPDATE "00_Whatsapp".wa_messages
  SET status = p_status
  WHERE wa_message_id = p_wa_message_id;

  RETURN FOUND;
END;
$$;

-- ------------------------------------------------------------
-- 7. helper_Whatsapp_update_template_status(...)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Whatsapp".helper_Whatsapp_update_template_status(
  p_phone_number_id TEXT,
  p_name TEXT,
  p_language TEXT,
  p_status TEXT,
  p_meta_template_id TEXT DEFAULT NULL,
  p_rejected_reason TEXT DEFAULT NULL
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Whatsapp", public
AS $$
BEGIN
  UPDATE "00_Whatsapp".wa_templates
  SET status = p_status,
      meta_template_id = COALESCE(p_meta_template_id, meta_template_id),
      rejected_reason = p_rejected_reason,
      updated_at = now()
  WHERE phone_number_id = p_phone_number_id AND name = p_name AND language = p_language;

  RETURN FOUND;
END;
$$;

-- ------------------------------------------------------------
-- 8. helper_Whatsapp_update_phone_quality(...)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Whatsapp".helper_Whatsapp_update_phone_quality(
  p_phone_number_id TEXT,
  p_quality_rating TEXT,
  p_messaging_limit_tier TEXT DEFAULT NULL
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Whatsapp", public
AS $$
BEGIN
  UPDATE "00_Whatsapp".whatsapp_phone_numbers
  SET quality_rating = p_quality_rating,
      messaging_limit_tier = COALESCE(p_messaging_limit_tier, messaging_limit_tier),
      updated_at = now()
  WHERE phone_number_id = p_phone_number_id;

  RETURN FOUND;
END;
$$;

-- ------------------------------------------------------------
-- 9. helper_Whatsapp_log_webhook_event(...)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Whatsapp".helper_Whatsapp_log_webhook_event(
  p_phone_number_id TEXT,
  p_event_type TEXT,
  p_payload JSONB
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Whatsapp", public
AS $$
DECLARE
  v_id UUID;
BEGIN
  INSERT INTO "00_Whatsapp".wa_webhook_events (phone_number_id, event_type, payload)
  VALUES (p_phone_number_id, p_event_type, p_payload)
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

-- ------------------------------------------------------------
-- 10. helper_Whatsapp_upsert_wa_media(...) (Enforces WebP <=500KB constraint)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Whatsapp".helper_Whatsapp_upsert_wa_media(
  p_phone_number_id TEXT,
  p_meta_media_id TEXT,
  p_media_type TEXT,
  p_file_url TEXT,
  p_mime_type TEXT,
  p_file_size INT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Whatsapp", public
AS $$
DECLARE
  v_media_id UUID;
BEGIN
  IF p_media_type = 'image' AND (p_mime_type <> 'image/webp' OR p_file_size > 512000) THEN
    RAISE EXCEPTION 'Invalid media: Images must be image/webp and maximum 500 KB (512,000 bytes)';
  END IF;

  IF p_media_type = 'video' THEN
    RAISE EXCEPTION 'Invalid media: Video media type is not supported';
  END IF;

  INSERT INTO "00_Whatsapp".wa_media (phone_number_id, meta_media_id, media_type, file_url, mime_type, file_size)
  VALUES (p_phone_number_id, p_meta_media_id, p_media_type, p_file_url, p_mime_type, p_file_size)
  RETURNING id INTO v_media_id;

  RETURN v_media_id;
END;
$$;

-- ------------------------------------------------------------
-- 11. helper_Whatsapp_upsert_flow_run(...)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Whatsapp".helper_Whatsapp_upsert_flow_run(
  p_phone_number_id TEXT,
  p_contact_id UUID,
  p_flow_id UUID,
  p_current_node_id TEXT,
  p_state JSONB DEFAULT '{}'::jsonb,
  p_run_status TEXT DEFAULT 'active'
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Whatsapp", public
AS $$
DECLARE
  v_run_id UUID;
BEGIN
  INSERT INTO "00_Whatsapp".wa_flow_runs (phone_number_id, contact_id, flow_id, current_node_id, state, run_status)
  VALUES (p_phone_number_id, p_contact_id, p_flow_id, p_current_node_id, p_state, p_run_status)
  RETURNING id INTO v_run_id;

  RETURN v_run_id;
END;
$$;

-- ------------------------------------------------------------
-- 12. helper_Whatsapp_link_tenant_phone(...)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Whatsapp".helper_Whatsapp_link_tenant_phone(
  p_tenant_id UUID,
  p_phone_number_id TEXT,
  p_role TEXT DEFAULT 'owner'
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Whatsapp", public
AS $$
BEGIN
  INSERT INTO "00_Whatsapp".tenant_phone_numbers (tenant_id, phone_number_id, role)
  VALUES (p_tenant_id, p_phone_number_id, p_role)
  ON CONFLICT (tenant_id, phone_number_id) DO UPDATE SET role = EXCLUDED.role;

  RETURN TRUE;
END;
$$;

-- ------------------------------------------------------------
-- 13. helper_Whatsapp_unlink_tenant_phone(...)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Whatsapp".helper_Whatsapp_unlink_tenant_phone(
  p_tenant_id UUID,
  p_phone_number_id TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Whatsapp", public
AS $$
BEGIN
  DELETE FROM "00_Whatsapp".tenant_phone_numbers
  WHERE tenant_id = p_tenant_id AND phone_number_id = p_phone_number_id;

  RETURN TRUE;
END;
$$;

-- ============================================================
-- REVOKE HELPER EXECUTION FROM PUBLIC, ANON, AUTHENTICATED
-- Only service_role can execute helper_Whatsapp_ functions
-- ============================================================
REVOKE EXECUTE ON FUNCTION "00_Whatsapp".helper_Whatsapp_upsert_wa_token(TEXT, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION "00_Whatsapp".helper_Whatsapp_get_wa_token(TEXT) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION "00_Whatsapp".helper_Whatsapp_disconnect_wa_phone(TEXT) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION "00_Whatsapp".helper_Whatsapp_upsert_wa_contact(TEXT, TEXT, TEXT, JSONB) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION "00_Whatsapp".helper_Whatsapp_log_wa_message(TEXT, UUID, TEXT, TEXT, TEXT, JSONB, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION "00_Whatsapp".helper_Whatsapp_update_message_status(TEXT, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION "00_Whatsapp".helper_Whatsapp_update_template_status(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION "00_Whatsapp".helper_Whatsapp_update_phone_quality(TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION "00_Whatsapp".helper_Whatsapp_log_webhook_event(TEXT, TEXT, JSONB) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION "00_Whatsapp".helper_Whatsapp_upsert_wa_media(TEXT, TEXT, TEXT, TEXT, TEXT, INT) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION "00_Whatsapp".helper_Whatsapp_upsert_flow_run(TEXT, UUID, UUID, TEXT, JSONB, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION "00_Whatsapp".helper_Whatsapp_link_tenant_phone(UUID, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION "00_Whatsapp".helper_Whatsapp_unlink_tenant_phone(UUID, TEXT) FROM PUBLIC, anon, authenticated;
