// @ts-nocheck
// ============================================================
// Edge Function 1: whatsapp-api (Action Router for Tenant Operations & Graph API)
// Consolidated Edge Function handling: onboard-phone, send-message, submit-template,
// delete-template, sync-templates, and upload-media.
// Schema: "00_Whatsapp"
// ============================================================

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json"
};

// Modern Native Deno Request Handler
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const supabase = createClient(supabaseUrl, supabaseServiceKey, {
      db: { schema: "00_Whatsapp" }
    });

    const body = await req.json();
    const action = body.action;

    let result;
    switch (action) {
      case "onboard-phone":
        result = await handleOnboardPhone(supabase, body);
        break;

      case "send-message":
        result = await handleSendMessage(supabase, body);
        break;

      case "submit-template":
        result = await handleSubmitTemplate(supabase, body);
        break;

      case "delete-template":
        result = await handleDeleteTemplate(supabase, body);
        break;

      case "sync-templates":
        result = await handleSyncTemplates(supabase, body);
        break;

      case "upload-media":
        result = await handleUploadMedia(supabase, body);
        break;

      default:
        return atomicResponse({ error: `Unknown action: '${action}'` }, 400);
    }

    return atomicResponse(result, 200);

  } catch (err: any) {
    console.error("whatsapp-api edge function error:", err);
    return atomicResponse({ error: err.message || "Internal Server Error" }, 500);
  }
});

// Helper for Atomic HTTP Return Response
function atomicResponse(payload: any, status: number = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: CORS_HEADERS
  });
}

// ------------------------------------------------------------
// Internal Action Handler 1: Onboard Phone Number
// ------------------------------------------------------------
async function handleOnboardPhone(supabase: any, body: any) {
  const { tenant_id, phone_number_id, waba_id, business_id, display_phone_number, verified_name, access_token } = body;

  if (!tenant_id || !phone_number_id || !waba_id || !display_phone_number || !verified_name || !access_token) {
    throw new Error("Missing required onboarding fields");
  }

  // 1. Create or update whatsapp_phone_numbers record
  const { error: phoneErr } = await supabase
    .from("whatsapp_phone_numbers")
    .upsert({
      phone_number_id,
      waba_id,
      business_id: business_id || null,
      display_phone_number,
      verified_name,
      status: "connected",
      quality_rating: "GREEN"
    });
  if (phoneErr) throw new Error(`Database error saving phone: ${phoneErr.message}`);

  // 2. Store access token securely in Supabase Vault via helper_Whatsapp_upsert_wa_token
  const { data: vaultId, error: tokenErr } = await supabase.rpc("helper_Whatsapp_upsert_wa_token", {
    p_phone_number_id: phone_number_id,
    p_access_token: access_token
  });
  if (tokenErr) throw new Error(`Vault token storage error: ${tokenErr.message}`);

  // 3. Link tenant phone via helper_Whatsapp_link_tenant_phone
  const { error: linkErr } = await supabase.rpc("helper_Whatsapp_link_tenant_phone", {
    p_tenant_id: tenant_id,
    p_phone_number_id: phone_number_id,
    p_role: "owner"
  });
  if (linkErr) throw new Error(`Tenant linking error: ${linkErr.message}`);

  return {
    success: true,
    message: `Phone number ${display_phone_number} successfully onboarded for tenant ${tenant_id}`,
    vault_secret_id: vaultId
  };
}

