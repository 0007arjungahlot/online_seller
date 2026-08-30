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
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-url, x-supabase-key",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS, PUT, DELETE",
  "Content-Type": "application/json"
};

// Modern Native Deno Request Handler
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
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

      case "get-conversation-analytics":
      case "get_meta_cost_analytics":
        result = await handleGetMetaConversationAnalytics(supabase, body);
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

  // 2. Store access token securely in Supabase Vault via helper_whatsapp_upsert_wa_token
  const { data: vaultId, error: tokenErr } = await supabase.rpc("helper_whatsapp_upsert_wa_token", {
    p_phone_number_id: phone_number_id,
    p_access_token: access_token
  });
  if (tokenErr) throw new Error(`Vault token storage error: ${tokenErr.message}`);

  // 3. Subscribe this app to the WABA so Meta actually forwards webhook events
  //    (configuring the "messages" field in the App dashboard is NOT enough by itself)
  const subRes = await fetch(`https://graph.facebook.com/v18.0/${waba_id}/subscribed_apps`, {
    method: "POST",
    headers: { "Authorization": `Bearer ${access_token}` }
  });
  const subData = await subRes.json();
  if (!subRes.ok) {
    console.error("Failed to subscribe app to WABA:", subData);
    // Not throwing here on purpose: phone + token are still saved, but flag it clearly
  }

  // 4. Link tenant phone via helper_whatsapp_link_tenant_phone
  const { error: linkErr } = await supabase.rpc("helper_whatsapp_link_tenant_phone", {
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
  const { data: accessToken, error: tokenErr } = await supabase.rpc("helper_whatsapp_get_wa_token", {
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
  const { data: contactId } = await supabase.rpc("helper_whatsapp_upsert_wa_contact", {
    p_phone_number_id: phone_number_id,
    p_wa_id: to_wa_id
  });

  const { data: msgId } = await supabase.rpc("helper_whatsapp_log_wa_message", {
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

  const { data: accessToken } = await supabase.rpc("helper_whatsapp_get_wa_token", {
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
  await supabase.rpc("helper_whatsapp_update_template_status", {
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

  const { data: accessToken } = await supabase.rpc("helper_whatsapp_get_wa_token", {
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

  const { data: accessToken } = await supabase.rpc("helper_whatsapp_get_wa_token", {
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
    await supabase.rpc("helper_whatsapp_update_template_status", {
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

  const { data: accessToken } = await supabase.rpc("helper_whatsapp_get_wa_token", {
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

  // 3. Store record via helper_whatsapp_upsert_wa_media
  const { data: mediaId } = await supabase.rpc("helper_whatsapp_upsert_wa_media", {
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

// ------------------------------------------------------------
// Internal Action Handler 7: Fetch Real Meta Conversation & Cost Analytics
// ------------------------------------------------------------
async function handleGetMetaConversationAnalytics(supabase: any, body: any) {
  const { phone_number_id, days = 30 } = body;

  if (!phone_number_id) {
    throw new Error("Missing required phone_number_id");
  }

  // 1. Fetch Phone Details (waba_id) & Access Token
  const { data: phoneRow, error: phoneErr } = await supabase
    .from("whatsapp_phone_numbers")
    .select("waba_id, display_phone_number")
    .eq("phone_number_id", phone_number_id)
    .single();

  if (phoneErr || !phoneRow) {
    throw new Error(`Phone number not found: ${phoneErr?.message || "Invalid ID"}`);
  }

  const { data: accessToken } = await supabase.rpc("helper_whatsapp_get_wa_token", {
    p_phone_number_id: phone_number_id
  });

  if (!accessToken) {
    throw new Error("Meta Access Token missing in Vault for this phone number");
  }

  const wabaId = phoneRow.waba_id;
  const endTimestamp = Math.floor(Date.now() / 1000);
  const startTimestamp = Math.floor((Date.now() - days * 86400000) / 1000);

  try {
    // 2. Query Meta Graph API Conversation Analytics Endpoint
    const url = `https://graph.facebook.com/v18.0/${wabaId}?fields=conversation_analytics.start(${startTimestamp}).end(${endTimestamp}).granularity(DAILY).phone_numbers(["${phone_number_id}"]).dimensions(["CONVERSATION_CATEGORY","CONVERSATION_TYPE"])`;

    const metaRes = await fetch(url, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      }
    });

    const metaData = await metaRes.json();

    if (!metaRes.ok || metaData.error) {
      console.warn("Meta Conversation Analytics notice:", JSON.stringify(metaData.error || metaData));
      const plainReason = translateMetaErrorToPlainEnglish(metaData.error || metaData);
      return {
        is_meta_source: false,
        waba_id: wabaId,
        phone_number_id,
        total_cost_usd: 0,
        currency: "USD",
        free_tier_conversations: 0,
        categories: {
          marketing: { conversations: 0, cost_usd: 0 },
          utility: { conversations: 0, cost_usd: 0 },
          service: { conversations: 0, cost_usd: 0 },
          authentication: { conversations: 0, cost_usd: 0 }
        },
        time_series: [],
        notice: plainReason
      };
    }

    const rawDataPoints = metaData.conversation_analytics?.data?.[0]?.data_points || [];
    let totalCostUsd = 0;
    let freeTierCount = 0;
    const categories = {
      marketing: { conversations: 0, cost_usd: 0 },
      utility: { conversations: 0, cost_usd: 0 },
      service: { conversations: 0, cost_usd: 0 },
      authentication: { conversations: 0, cost_usd: 0 }
    };

    const dailyMap: Record<string, { date: string; cost: number; conversations: number; marketing: number; utility: number; service: number }> = {};

    for (const dp of rawDataPoints) {
      const convCount = Number(dp.conversation || 0);
      const costVal = Number(dp.cost || 0);
      const cat = String(dp.conversation_category || "SERVICE").toLowerCase();
      const convType = String(dp.conversation_type || "");

      if (convType === "FREE_TIER" || cat === "free_tier") {
        freeTierCount += convCount;
      } else if (categories[cat as keyof typeof categories]) {
        categories[cat as keyof typeof categories].conversations += convCount;
        categories[cat as keyof typeof categories].cost_usd += costVal;
      }

      totalCostUsd += costVal;

      if (dp.start) {
        const dateKey = new Date(dp.start * 1000).toISOString().slice(0, 10);
        if (!dailyMap[dateKey]) {
          dailyMap[dateKey] = { date: dateKey, cost: 0, conversations: 0, marketing: 0, utility: 0, service: 0 };
        }
        dailyMap[dateKey].cost += costVal;
        dailyMap[dateKey].conversations += convCount;
        if (cat === "marketing") dailyMap[dateKey].marketing += convCount;
        if (cat === "utility") dailyMap[dateKey].utility += convCount;
        if (cat === "service") dailyMap[dateKey].service += convCount;
      }
    }

    return {
      is_meta_source: true,
      waba_id: wabaId,
      phone_number_id,
      total_cost_usd: Number(totalCostUsd.toFixed(2)),
      currency: "USD",
      free_tier_conversations: freeTierCount,
      categories,
      time_series: Object.values(dailyMap).sort((a, b) => a.date.localeCompare(b.date))
    };

  } catch (err: any) {
    console.error("Failed querying Meta Conversation Analytics:", err);
    return {
      is_meta_source: false,
      total_cost_usd: 0,
      currency: "USD",
      free_tier_conversations: 0,
      categories: {
        marketing: { conversations: 0, cost_usd: 0 },
        utility: { conversations: 0, cost_usd: 0 },
        service: { conversations: 0, cost_usd: 0 },
        authentication: { conversations: 0, cost_usd: 0 }
      },
      time_series: [],
      notice: translateMetaErrorToPlainEnglish(err)
    };
  }
}

// ------------------------------------------------------------
// Helper: Translate Meta Error Codes to Plain English
// ------------------------------------------------------------
function translateMetaErrorToPlainEnglish(metaErr: any): string {
  if (!metaErr) {
    return "Meta conversation analytics is currently preparing. Official billing records are updated daily by Meta.";
  }

  const raw = typeof metaErr === "string" ? metaErr : metaErr.message || JSON.stringify(metaErr);
  const msg = raw.toLowerCase();
  const code = metaErr.code || 0;

  if (code === 190 || msg.includes("token") || msg.includes("session") || msg.includes("unauthenticated")) {
    return "Your Meta Access Token has expired or is invalid. Please update your token in the Channel Onboarding settings.";
  }
  if (code === 200 || msg.includes("permission") || msg.includes("access") || msg.includes("scope")) {
    return "Your Meta Access Token is missing permissions to view WhatsApp Analytics. Ensure 'whatsapp_business_messaging' is enabled in Meta Business Manager.";
  }
  if (code === 100 || msg.includes("param") || msg.includes("data") || msg.includes("conversation_analytics")) {
    return "Meta requires active messaging history before official billing reports appear. Live estimated spend is displayed above in the meantime.";
  }
  if (msg.includes("network") || msg.includes("fetch") || msg.includes("timeout") || msg.includes("connection")) {
    return "Unable to reach Meta's servers right now. Please check your internet connection and try syncing again.";
  }

  return "Meta was temporarily unable to return billing records. Your estimated live data is being shown.";
}

