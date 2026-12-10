import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createHmac, timingSafeEqual } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * WhatsApp (Meta Cloud API / Business app coexistence) → CRM.
 *
 * Meta calls this URL:
 *   GET  once, to verify the webhook (hub.verify_token must match WHATSAPP_VERIFY_TOKEN)
 *   POST for every event. We use:
 *     - field "messages"            → a client wrote to us: create the lead if the number is new,
 *                                     link the partner ("APU KARIM"), log the message in the timeline
 *     - field "smb_message_echoes"  → a message sent from our Business app / bot: if it carries the
 *                                     bot's "[LEAD: …]" summary, fill the lead's fields from it
 *     - field "history"             → old chats, sent once when the number is connected: one lead per chat
 *     - field "smb_app_state_sync"  → saved contacts: only used to name leads that have no name
 *
 * Env (Vercel → Settings → Environment Variables, never in the code):
 *   WHATSAPP_VERIFY_TOKEN       any secret word, also typed in Meta → Webhook → Verify token
 *   WHATSAPP_APP_SECRET         Meta app → App settings → Basic → App secret (checks the request is from Meta)
 *   SUPABASE_SERVICE_ROLE_KEY   Supabase → Project settings → API keys → service_role (server only!)
 *   SUPABASE_URL                optional; falls back to VITE_SUPABASE_URL
 *
 * Self-contained on purpose: the summary parser mirrors src/crm/lib/parseLeadSummary.ts
 * (Vercel compiles api/ files on their own, so we don't import from src/).
 */

export const config = { api: { bodyParser: false } };

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === "GET") return verify(req, res);
  if (req.method !== "POST") return res.status(405).send("Method not allowed");

  const raw = await readRawBody(req);
  if (!signatureOk(raw, req.headers["x-hub-signature-256"])) {
    console.warn("whatsapp webhook: bad or missing signature");
    return res.status(401).send("bad signature");
  }

  let body: WebhookBody;
  try {
    body = JSON.parse(raw.toString("utf8"));
  } catch {
    return res.status(400).send("bad json");
  }

  const db = supabaseAdmin();
  if (!db) {
    console.error("whatsapp webhook: SUPABASE_SERVICE_ROLE_KEY / SUPABASE_URL missing");
    return res.status(200).send("ok"); // 200 so Meta doesn't disable the webhook; the log tells us
  }

  try {
    for (const entry of body.entry ?? []) {
      for (const change of entry.changes ?? []) {
        const v = change.value ?? {};
        if (change.field === "messages") {
          const names = new Map((v.contacts ?? []).map((c) => [c.wa_id, c.profile?.name]));
          for (const m of v.messages ?? []) await onIncoming(db, m, names.get(m.from));
        } else if (change.field === "smb_message_echoes") {
          for (const m of v.message_echoes ?? []) await onOutgoing(db, m);
        } else if (change.field === "history") {
          await onHistory(db, v.history ?? []);
        } else if (change.field === "smb_app_state_sync") {
          await onContacts(db, v.state_sync ?? []);
        }
      }
    }
  } catch (err) {
    // Still answer 200: Meta retries failed deliveries for days and would flood the CRM with repeats.
    console.error("whatsapp webhook: failed to save", err);
  }
  return res.status(200).send("ok");
}

// ---------------------------------------------------------------------------
// Meta handshake + security
// ---------------------------------------------------------------------------

function verify(req: VercelRequest, res: VercelResponse) {
  const expected = process.env.WHATSAPP_VERIFY_TOKEN;
  const q = req.query;
  if (expected && q["hub.mode"] === "subscribe" && q["hub.verify_token"] === expected) {
    return res.status(200).send(String(q["hub.challenge"] ?? ""));
  }
  return res.status(403).send("forbidden");
}

function signatureOk(raw: Buffer, header: string | string[] | undefined): boolean {
  const secret = process.env.WHATSAPP_APP_SECRET;
  if (!secret || typeof header !== "string" || !header.startsWith("sha256=")) return false;
  const expected = Buffer.from("sha256=" + createHmac("sha256", secret).update(raw).digest("hex"));
  const got = Buffer.from(header);
  return got.length === expected.length && timingSafeEqual(got, expected);
}

async function readRawBody(req: VercelRequest): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
  return Buffer.concat(chunks);
}

