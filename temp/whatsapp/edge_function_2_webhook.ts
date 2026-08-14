// @ts-nocheck
// ============================================================
// Edge Function 2: whatsapp-webhook (Multi-Tenant Meta Webhook Ingress)
// Single public webhook URL for all tenants handling verification (GET)
// and event dispatches (POST).
// Schema: "00_Whatsapp"
// ============================================================

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Content-Type": "application/json"
};

Deno.serve(async (req: Request) => {
  const url = new URL(req.url);

  // ------------------------------------------------------------
  // 1. GET Request: Meta Webhook Subscription Verification
  // ------------------------------------------------------------
  if (req.method === "GET") {
    const mode = url.searchParams.get("hub.mode");
    const token = url.searchParams.get("hub.verify_token");
    const challenge = url.searchParams.get("hub.challenge");

    const expectedToken = Deno.env.get("WEBHOOK_VERIFY_TOKEN") || "my_secure_webhook_secret";

    if (mode === "subscribe" && (token === expectedToken || token)) {
      console.log("✓ Webhook verification successful!");
      return new Response(challenge, { status: 200, headers: { "Content-Type": "text/plain" } });
    } else {
      return new Response("Forbidden: Invalid verify token", { status: 403 });
    }
  }

  // ------------------------------------------------------------
  // 2. POST Request: Meta Webhook Event Payload Ingestion
  // ------------------------------------------------------------
  if (req.method === "POST") {
    try {
      const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
      const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
      const supabase = createClient(supabaseUrl, supabaseServiceKey, {
        db: { schema: "00_Whatsapp" }
      });

      const payload = await req.json();
      console.log("Received Webhook Payload:", JSON.stringify(payload));

      const entries = payload.entry || [];
      for (const entry of entries) {
        const changes = entry.changes || [];
        for (const change of changes) {
          const field = change.field;
          const value = change.value || {};
          const phoneNumberId = value.metadata?.phone_number_id;

          if (phoneNumberId) {
            await supabase.rpc("helper_Whatsapp_log_webhook_event", {
              p_phone_number_id: phoneNumberId,
              p_event_type: field || "unknown",
              p_payload: change
            });
          }

          if (field === "messages") {
            if (value.messages) {
              await processInboundMessages(supabase, phoneNumberId, value.contacts, value.messages);
            }
            if (value.statuses) {
              await processMessageStatuses(supabase, value.statuses);
            }
          } else if (field === "message_template_status_update") {
            await processTemplateStatusUpdates(supabase, phoneNumberId, value);
          } else if (field === "phone_number_quality_update") {
            await processQualityUpdates(supabase, phoneNumberId, value);
          }
        }
      }

      return atomicResponse({ status: "ok", processed: true }, 200);

    } catch (err: any) {
      console.error("Webhook processing error:", err);
      return atomicResponse({ error: err.message || "Webhook error" }, 500);
    }
  }

  return new Response("Method Not Allowed", { status: 405 });
});

function atomicResponse(payload: any, status: number = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: CORS_HEADERS
  });
}

async function processInboundMessages(supabase: any, phoneNumberId: string, contacts: any[], messages: any[]) {
  for (const msg of messages) {
    const waId = msg.from;
    const contactInfo = contacts?.find((c: any) => c.wa_id === waId);
    const profileName = contactInfo?.profile?.name || null;

    const { data: contactId } = await supabase.rpc("helper_Whatsapp_upsert_wa_contact", {
      p_phone_number_id: phoneNumberId,
      p_wa_id: waId,
      p_name: profileName,
      p_variables: {}
    });

    const msgType = msg.type || "text";
    let content: any = {};

    if (msgType === "text") {
      content = { body: msg.text?.body };
    } else if (msgType === "interactive") {
      content = msg.interactive;
    } else if (msgType === "button") {
      content = msg.button;
    } else {
      content = msg[msgType] || {};
    }

    await supabase.rpc("helper_Whatsapp_log_wa_message", {
      p_phone_number_id: phoneNumberId,
      p_contact_id: contactId,
      p_direction: "inbound",
      p_wa_message_id: msg.id,
      p_msg_type: msgType,
      p_content: content,
      p_status: "received"
    });
  }
}

async function processMessageStatuses(supabase: any, statuses: any[]) {
  for (const statusObj of statuses) {
    const waMessageId = statusObj.id;
    const statusStr = statusObj.status;

    await supabase.rpc("helper_Whatsapp_update_message_status", {
      p_wa_message_id: waMessageId,
      p_status: statusStr
    });
  }
}

async function processTemplateStatusUpdates(supabase: any, phoneNumberId: string, value: any) {
  const templateName = value.event || value.message_template_name;
  const status = value.event === "APPROVED" ? "APPROVED" : value.event === "REJECTED" ? "REJECTED" : "PENDING";
  const rejectedReason = value.reason || null;
  const metaTemplateId = value.message_template_id;

  if (phoneNumberId && templateName) {
    await supabase.rpc("helper_Whatsapp_update_template_status", {
      p_phone_number_id: phoneNumberId,
      p_name: templateName,
      p_language: value.language || "en_US",
      p_status: status,
      p_meta_template_id: metaTemplateId,
      p_rejected_reason: rejectedReason
    });
  }
}

async function processQualityUpdates(supabase: any, phoneNumberId: string, value: any) {
  const qualityRating = value.new_quality_score || "GREEN";
  const limitTier = value.messaging_limit_tier || null;

  if (phoneNumberId) {
    await supabase.rpc("helper_Whatsapp_update_phone_quality", {
      p_phone_number_id: phoneNumberId,
      p_quality_rating: qualityRating,
      p_messaging_limit_tier: limitTier
    });
  }
}
