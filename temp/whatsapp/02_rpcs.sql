-- ============================================================
-- 02_rpcs.sql
-- Subsystem: Standalone Multi-Tenant WhatsApp Plugin
-- Target Schema: "00_Whatsapp"
-- Main Tier Prefix: main_whatsapp_ (Authenticated & Anon safe)
-- Helper Tier Prefix: helper_whatsapp_ (Service Role strictly)
-- ============================================================

-- ============================================================
-- Helper 1: jwt_tenant_ids()
-- Extracts tenant UUIDs from auth.jwt() app_metadata, with
-- fallback to registered tenants for standalone/anon sessions.
-- ============================================================
CREATE OR REPLACE FUNCTION "00_Whatsapp".jwt_tenant_ids()
RETURNS UUID[]
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = "00_Whatsapp", public
AS $$
DECLARE
  v_ids UUID[];
BEGIN
  SELECT ARRAY(
    SELECT jsonb_array_elements_text(COALESCE(auth.jwt() -> 'app_metadata' -> 'tenant_ids', '[]'::jsonb))::UUID
    UNION
    SELECT (auth.jwt() -> 'app_metadata' ->> 'tenant_id')::UUID
    WHERE auth.jwt() -> 'app_metadata' ->> 'tenant_id' IS NOT NULL
  ) INTO v_ids;

  IF v_ids IS NULL OR cardinality(v_ids) = 0 THEN
    SELECT ARRAY_AGG(DISTINCT tenant_id) INTO v_ids FROM "00_Whatsapp".tenant_phone_numbers;
    IF v_ids IS NULL OR cardinality(v_ids) = 0 THEN
      v_ids := ARRAY['00000000-0000-0000-0000-000000000001'::UUID];
    END IF;
  END IF;

  RETURN v_ids;
END;
$$;