function supabaseAdmin(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

// ---------------------------------------------------------------------------
// Events
// ---------------------------------------------------------------------------

async function onIncoming(db: SupabaseClient, m: WaMessage, profileName: string | undefined) {
  const phone = digits(m.from);
  if (!phone) return;
  const text = messageText(m);

  let lead = await findLead(db, phone);
  if (!lead) {
    const partner = await matchPartner(db, text);
    const { data, error } = await db
      .from("leads")
      .insert({
        full_name: profileName?.trim().slice(0, 120) || null,
        phone,
        source: "whatsapp",
        stage: "new",
        partner_id: partner?.id ?? null,
        partner_ref: partner?.code ?? null,
        details: { whatsapp: { first_message: text.slice(0, 1000), wa_name: profileName ?? null } },
      })
      .select("id, partner_id, full_name")
      .single();
    if (error) throw error;
    lead = data;
  } else if (!lead.partner_id) {
    // An existing client who now writes "APU KARIM" gets linked once
    const partner = await matchPartner(db, text);
    if (partner) {
      await db.from("leads").update({ partner_id: partner.id, partner_ref: partner.code }).eq("id", lead.id);
    }
  }

  await logActivity(db, lead!.id, `← ${text}`, m.id);
}

async function onOutgoing(db: SupabaseClient, m: WaMessage) {
  const text = messageText(m);
  if (!isSummary(text)) return; // only the bot's summary matters; normal replies stay in WhatsApp
  const phone = digits(m.to);
  if (!phone) return;

  let lead = await findLead(db, phone);
  if (!lead) {
    const { data, error } = await db
      .from("leads")
      .insert({ phone, source: "whatsapp", stage: "new" })
      .select("id, partner_id, full_name")
      .single();
    if (error) throw error;
    lead = data;
  }

  const parsed = parseLeadSummary(text);
  const { partner_ref, full_name, ...fields } = parsed;
  const update: Record<string, unknown> = { ...fields, bot_summary: text.slice(0, 2000) };
  if (full_name && !lead.full_name) update.full_name = full_name;
  if (partner_ref && !lead.partner_id) {
    const partner = await matchPartner(db, partner_ref);
    update.partner_ref = partner?.code ?? partner_ref;
    if (partner) update.partner_id = partner.id;
  }

  const { error } = await db.from("leads").update(update).eq("id", lead.id);
  if (error) throw error;
  await logActivity(db, lead.id, `ملخص البوت: ${text}`, m.id);
}

/**
 * Old chats (sent once, in chunks, when the Business app number is connected with
 * "share chat history"). Every chat becomes a lead if its number is not in the CRM yet.
 * Done in bulk (one read + one insert per chunk) so big histories fit in the function's time limit.
 * Individual old messages are not copied into the timeline: they stay in WhatsApp.
 */
async function onHistory(db: SupabaseClient, chunks: HistoryChunk[]) {
  const threads = new Map<string, WaMessage[]>();
  for (const chunk of chunks) {
    for (const t of chunk.threads ?? []) {
      const phone = digits(t.id);
      if (phone) threads.set(phone, [...(threads.get(phone) ?? []), ...(t.messages ?? [])]);
    }
  }
  if (!threads.size) return;

  const existing = await existingPhones(db, [...threads.keys()]);
  const partners = await activePartners(db);
  const rows = [...threads]
    .filter(([phone]) => !existing.has(phone))
    .map(([phone, messages]) => {
      const fromClient = messages
        .filter((m) => digits(m.from) === phone)
        .sort((a, b) => Number(a.timestamp ?? 0) - Number(b.timestamp ?? 0));
      const first = fromClient[0] ? messageText(fromClient[0]) : "";
      const summary = messages.map(messageText).reverse().find(isSummary);
      const partner = pickPartner(partners, first) ?? (summary ? pickPartner(partners, parseLeadSummary(summary).partner_ref ?? "") : null);
      const { partner_ref: _ref, ...fields } = summary ? parseLeadSummary(summary) : ({} as Parsed);
      return {
        ...fields,
        phone,
        source: "whatsapp",
        stage: "new",
        partner_id: partner?.id ?? null,
        partner_ref: partner?.code ?? null,
        bot_summary: summary?.slice(0, 2000) ?? null,
        details: {
          whatsapp: {
            imported_from_history: true,
            first_message: first.slice(0, 1000) || null,
            first_contact_at: fromClient[0]?.timestamp
              ? new Date(Number(fromClient[0].timestamp) * 1000).toISOString()
              : null,
          },
        },
      };
    });

  for (let i = 0; i < rows.length; i += 200) {
    const { error } = await db.from("leads").insert(rows.slice(i, i + 200));
    if (error) throw error;
  }
}

/**
 * Contacts saved in the Business app. Not turned into leads (the phone book also has friends,
 * suppliers…); they only give a name to leads that don't have one yet.
 */
async function onContacts(db: SupabaseClient, items: StateSyncItem[]) {
  for (const item of items) {
    if (item.type !== "contact" || item.action === "remove") continue;
    const phone = digits(item.contact?.phone_number);
    const name = (item.contact?.full_name || item.contact?.first_name || "").trim().slice(0, 120);
    if (!phone || !name) continue;
    const { error } = await db.from("leads").update({ full_name: name }).eq("phone", phone).is("full_name", null);
    if (error) throw error;
  }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

async function existingPhones(db: SupabaseClient, phones: string[]): Promise<Set<string>> {
  const found = new Set<string>();
  for (let i = 0; i < phones.length; i += 200) {
    const { data, error } = await db.from("leads").select("phone").in("phone", phones.slice(i, i + 200));
    if (error) throw error;
    for (const r of data ?? []) if (r.phone) found.add(r.phone);
  }
  return found;
}

type PartnerRow = { id: string; code: string; name: string };

async function activePartners(db: SupabaseClient): Promise<PartnerRow[]> {
  const { data, error } = await db.from("partners").select("id, code, name").eq("active", true);
  return error || !data ? [] : data;
}

type LeadRow = { id: string; partner_id: string | null; full_name: string | null };

async function findLead(db: SupabaseClient, phone: string): Promise<LeadRow | null> {
  const { data, error } = await db
    .from("leads")
    .select("id, partner_id, full_name")
    .eq("phone", phone)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data;
}

/** Meta may deliver the same event twice; the message id in the body keeps the timeline clean. */
async function logActivity(db: SupabaseClient, leadId: string, body: string, messageId: string | undefined) {
  const tag = messageId ? ` ⟨${messageId}⟩` : "";
  if (messageId) {
    const { data } = await db
      .from("lead_activities")
      .select("id")
      .eq("lead_id", leadId)
      .like("body", `%⟨${messageId}⟩`)
      .limit(1);
    if (data && data.length) return;
  }
  const { error } = await db
    .from("lead_activities")
    .insert({ lead_id: leadId, kind: "whatsapp", body: body.slice(0, 3000) + tag, author: "whatsapp" });
  if (error) throw error;
}

const NOT_CODES = new Set(["APU", "AI", "CYBER", "FINTECH", "LEAD", "A", "B", "C"]);

/** Same rule as the CRM: a partner code anywhere in the text ("APU KARIM"), or the partner's exact name. */
async function matchPartner(db: SupabaseClient, text: string): Promise<PartnerRow | null> {
  if (!text.trim()) return null;
  return pickPartner(await activePartners(db), text);
}

function pickPartner(partners: PartnerRow[], text: string): PartnerRow | null {
  if (!text.trim()) return null;
  const tokens = text.toUpperCase().split(/[^A-Z0-9_-]+/).filter((t) => t.length >= 2 && !NOT_CODES.has(t));
  const byCode = partners.find((p) => tokens.includes(p.code));
  if (byCode) return byCode;
  const t = text.trim().toLowerCase();
  return partners.find((p) => String(p.name).trim().toLowerCase() === t) ?? null;
}

function digits(v: string | undefined): string {
  return (v ?? "").replace(/\D/g, "").slice(0, 20);
}

function messageText(m: WaMessage): string {
  return (
    m.text?.body ??
    m.button?.text ??
    m.interactive?.button_reply?.title ??
    m.interactive?.list_reply?.title ??
    m.image?.caption ??
    m.video?.caption ??
    m.document?.caption ??
    `[${m.type ?? "message"}]`
  ).trim();
}

// ---------------------------------------------------------------------------
// "[LEAD: A | من: ولي | تخصص: Cyber | … | مرجع: KARIM]" — mirror of src/crm/lib/parseLeadSummary.ts
// ---------------------------------------------------------------------------

type Parsed = {
  grade?: "A" | "B" | "C";
  who?: "student" | "parent";
  program?: string;
  ad_video?: "cyber" | "ai" | "fintech";
  level?: "bac" | "bac_2027" | "university" | "other";
  budget?: "ok" | "thinking" | "over";
  passport?: "yes" | "no";
  wilaya?: string;
  best_call_time?: string;
  full_name?: string;
  partner_ref?: string;
};

/** The bot's summary: old "[LEAD: …]" line or the customer-facing "📋 ملخص طلبك: …" recap */
function isSummary(text: string): boolean {
  return /LEAD\s*:/i.test(text) || /ملخص\s+طلب/.test(text);
}

function parseLeadSummary(text: string): Parsed {
  const out: Parsed = {};
  const m = text.match(/LEAD\s*:?\s*([^\]]*)/i) ?? text.match(/ملخص\s+طلب\S*\s*:?\s*([^\n]*)/);
  if (!m) return out;
  const parts = m[1].split("|").map((p) => p.trim()).filter(Boolean);
  for (const part of parts) {
    const idx = part.indexOf(":");
    if (idx === -1) {
      const g = gradeOf(part);
      if (g) out.grade = g;
      continue;
    }
    const key = part.slice(0, idx).trim();
    const value = part.slice(idx + 1).trim();
    if (!value || value === "-" || value === "—") continue;

    if (key.includes("مرجع") || key.includes("شريك") || key.includes("سمعت") || /^ref/i.test(key)) {
      if (!/^(إعلان|اعلان|الإعلان|الاعلان|ad|ads|لا|لا يوجد|—)$/i.test(value)) out.partner_ref = value;
    } else if (/^(LEAD|التصنيف|صنف)/i.test(key)) {
      const g = gradeOf(value);
      if (g) out.grade = g;
    } else if (key.includes("من") || key.includes("الطالب") || key.includes("الدراسة")) {
      if (/ولي|ولد|بنت|ابن|إبن|(^|\s)(الأب|الاب|الأم|الام|أب|أم)(\s|$)|parent|père|mère|fils|fille/i.test(value)) out.who = "parent";
      else if (/طالب|هو|أنا|انا|أنت|انت|نفس|student|étudiant|moi|vous/i.test(value)) out.who = "student";
    } else if (key.includes("تخصص")) {
      const v = videoOf(value);
      out.program = v === "cyber" ? "Cybersecurity" : v === "ai" ? "Artificial Intelligence" : v === "fintech" ? "FinTech" : value;
      if (v) out.ad_video = v;
    } else if (key.includes("مستوى")) {
      out.level = /2027|يحضر|يحضّر/.test(value) ? "bac_2027"
        : /جامع|ليسانس|licence|university|master/i.test(value) ? "university"
        : /باك|bac/i.test(value) ? "bac" : "other";
    } else if (key.includes("ميزانية")) {
      if (/فوق|غالي|(^|\s)لا(\s|$)|over/i.test(value)) out.budget = "over";
      else if (/نفكر|يفكر|متردد|ربما|thinking/i.test(value)) out.budget = "thinking";
      else if (/نعم|مناسب|ok|oui|yes/i.test(value)) out.budget = "ok";
    } else if (key.includes("جواز")) {
      if (/^(نعم|ايه|إيه|yes|oui)/i.test(value)) out.passport = "yes";
      else if (/^(لا|no|non)/i.test(value)) out.passport = "no";
    } else if (key.includes("ولاية")) {
      out.wilaya = value;
    } else if (key.includes("وقت")) {
      out.best_call_time = value;
    } else if (key.includes("اسم")) {
      out.full_name = value;
    }
  }
  if (!out.grade) {
    const g = gradeOf(parts[0] ?? "");
    if (g) out.grade = g;
  }
  // Customer-facing recap: the grade is hidden in the closing sentence
  if (!out.grade) {
    if (/مستشار\S*\s+(\S+\s+)?يتواصل/.test(text)) out.grade = "A";
    else if (/تذكير\s+قبل/.test(text)) out.grade = "B";
    else if (/بالتوفيق\s+في\s+مشوار/.test(text)) out.grade = "C";
  }
  return out;
}

function gradeOf(v: string): "A" | "B" | "C" | undefined {
  const m = v.trim().match(/^(?:LEAD\s*:?\s*)?([ABC])\b/i);
  return m ? (m[1].toUpperCase() as "A" | "B" | "C") : undefined;
}

function videoOf(v: string): "cyber" | "ai" | "fintech" | undefined {
  if (/cyber|سايبر|أمن/i.test(v)) return "cyber";
  if (/fin\s*tech|فينتك/i.test(v)) return "fintech";
  if (/\bAI\b|artificial|ذكاء/i.test(v)) return "ai";
  return undefined;
}

// ---------------------------------------------------------------------------
// Webhook payload (only the parts we read)
// ---------------------------------------------------------------------------

type WaMessage = {
  id?: string;
  timestamp?: string;
  from?: string;
  to?: string;
  type?: string;
  text?: { body?: string };
  button?: { text?: string };
  interactive?: { button_reply?: { title?: string }; list_reply?: { title?: string } };
  image?: { caption?: string };
  video?: { caption?: string };
  document?: { caption?: string };
};

type HistoryChunk = { threads?: { id?: string; messages?: WaMessage[] }[] };

type StateSyncItem = {
  type?: string;
  action?: string;
  contact?: { full_name?: string; first_name?: string; phone_number?: string };
};

type WebhookBody = {
  entry?: {
    changes?: {
      field?: string;
      value?: {
        contacts?: { wa_id?: string; profile?: { name?: string } }[];
        messages?: WaMessage[];
        message_echoes?: WaMessage[];
        history?: HistoryChunk[];
        state_sync?: StateSyncItem[];
      };
    }[];
  }[];
};