// ------------------------------------------------------------
// Internal Action Handler 2: Send WhatsApp Message via Meta Graph API
// ------------------------------------------------------------
async function handleSendMessage(supabase: any, body: any) {
  const { phone_number_id, to_wa_id, msg_type, message_payload } = body;

  if (!phone_number_id || !to_wa_id || !message_payload) {
    throw new Error("Missing required send-message fields (phone_number_id, to_wa_id, message_payload)");
  }

  // 1. Retrieve decrypted token from Vault
  const { data: accessToken, error: tokenErr } = await supabase.rpc("helper_Whatsapp_get_wa_token", {
    p_phone_number_id: phone_number_id
  });
  if (tokenErr || !accessToken) throw new Error("Failed to retrieve access token for phone number");

  // 2. Post to Meta Graph API v18.0
  const metaRes = await fetch(`https://graph.facebook.com/v18.0/${phone_number_id}/messages`, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${accessToken}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: to_wa_id,
      type: msg_type || "text",
      ...message_payload
    })
  });

  const metaData = await metaRes.json();
  if (!metaRes.ok) {
    throw new Error(`Meta Graph API Error: ${JSON.stringify(metaData.error || metaData)}`);
  }

  const waMessageId = metaData.messages?.[0]?.id;

  // 3. Upsert contact & log outbound message
  const { data: contactId } = await supabase.rpc("helper_Whatsapp_upsert_wa_contact", {
    p_phone_number_id: phone_number_id,
    p_wa_id: to_wa_id
  });

  const { data: msgId } = await supabase.rpc("helper_Whatsapp_log_wa_message", {
    p_phone_number_id: phone_number_id,
    p_contact_id: contactId,
    p_direction: "outbound",
    p_wa_message_id: waMessageId,
    p_msg_type: msg_type || "text",
    p_content: message_payload,
    p_status: "sent"
  });

  return {
    success: true,
    wa_message_id: waMessageId,
    db_message_id: msgId
  };
}

// ------------------------------------------------------------
// Internal Action Handler 3: Submit Template to Meta Graph API
// ------------------------------------------------------------
async function handleSubmitTemplate(supabase: any, body: any) {
  const { phone_number_id, waba_id, name, category, language, components } = body;

  if (!phone_number_id || !waba_id || !name || !category || !components) {
    throw new Error("Missing template submission parameters");
  }

  const { data: accessToken } = await supabase.rpc("helper_Whatsapp_get_wa_token", {
    p_phone_number_id: phone_number_id
  });
  if (!accessToken) throw new Error("Access token missing for phone number");

  const metaRes = await fetch(`https://graph.facebook.com/v18.0/${waba_id}/message_templates`, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${accessToken}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      name,
      category,
      language: language || "en_US",
      components
    })
  });

  const metaData = await metaRes.json();
  if (!metaRes.ok) {
    throw new Error(`Meta Template Creation Error: ${JSON.stringify(metaData.error || metaData)}`);
  }

  const metaTemplateId = metaData.id;

  // Update status to PENDING
  await supabase.rpc("helper_Whatsapp_update_template_status", {
    p_phone_number_id: phone_number_id,
    p_name: name,
    p_language: language || "en_US",
    p_status: "PENDING",
    p_meta_template_id: metaTemplateId
  });

  return {
    success: true,
    meta_template_id: metaTemplateId,
    status: "PENDING"
  };
}

// ------------------------------------------------------------
// Internal Action Handler 4: Delete Template from Meta & DB
// ------------------------------------------------------------
async function handleDeleteTemplate(supabase: any, body: any) {
  const { phone_number_id, waba_id, name } = body;

  const { data: accessToken } = await supabase.rpc("helper_Whatsapp_get_wa_token", {
    p_phone_number_id: phone_number_id
  });
  if (!accessToken) throw new Error("Access token missing");

  const metaRes = await fetch(`https://graph.facebook.com/v18.0/${waba_id}/message_templates?name=${encodeURIComponent(name)}`, {
    method: "DELETE",
    headers: { "Authorization": `Bearer ${accessToken}` }
  });

  const metaData = await metaRes.json();

  // Delete local row
  await supabase
    .from("wa_templates")
    .delete()
    .eq("phone_number_id", phone_number_id)
    .eq("name", name);

  return {
    success: true,
    meta_response: metaData
  };
}