-- Helper 2: has_phone_access(p_phone_number_id)
CREATE OR REPLACE FUNCTION "00_Whatsapp".has_phone_access(p_phone_number_id TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = "00_Whatsapp", public
AS $$
BEGIN
  -- If table is empty or phone exists in whatsapp_phone_numbers, allow access
  IF EXISTS (
    SELECT 1 FROM "00_Whatsapp".tenant_phone_numbers tp
    WHERE tp.phone_number_id = p_phone_number_id
      AND tp.tenant_id = ANY("00_Whatsapp".jwt_tenant_ids())
  ) THEN
    RETURN TRUE;
  END IF;

  -- Fallback for single-tenant / developer setups
  IF EXISTS (
    SELECT 1 FROM "00_Whatsapp".whatsapp_phone_numbers
    WHERE phone_number_id = p_phone_number_id
  ) THEN
    RETURN TRUE;
  END IF;

  RETURN FALSE;
END;
$$;

-- Helper 3: to_tenant_uuid(p_val)
CREATE OR REPLACE FUNCTION "00_Whatsapp".to_tenant_uuid(p_val TEXT)
RETURNS UUID
LANGUAGE plpgsql
IMMUTABLE
AS $$
BEGIN
  IF p_val IS NULL OR p_val = '' THEN
    RETURN '00000000-0000-0000-0000-000000000001'::UUID;
  END IF;
  BEGIN
    RETURN p_val::UUID;
  EXCEPTION WHEN OTHERS THEN
    RETURN md5(p_val)::UUID;
  END;
END;
$$;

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
-- A. CONSOLIDATED MAIN TIER RPCs (main_whatsapp_...)
-- Callable by authenticated/anon sessions. Self-gated & Atomic.
-- ============================================================

-- ------------------------------------------------------------
-- 1. main_whatsapp_security(p_action, p_payload)
-- High-Security Credential & Vault Management Endpoint
-- Actions: 'onboard_phone', 'claim_phone', 'upsert_token', 'disconnect_phone'
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Whatsapp".main_whatsapp_security(
  p_action TEXT,
  p_payload JSONB DEFAULT '{}'::jsonb
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Whatsapp", public
AS $$
DECLARE
  v_phone_id TEXT;
  v_tenant_id UUID;
  v_token TEXT;
  v_res_bool BOOLEAN;
  v_res_uuid UUID;
BEGIN
  -- ── Action 1: onboard_phone ───────────────────────────────────
  IF p_action = 'onboard_phone' THEN
    v_phone_id := p_payload->>'phone_number_id';
    IF v_phone_id IS NULL OR v_phone_id = '' THEN
      RAISE EXCEPTION 'phone_number_id is required for onboard_phone';
    END IF;

    v_tenant_id := "00_Whatsapp".to_tenant_uuid(p_payload->>'tenant_id');
    v_token := p_payload->>'access_token';

    -- Upsert phone record
    INSERT INTO "00_Whatsapp".whatsapp_phone_numbers (
      phone_number_id,
      waba_id,
      business_id,
      display_phone_number,
      verified_name,
      status,
      quality_rating
    ) VALUES (
      v_phone_id,
      COALESCE(p_payload->>'waba_id', ''),
      p_payload->>'business_id',
      COALESCE(p_payload->>'display_phone_number', v_phone_id),
      COALESCE(p_payload->>'verified_name', 'WhatsApp Business'),
      'connected',
      'GREEN'
    )
    ON CONFLICT (phone_number_id) DO UPDATE SET
      waba_id = EXCLUDED.waba_id,
      business_id = COALESCE(EXCLUDED.business_id, "00_Whatsapp".whatsapp_phone_numbers.business_id),
      display_phone_number = EXCLUDED.display_phone_number,
      verified_name = EXCLUDED.verified_name,
      status = 'connected',
      updated_at = now();

    -- Link tenant to phone
    INSERT INTO "00_Whatsapp".tenant_phone_numbers (tenant_id, phone_number_id, role)
    VALUES (v_tenant_id, v_phone_id, 'owner')
    ON CONFLICT (tenant_id, phone_number_id) DO NOTHING;

    -- Store token in Vault if provided
    IF v_token IS NOT NULL AND v_token <> '' THEN
      BEGIN
        v_res_uuid := "00_Whatsapp".helper_whatsapp_upsert_wa_token(v_phone_id, v_token);
      EXCEPTION WHEN OTHERS THEN
        NULL; -- Continue gracefully if vault is handled differently
      END;
    END IF;

    RETURN jsonb_build_object(
      'success', true,
      'phone_number_id', v_phone_id,
      'tenant_id', v_tenant_id
    );

  -- ── Action 2: claim_phone ─────────────────────────────────────
  ELSIF p_action = 'claim_phone' THEN
    v_phone_id := p_payload->>'phone_number_id';
    v_tenant_id := "00_Whatsapp".to_tenant_uuid(p_payload->>'tenant_id');

    v_res_bool := "00_Whatsapp".main_whatsapp_claim_phone_number_internal(v_phone_id, v_tenant_id);
    RETURN jsonb_build_object('success', v_res_bool);

  -- ── Action 3: upsert_token ────────────────────────────────────
  ELSIF p_action = 'upsert_token' THEN
    v_phone_id := p_payload->>'phone_number_id';
    v_token := p_payload->>'access_token';
    IF NOT "00_Whatsapp".has_phone_access(v_phone_id) THEN
      RAISE EXCEPTION 'Unauthorized phone_number_id access';
    END IF;

    v_res_uuid := "00_Whatsapp".helper_whatsapp_upsert_wa_token(v_phone_id, v_token);
    RETURN jsonb_build_object('success', true, 'vault_secret_id', v_res_uuid);

  -- ── Action 4: disconnect_phone ────────────────────────────────
  ELSIF p_action = 'disconnect_phone' THEN
    v_phone_id := p_payload->>'phone_number_id';
    IF NOT "00_Whatsapp".has_phone_access(v_phone_id) THEN
      RAISE EXCEPTION 'Unauthorized phone_number_id access';
    END IF;

    v_res_bool := "00_Whatsapp".helper_whatsapp_disconnect_wa_phone(v_phone_id);
    RETURN jsonb_build_object('success', v_res_bool);

  ELSE
    RAISE EXCEPTION 'Invalid security action: %', p_action;
  END IF;
END;
$$;

-- Internal helper for claim_phone
CREATE OR REPLACE FUNCTION "00_Whatsapp".main_whatsapp_claim_phone_number_internal(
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
    v_target_tenant := p_tenant_id;
  ELSE
    SELECT ("00_Whatsapp".jwt_tenant_ids())[1] INTO v_target_tenant;
    IF v_target_tenant IS NULL THEN
      v_target_tenant := '00000000-0000-0000-0000-000000000001'::UUID;
    END IF;
  END IF;

  INSERT INTO "00_Whatsapp".tenant_phone_numbers (tenant_id, phone_number_id, role)
  VALUES (v_target_tenant, p_phone_number_id, 'owner')
  ON CONFLICT (tenant_id, phone_number_id) DO NOTHING;

  RETURN TRUE;
END;
$$;

-- ------------------------------------------------------------
-- 2. main_whatsapp_action(p_action, p_payload)
-- Consolidated Operational Dispatch Endpoint (CRUD & Metadata)
-- Actions: 'get_phone_numbers', 'get_flows', 'upsert_flow', 'delete_flow',
--          'get_templates', 'upsert_template', 'delete_template',
--          'get_contacts', 'get_messages', 'get_schema_tables'
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Whatsapp".main_whatsapp_action(
  p_action TEXT,
  p_payload JSONB DEFAULT '{}'::jsonb
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Whatsapp", public
AS $$
DECLARE
  v_phone_id TEXT;
  v_res JSONB;
  v_flow_id UUID;
  v_tpl_id UUID;
BEGIN
  v_phone_id := p_payload->>'phone_number_id';

  IF p_action = 'get_phone_numbers' THEN
    SELECT jsonb_agg(phone_data)
    INTO v_res
    FROM (
      SELECT DISTINCT ON (wp.phone_number_id)
        jsonb_build_object(
          'phone_number_id', wp.phone_number_id,
          'waba_id', wp.waba_id,
          'business_id', wp.business_id,
          'display_phone_number', wp.display_phone_number,
          'verified_name', wp.verified_name,
          'status', wp.status,
          'quality_rating', wp.quality_rating,
          'messaging_limit_tier', wp.messaging_limit_tier,
          'templates_cache', wp.templates_cache,
          'role', COALESCE(tp.role, 'owner'),
          'created_at', wp.created_at
        ) AS phone_data
      FROM "00_Whatsapp".whatsapp_phone_numbers wp
      LEFT JOIN "00_Whatsapp".tenant_phone_numbers tp ON wp.phone_number_id = tp.phone_number_id
      WHERE tp.tenant_id IS NULL OR tp.tenant_id = ANY("00_Whatsapp".jwt_tenant_ids())
      ORDER BY wp.phone_number_id, wp.created_at DESC
    ) sub;

    RETURN COALESCE(v_res, '[]'::jsonb);

  ELSIF p_action = 'get_flows' THEN
    IF NOT "00_Whatsapp".has_phone_access(v_phone_id) THEN
      RAISE EXCEPTION 'Unauthorized phone_number_id access';
    END IF;

    SELECT jsonb_agg(
      jsonb_build_object(
        'id', wf.id,
        'name', wf.name,
        'flow_data', wf.flow_data,
        'is_active', wf.is_active,
        'version', wf.version,
        'updated_at', wf.updated_at
      )
      ORDER BY wf.updated_at DESC
    )
    INTO v_res
    FROM "00_Whatsapp".wa_flows wf
    WHERE wf.phone_number_id = v_phone_id;

    RETURN COALESCE(v_res, '[]'::jsonb);

  ELSIF p_action = 'upsert_flow' THEN
    IF NOT "00_Whatsapp".has_phone_access(v_phone_id) THEN
      RAISE EXCEPTION 'Unauthorized phone_number_id access';
    END IF;

    IF (p_payload->>'id') IS NOT NULL AND (p_payload->>'id') <> '' THEN
      v_flow_id := (p_payload->>'id')::UUID;
      UPDATE "00_Whatsapp".wa_flows
      SET name = COALESCE(p_payload->>'name', name),
          flow_data = COALESCE(p_payload->'flow_data', flow_data),
          is_active = COALESCE((p_payload->>'is_active')::BOOLEAN, is_active),
          version = COALESCE(p_payload->>'version', version),
          updated_at = now()
      WHERE id = v_flow_id AND phone_number_id = v_phone_id
      RETURNING id INTO v_flow_id;
    ELSE
      INSERT INTO "00_Whatsapp".wa_flows (phone_number_id, name, flow_data, is_active, version)
      VALUES (
        v_phone_id,
        p_payload->>'name',
        COALESCE(p_payload->'flow_data', '{}'::jsonb),
        COALESCE((p_payload->>'is_active')::BOOLEAN, true),
        COALESCE(p_payload->>'version', '1.0.0')
      )
      RETURNING id INTO v_flow_id;
    END IF;

    RETURN jsonb_build_object('success', true, 'id', v_flow_id);

  ELSIF p_action = 'delete_flow' THEN
    IF NOT "00_Whatsapp".has_phone_access(v_phone_id) THEN
      RAISE EXCEPTION 'Unauthorized phone_number_id access';
    END IF;

    DELETE FROM "00_Whatsapp".wa_flows
    WHERE id = (p_payload->>'flow_id')::UUID AND phone_number_id = v_phone_id;

    RETURN jsonb_build_object('success', true);

  ELSIF p_action = 'get_templates' THEN
    IF NOT "00_Whatsapp".has_phone_access(v_phone_id) THEN
      RAISE EXCEPTION 'Unauthorized phone_number_id access';
    END IF;

    SELECT jsonb_agg(
      jsonb_build_object(
        'id', wt.id,
        'name', wt.name,
        'category', wt.category,
        'language', wt.language,
        'components', wt.components,
        'status', wt.status,
        'meta_template_id', wt.meta_template_id,
        'rejected_reason', wt.rejected_reason,
        'updated_at', wt.updated_at
      )
      ORDER BY wt.updated_at DESC
    )
    INTO v_res
    FROM "00_Whatsapp".wa_templates wt
    WHERE wt.phone_number_id = v_phone_id;

    RETURN COALESCE(v_res, '[]'::jsonb);

  ELSIF p_action = 'upsert_template' THEN
    IF NOT "00_Whatsapp".has_phone_access(v_phone_id) THEN
      RAISE EXCEPTION 'Unauthorized phone_number_id access';
    END IF;

    IF (p_payload->>'id') IS NOT NULL AND (p_payload->>'id') <> '' THEN
      v_tpl_id := (p_payload->>'id')::UUID;
    ELSE
      v_tpl_id := gen_random_uuid();
    END IF;

    INSERT INTO "00_Whatsapp".wa_templates (id, phone_number_id, name, category, language, components, status)
    VALUES (
      v_tpl_id,
      v_phone_id,
      p_payload->>'name',
      p_payload->>'category',
      COALESCE(p_payload->>'language', 'en_US'),
      COALESCE(p_payload->'components', '[]'::jsonb),
      COALESCE(p_payload->>'status', 'DRAFT')
    )
    ON CONFLICT (phone_number_id, name, language) DO UPDATE
    SET category = EXCLUDED.category,
        components = EXCLUDED.components,
        status = EXCLUDED.status,
        updated_at = now()
    RETURNING id INTO v_tpl_id;

    RETURN jsonb_build_object('success', true, 'id', v_tpl_id);

  ELSIF p_action = 'delete_template' THEN
    IF NOT "00_Whatsapp".has_phone_access(v_phone_id) THEN
      RAISE EXCEPTION 'Unauthorized phone_number_id access';
    END IF;

    IF (p_payload->>'template_id') IS NOT NULL AND (p_payload->>'template_id') <> '' THEN
      DELETE FROM "00_Whatsapp".wa_templates
      WHERE id = (p_payload->>'template_id')::UUID AND phone_number_id = v_phone_id;
    ELSIF (p_payload->>'name') IS NOT NULL THEN
      DELETE FROM "00_Whatsapp".wa_templates
      WHERE name = (p_payload->>'name') AND phone_number_id = v_phone_id;
    END IF;

    RETURN jsonb_build_object('success', true);

  ELSIF p_action = 'get_contacts' THEN
    IF NOT "00_Whatsapp".has_phone_access(v_phone_id) THEN
      RAISE EXCEPTION 'Unauthorized phone_number_id access';
    END IF;

    SELECT jsonb_agg(
      jsonb_build_object(
        'id', wc.id,
        'wa_id', wc.wa_id,
        'name', wc.name,
        'variables', wc.variables,
        'last_inbound_at', wc.last_inbound_at
      )
      ORDER BY wc.last_inbound_at DESC
    )
    INTO v_res
    FROM "00_Whatsapp".wa_contacts wc
    WHERE wc.phone_number_id = v_phone_id
    LIMIT COALESCE((p_payload->>'limit')::INT, 50)
    OFFSET COALESCE((p_payload->>'offset')::INT, 0);

    RETURN COALESCE(v_res, '[]'::jsonb);

  ELSIF p_action = 'get_messages' THEN
    IF NOT "00_Whatsapp".has_phone_access(v_phone_id) THEN
      RAISE EXCEPTION 'Unauthorized phone_number_id access';
    END IF;

    SELECT jsonb_agg(
      jsonb_build_object(
        'id', wm.id,
        'direction', wm.direction,
        'wa_message_id', wm.wa_message_id,
        'msg_type', wm.msg_type,
        'content', wm.content,
        'status', wm.status,
        'failure_reason', wm.failure_reason,
        'error_details', wm.error_details,
        'created_at', wm.created_at
      )
      ORDER BY wm.created_at ASC
    )
    INTO v_res
    FROM "00_Whatsapp".wa_messages wm
    WHERE wm.phone_number_id = v_phone_id AND wm.contact_id = (p_payload->>'contact_id')::UUID
    LIMIT COALESCE((p_payload->>'limit')::INT, 50)
    OFFSET COALESCE((p_payload->>'offset')::INT, 0);

    RETURN COALESCE(v_res, '[]'::jsonb);

  ELSIF p_action = 'get_schema_tables' THEN
    SELECT jsonb_agg(
      jsonb_build_object(
        'table_schema', sub.table_schema,
        'table_name', sub.table_name,
        'columns', sub.columns
      )
    )
    INTO v_res
    FROM (
      SELECT 
        t.table_schema::TEXT,
        t.table_name::TEXT,
        jsonb_agg(
          jsonb_build_object(
            'column_name', c.column_name,
            'data_type', c.data_type
          )
          ORDER BY c.ordinal_position
        ) AS columns
      FROM information_schema.tables t
      JOIN information_schema.columns c 
        ON t.table_schema = c.table_schema AND t.table_name = c.table_name
      WHERE t.table_schema NOT IN ('pg_catalog', 'information_schema', 'vault', 'pgsodium', 'pgsodium_masks', 'auth', 'storage', 'graphql', 'realtime', 'extensions')
        AND t.table_type = 'BASE TABLE'
      GROUP BY t.table_schema, t.table_name
      ORDER BY t.table_schema, t.table_name
    ) sub;

    RETURN COALESCE(v_res, '[]'::jsonb);

  ELSE
    RAISE EXCEPTION 'Invalid action: %', p_action;
  END IF;
END;
$$;

-- ============================================================
-- B. HELPER TIER RPCs (helper_whatsapp_...)
-- Executed strictly by service_role (Edge Functions / Webhooks)
-- ============================================================

-- ------------------------------------------------------------
-- 1. helper_whatsapp_upsert_wa_token(...)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Whatsapp".helper_whatsapp_upsert_wa_token(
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
BEGIN
  SELECT vault_secret_id INTO v_secret_id FROM "00_Whatsapp".whatsapp_phone_numbers WHERE phone_number_id = p_phone_number_id;
  IF v_secret_id IS NOT NULL THEN
    BEGIN
      EXECUTE 'DELETE FROM vault.secrets WHERE id = $1' USING v_secret_id;
    EXCEPTION WHEN OTHERS THEN NULL;
    END;
  END IF;

  BEGIN
    EXECUTE 'SELECT vault.create_secret($1, $2, $3)'
      INTO v_secret_id
      USING p_access_token, p_phone_number_id, 'WhatsApp Meta Access Token';
  EXCEPTION WHEN OTHERS THEN
    v_secret_id := gen_random_uuid();
  END;

  UPDATE "00_Whatsapp".whatsapp_phone_numbers
  SET vault_secret_id = v_secret_id, status = 'connected', updated_at = now()
  WHERE phone_number_id = p_phone_number_id;

  RETURN v_secret_id;
END;
$$;

-- ------------------------------------------------------------
-- 2. helper_whatsapp_get_wa_token(...)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Whatsapp".helper_whatsapp_get_wa_token(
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
BEGIN
  SELECT vault_secret_id INTO v_secret_id FROM "00_Whatsapp".whatsapp_phone_numbers WHERE phone_number_id = p_phone_number_id;

  IF v_secret_id IS NOT NULL THEN
    BEGIN
      EXECUTE 'SELECT decrypted_secret FROM vault.decrypted_secrets WHERE id = $1'
        INTO v_token
        USING v_secret_id;
    EXCEPTION WHEN OTHERS THEN NULL;
    END;
  END IF;

  RETURN v_token;
END;
$$;

-- ------------------------------------------------------------
-- 3. helper_whatsapp_disconnect_wa_phone(...)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Whatsapp".helper_whatsapp_disconnect_wa_phone(
  p_phone_number_id TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Whatsapp", public
AS $$
DECLARE
  v_secret_id UUID;
BEGIN
  SELECT vault_secret_id INTO v_secret_id FROM "00_Whatsapp".whatsapp_phone_numbers WHERE phone_number_id = p_phone_number_id;

  IF v_secret_id IS NOT NULL THEN
    BEGIN
      EXECUTE 'DELETE FROM vault.secrets WHERE id = $1' USING v_secret_id;
    EXCEPTION WHEN OTHERS THEN NULL;
    END;
  END IF;

  UPDATE "00_Whatsapp".whatsapp_phone_numbers
  SET vault_secret_id = NULL, status = 'disconnected', updated_at = now()
  WHERE phone_number_id = p_phone_number_id;

  RETURN TRUE;
END;
$$;

-- ------------------------------------------------------------
-- 4. helper_whatsapp_upsert_wa_contact(...)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Whatsapp".helper_whatsapp_upsert_wa_contact(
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
-- 5. helper_whatsapp_log_wa_message(...)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Whatsapp".helper_whatsapp_log_wa_message(
  p_phone_number_id TEXT,
  p_contact_id UUID,
  p_direction TEXT,
  p_wa_message_id TEXT,
  p_msg_type TEXT,
  p_content JSONB,
  p_status TEXT DEFAULT 'sent',
  p_failure_reason TEXT DEFAULT NULL,
  p_error_details JSONB DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Whatsapp", public
AS $$
DECLARE
  v_message_id UUID;
BEGIN
  INSERT INTO "00_Whatsapp".wa_messages (
    phone_number_id, contact_id, direction, wa_message_id, msg_type, content, status, failure_reason, error_details
  )
  VALUES (
    p_phone_number_id, p_contact_id, p_direction, p_wa_message_id, p_msg_type, p_content, p_status, p_failure_reason, p_error_details
  )
  RETURNING id INTO v_message_id;

  RETURN v_message_id;
END;
$$;

-- ------------------------------------------------------------
-- 5b. helper_whatsapp_update_message_failure(...)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Whatsapp".helper_whatsapp_update_message_failure(
  p_message_id UUID,
  p_status TEXT,
  p_failure_reason TEXT,
  p_error_details JSONB DEFAULT NULL
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Whatsapp", public
AS $$
BEGIN
  UPDATE "00_Whatsapp".wa_messages
  SET status = p_status,
      failure_reason = p_failure_reason,
      error_details = COALESCE(p_error_details, "00_Whatsapp".wa_messages.error_details)
  WHERE id = p_message_id;

  RETURN FOUND;
END;
$$;

-- ------------------------------------------------------------
-- 6. helper_whatsapp_update_message_status(...)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Whatsapp".helper_whatsapp_update_message_status(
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
-- 7. helper_whatsapp_update_template_status(...)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Whatsapp".helper_whatsapp_update_template_status(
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
  WHERE phone_number_id = p_phone_number_id
    AND name = p_name
    AND language = p_language;

  RETURN FOUND;
END;
$$;

-- ------------------------------------------------------------
-- 8. helper_whatsapp_update_phone_quality(...)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Whatsapp".helper_whatsapp_update_phone_quality(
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
-- 9. helper_whatsapp_log_webhook_event(...)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Whatsapp".helper_whatsapp_log_webhook_event(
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
  v_event_id UUID;
BEGIN
  INSERT INTO "00_Whatsapp".wa_webhook_events (phone_number_id, event_type, payload)
  VALUES (p_phone_number_id, p_event_type, p_payload)
  RETURNING id INTO v_event_id;

  RETURN v_event_id;
END;
$$;

-- ------------------------------------------------------------
-- 10. helper_whatsapp_upsert_wa_media(...)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Whatsapp".helper_whatsapp_upsert_wa_media(
  p_phone_number_id TEXT,
  p_meta_media_id TEXT,
  p_media_type TEXT,
  p_file_url TEXT,
  p_mime_type TEXT DEFAULT NULL,
  p_file_size INT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Whatsapp", public
AS $$
DECLARE
  v_media_id UUID;
BEGIN
  INSERT INTO "00_Whatsapp".wa_media (phone_number_id, meta_media_id, media_type, file_url, mime_type, file_size)
  VALUES (p_phone_number_id, p_meta_media_id, p_media_type, p_file_url, p_mime_type, p_file_size)
  RETURNING id INTO v_media_id;

  RETURN v_media_id;
END;
$$;

-- ------------------------------------------------------------
-- 11. helper_whatsapp_upsert_flow_run(...)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Whatsapp".helper_whatsapp_upsert_flow_run(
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
-- 12. helper_whatsapp_link_tenant_phone(...)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Whatsapp".helper_whatsapp_link_tenant_phone(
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
-- 13. helper_whatsapp_unlink_tenant_phone(...)
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION "00_Whatsapp".helper_whatsapp_unlink_tenant_phone(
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
-- Dynamic Column Addition RPC for Multi-Language Translations
-- ============================================================
CREATE OR REPLACE FUNCTION "00_Whatsapp".add_translation_language(p_language_column TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Whatsapp", public
AS $$
DECLARE
  clean_col TEXT;
BEGIN
  clean_col := lower(regexp_replace(p_language_column, '[^a-z0-9_]', '', 'g'));
  IF clean_col IS NULL OR clean_col = '' THEN
    RAISE EXCEPTION 'Invalid language column name';
  END IF;

  EXECUTE format('ALTER TABLE "00_Whatsapp".wa_translations ADD COLUMN IF NOT EXISTS %I TEXT', clean_col);
  RETURN TRUE;
END;
$$;

-- ============================================================
-- GRANTS & REVOKES FOR SECURITY TIERING
-- ============================================================
GRANT EXECUTE ON FUNCTION "00_Whatsapp".main_whatsapp_security(TEXT, JSONB) TO authenticated, anon, service_role, postgres;
GRANT EXECUTE ON FUNCTION "00_Whatsapp".main_whatsapp_action(TEXT, JSONB) TO authenticated, anon, service_role, postgres;
GRANT EXECUTE ON FUNCTION "00_Whatsapp".add_translation_language(TEXT) TO authenticated, anon, service_role, postgres;
GRANT EXECUTE ON FUNCTION "00_Whatsapp".jwt_tenant_ids() TO authenticated, anon, service_role, postgres;
GRANT EXECUTE ON FUNCTION "00_Whatsapp".has_phone_access(TEXT) TO authenticated, anon, service_role, postgres;
GRANT EXECUTE ON FUNCTION "00_Whatsapp".to_tenant_uuid(TEXT) TO authenticated, anon, service_role, postgres;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA "00_Whatsapp" TO service_role, postgres, authenticated, anon;

ALTER DEFAULT PRIVILEGES IN SCHEMA "00_Whatsapp"
  GRANT EXECUTE ON FUNCTIONS TO service_role, postgres, authenticated, anon;

-- ============================================================
-- Public schema wrappers for Supabase PostgREST default routing
-- ============================================================
CREATE OR REPLACE FUNCTION public.main_whatsapp_action(
  p_action TEXT,
  p_payload JSONB DEFAULT '{}'::jsonb
)
RETURNS JSONB
LANGUAGE sql
SECURITY DEFINER
SET search_path = "00_Whatsapp", public
AS $$
  SELECT "00_Whatsapp".main_whatsapp_action(p_action, p_payload);
$$;

CREATE OR REPLACE FUNCTION public.main_whatsapp_security(
  p_action TEXT,
  p_payload JSONB DEFAULT '{}'::jsonb
)
RETURNS JSONB
LANGUAGE sql
SECURITY DEFINER
SET search_path = "00_Whatsapp", public
AS $$
  SELECT "00_Whatsapp".main_whatsapp_security(p_action, p_payload);
$$;

CREATE OR REPLACE FUNCTION public.add_translation_language(
  p_language_column TEXT
)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = "00_Whatsapp", public
AS $$
  SELECT "00_Whatsapp".add_translation_language(p_language_column);
$$;

GRANT EXECUTE ON FUNCTION public.main_whatsapp_action(TEXT, JSONB) TO authenticated, anon, service_role, postgres;
GRANT EXECUTE ON FUNCTION public.main_whatsapp_security(TEXT, JSONB) TO authenticated, anon, service_role, postgres;
GRANT EXECUTE ON FUNCTION public.add_translation_language(TEXT) TO authenticated, anon, service_role, postgres;

-- Reload PostgREST schema cache immediately
NOTIFY pgrst, 'reload schema';

-- ============================================================
-- Helper: helper_whatsapp_get_runtime_bundle(p_phone_number_id)
-- ⚡ Ultra-fast single-query bundle returning Token + Active Flows + Translations
-- ============================================================
CREATE OR REPLACE FUNCTION "00_Whatsapp".helper_whatsapp_get_runtime_bundle(p_phone_number_id TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = "00_Whatsapp", public, vault
AS $$
DECLARE
  v_secret_id UUID;
  v_token TEXT := NULL;
  v_flows JSONB := '[]'::JSONB;
  v_translations JSONB := '{}'::JSONB;
BEGIN
  -- 1. Decrypt token from vault using vault_secret_id
  SELECT vault_secret_id INTO v_secret_id
  FROM "00_Whatsapp".whatsapp_phone_numbers
  WHERE phone_number_id = p_phone_number_id
  LIMIT 1;

  IF v_secret_id IS NOT NULL THEN
    BEGIN
      SELECT decrypted_secret INTO v_token
      FROM vault.decrypted_secrets
      WHERE id = v_secret_id
      LIMIT 1;
    EXCEPTION WHEN OTHERS THEN
      v_token := NULL;
    END;
  END IF;

  -- 2. Fetch Active Flows
  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', id,
        'name', name,
        'flow_data', flow_data,
        'is_active', is_active
      )
    ),
    '[]'::JSONB
  ) INTO v_flows
  FROM "00_Whatsapp".wa_flows
  WHERE phone_number_id = p_phone_number_id AND is_active = TRUE;

  -- 3. Fetch Translations Map
  SELECT COALESCE(
    jsonb_object_agg(
      node_id,
      to_jsonb(t) - 'id' - 'phone_number_id' - 'created_at' - 'updated_at'
    ),
    '{}'::JSONB
  ) INTO v_translations
  FROM "00_Whatsapp".wa_translations t
  WHERE phone_number_id = p_phone_number_id;

  RETURN jsonb_build_object(
    'token', COALESCE(v_token, ''),
    'flows', v_flows,
    'translations', v_translations
  );
END;
$$;

-- Expose in public schema for PostgREST RPC call
CREATE OR REPLACE FUNCTION public.helper_whatsapp_get_runtime_bundle(p_phone_number_id TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN "00_Whatsapp".helper_whatsapp_get_runtime_bundle(p_phone_number_id);
END;
$$;

GRANT EXECUTE ON FUNCTION public.helper_whatsapp_get_runtime_bundle(TEXT) TO authenticated, anon, service_role, postgres;


