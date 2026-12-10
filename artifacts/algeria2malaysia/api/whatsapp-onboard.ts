import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClient } from "@supabase/supabase-js";

/**
 * Finishes Meta Embedded Signup (WhatsApp Business app "coexistence") for the CRM page /crm/whatsapp.
 *
 * 1. Only a signed-in CRM member may call it (Supabase session token, checked against crm_members).
 * 2. Swaps the one-time code from the popup for a business token (needs the app secret, server only).
 * 3. Subscribes our app to the WhatsApp Business Account, so Meta sends its messages to /api/whatsapp.
 * 4. Asks Meta to send the saved contacts and up to 6 months of chat history (coexistence sync;
 *    Meta only allows this within 24 h of onboarding). /api/whatsapp turns those into leads.
 *
 * The token is used once and not stored.
 *
 * Env: WHATSAPP_APP_SECRET, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_URL (or VITE_SUPABASE_URL),
 *      META_APP_ID (optional, defaults to the A2M CRM app).
 */

const GRAPH = "https://graph.facebook.com/v23.0";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const appId = process.env.META_APP_ID || "2950898581946317";
  const appSecret = process.env.WHATSAPP_APP_SECRET;
  const sbUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const sbKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!appSecret || !sbUrl || !sbKey) {
    return res.status(500).json({ error: "ناقصين متغيرات في Vercel: WHATSAPP_APP_SECRET / SUPABASE_SERVICE_ROLE_KEY" });
  }

  // 1. CRM member only
  const jwt = String(req.headers.authorization ?? "").replace(/^Bearer\s+/i, "");
  const db = createClient(sbUrl, sbKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: userData } = await db.auth.getUser(jwt);
  const email = userData.user?.email?.toLowerCase();
  if (!email) return res.status(401).json({ error: "سجّل الدخول للـ CRM من جديد." });
  const { data: member } = await db.from("crm_members").select("email").ilike("email", email).maybeSingle();
  if (!member) return res.status(403).json({ error: "هاد الحساب ماهوش عضو في الـ CRM." });

  const body = (typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body) ?? {};
  const code = String(body.code ?? "");
  const wabaId = String(body.waba_id ?? "").replace(/\D/g, "");
  const phoneId = String(body.phone_number_id ?? "").replace(/\D/g, "");
  if (!code) return res.status(400).json({ error: "ما وصلش الكود من Meta." });
  if (!wabaId) return res.status(400).json({ error: "Meta ما بعثتش رقم حساب WhatsApp (WABA). عاود الربط." });

  try {
    // 2. code → business token
    const tokenRes = await graph(
      `${GRAPH}/oauth/access_token?` +
        new URLSearchParams({ client_id: appId, client_secret: appSecret, code }).toString(),
    );
    const token: string = tokenRes.access_token;

    // 3. messages from this WABA → our webhook
    await graph(`${GRAPH}/${wabaId}/subscribed_apps`, token, {});

    // 4. coexistence: contacts + history (best effort; the connection works without it)
    let historyRequested = false;
    if (phoneId) {
      try {
        await graph(`${GRAPH}/${phoneId}/smb_app_data`, token, { messaging_product: "whatsapp", sync_type: "smb_app_state_sync" });
        await graph(`${GRAPH}/${phoneId}/smb_app_data`, token, { messaging_product: "whatsapp", sync_type: "history" });
        historyRequested = true;
      } catch (err) {
        console.warn("whatsapp-onboard: history/contacts sync not started", err);
      }
    }

    console.log(`whatsapp-onboard: connected WABA ${wabaId} phone ${phoneId || "?"} by ${email}`);
    return res.status(200).json({ ok: true, waba_id: wabaId, phone_number_id: phoneId || null, history_requested: historyRequested });
  } catch (err) {
    console.error("whatsapp-onboard failed", err);
    return res.status(502).json({ error: err instanceof Error ? err.message : "Meta رفضت الطلب" });
  }
}

async function graph(url: string, token?: string, json?: Record<string, unknown>) {
  const r = await fetch(url, {
    method: json ? "POST" : "GET",
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(json ? { "Content-Type": "application/json" } : {}),
    },
    body: json ? JSON.stringify(json) : undefined,
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok || data.error) {
    throw new Error(`Meta: ${data.error?.message ?? `HTTP ${r.status}`}`);
  }
  return data;
}