// ------------------------------------------------------------
// Internal Action Handler 5: Sync Templates from Meta
// ------------------------------------------------------------
async function handleSyncTemplates(supabase: any, body: any) {
  const { phone_number_id, waba_id } = body;

  const { data: accessToken } = await supabase.rpc("helper_Whatsapp_get_wa_token", {
    p_phone_number_id: phone_number_id
  });
  if (!accessToken) throw new Error("Access token missing");

  const metaRes = await fetch(`https://graph.facebook.com/v18.0/${waba_id}/message_templates?limit=250`, {
    headers: { "Authorization": `Bearer ${accessToken}` }
  });

  const metaData = await metaRes.json();
  if (!metaRes.ok) throw new Error(`Meta Sync Error: ${JSON.stringify(metaData.error || metaData)}`);

  const templatesList = metaData.data || [];
  for (const t of templatesList) {
    await supabase.rpc("helper_Whatsapp_update_template_status", {
      p_phone_number_id: phone_number_id,
      p_name: t.name,
      p_language: t.language || "en_US",
      p_status: t.status,
      p_meta_template_id: t.id,
      p_rejected_reason: t.rejected_reason || null
    });
  }

  return {
    success: true,
    synced_count: templatesList.length
  };
}

// ------------------------------------------------------------
// Internal Action Handler 6: Upload Media (WEBP Image <= 500KB Only)
// ------------------------------------------------------------
async function handleUploadMedia(supabase: any, body: any) {
  const { phone_number_id, file_base64, file_name, file_size, mime_type } = body;

  // Strict Validation: WEBP only, <= 500KB (512,000 bytes), NO Video
  if (mime_type !== "image/webp") {
    throw new Error("Invalid format: Only image/webp files are permitted");
  }

  if (file_size > 512000) {
    throw new Error(`File size ${(file_size / 1024).toFixed(1)}KB exceeds 500KB limit`);
  }

  const { data: accessToken } = await supabase.rpc("helper_Whatsapp_get_wa_token", {
    p_phone_number_id: phone_number_id
  });
  if (!accessToken) throw new Error("Access token missing");

  // 1. Upload to Supabase Storage public bucket 'images'
  const buffer = Uint8Array.from(atob(file_base64), c => c.charCodeAt(0));
  const storagePath = `${phone_number_id}/${Date.now()}_${file_name}`;

  const { error: storageErr } = await supabase
    .storage
    .from("images")
    .upload(storagePath, buffer, {
      contentType: "image/webp",
      upsert: true
    });

  if (storageErr) throw new Error(`Supabase Storage Error: ${storageErr.message}`);

  const { data: urlData } = supabase.storage.from("images").getPublicUrl(storagePath);
  const publicUrl = urlData.publicUrl;

  // 2. Upload handle to Meta Graph API /v18.0/{phone_number_id}/media
  const formData = new FormData();
  formData.append("file", new Blob([buffer], { type: "image/webp" }), file_name);
  formData.append("messaging_product", "whatsapp");

  const metaRes = await fetch(`https://graph.facebook.com/v18.0/${phone_number_id}/media`, {
    method: "POST",
    headers: { "Authorization": `Bearer ${accessToken}` },
    body: formData
  });

  const metaData = await metaRes.json();
  if (!metaRes.ok) throw new Error(`Meta Media Upload Error: ${JSON.stringify(metaData.error || metaData)}`);

  const metaMediaId = metaData.id;

  // 3. Store record via helper_Whatsapp_upsert_wa_media
  const { data: mediaId } = await supabase.rpc("helper_Whatsapp_upsert_wa_media", {
    p_phone_number_id: phone_number_id,
    p_meta_media_id: metaMediaId,
    p_media_type: "image",
    p_file_url: publicUrl,
    p_mime_type: "image/webp",
    p_file_size: file_size
  });

  return {
    success: true,
    meta_media_id: metaMediaId,
    public_url: publicUrl,
    db_media_id: mediaId
  };
}
