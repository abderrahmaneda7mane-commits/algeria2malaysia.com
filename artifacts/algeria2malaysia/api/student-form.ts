import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { clean, normalizePhone, planMerge, type Intake, type LeadRow } from "./_lib/leadMerge.js"; // ".js": the package is ESM, Vercel resolves it to the .ts file
import { DOC_LABEL, MAX_DOCS_PER_FORM, isDocKind, type DocKind } from "./_lib/docs.js";

/**
 * POST /api/student-form — the /form page the WhatsApp bot sends to serious customers.
 *
 * Same rule as the CRM file import (api/_lib/leadMerge.ts):
 *   phone already in the CRM → only empty fields are filled, grade only goes up, raw answers kept
 *   in lead.details.student_form, one line in the timeline; new phone → new lead (source whatsapp,
 *   since the link only reaches people through WhatsApp).
 *
 * Visitors never read anything back: the answer is always {"ok":true}.
 * Env: SUPABASE_SERVICE_ROLE_KEY (+ SUPABASE_URL or VITE_SUPABASE_URL), already set for the webhook.
 */

const FIELDS = [
  "full_name", "wilaya", "program", "level", "duration", "start", "goal", "budget",
  "passport", "photo", "certificates", "transcripts", "ielts", "notes", "channel",
] as const;

const LEAD_COLS =
  "id, phone, full_name, email, wilaya, program, level, passport, budget, intake, grade, bot_summary, program_type, duration_months, university, details, stage";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return res.status(405).json({ ok: false });

  const body = (typeof req.body === "string" ? safeJson(req.body) : req.body) as Record<string, unknown> | null;
  if (!body || typeof body !== "object") return res.status(400).json({ ok: false });

  // Bots fill the hidden "website" field: pretend it worked, save nothing.
  if (clean(body.website)) return res.status(200).json({ ok: true });

  const phone = normalizePhone(String(body.phone ?? ""));
  if (phone.length < 9 || phone.length > 15) return res.status(400).json({ ok: false, error: "phone" });

  const intake: Intake = { phone };
  for (const k of FIELDS) {
    const v = clean(body[k], k === "notes" ? 600 : 200);
    if (v) intake[k] = v;
  }
  if (!intake.program) return res.status(400).json({ ok: false, error: "program" });

  // Files already sent to storage by /api/student-upload: only paths inside this phone's folder count.
  const uploaded = new Set<DocKind>();
  if (Array.isArray(body.documents)) {
    for (const d of body.documents.slice(0, MAX_DOCS_PER_FORM) as { kind?: unknown; path?: unknown }[]) {
      if (isDocKind(d?.kind) && typeof d.path === "string" && d.path.startsWith(`${phone}/`)) uploaded.add(d.kind);
    }
  }
  for (const k of uploaded) {
    if (k === "passport" || k === "photo" || k === "certificates" || k === "transcripts") intake[k] = "مرفوع";
    if (k === "ielts") intake.ielts = [intake.ielts, "الشهادة مرفوعة"].filter(Boolean).join(" — ");
  }
  if (uploaded.size) {
    intake.extra = { "الوثائق المرفوعة": [...uploaded].map((k) => DOC_LABEL[k]).join("، ") };
  }
  const docsNote = uploaded.size ? ` — رفع ${uploaded.size} وثيقة: ${[...uploaded].map((k) => DOC_LABEL[k]).join("، ")}` : "";

  const db = admin();
  if (!db) {
    console.error("student-form: SUPABASE_SERVICE_ROLE_KEY / SUPABASE_URL missing");
    return res.status(500).json({ ok: false });
  }

  try {
    const { data: found, error: findErr } = await db
      .from("leads")
      .select(LEAD_COLS)
      .eq("phone", phone)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (findErr) throw findErr;

    const plan = planMerge((found as LeadRow | null) ?? null, intake, "student_form");

    if (plan.kind === "insert") {
      const { data, error } = await db.from("leads").insert(plan.row).select("id").single();
      if (error) throw error;
      await db.from("lead_activities").insert({ lead_id: data.id, kind: "system", body: plan.activity + docsNote, author: "website" });
    } else if (plan.kind === "update") {
      const { error } = await db.from("leads").update(plan.patch).eq("id", plan.id);
      if (error) throw error;
      await db.from("lead_activities").insert({ lead_id: plan.id, kind: "system", body: plan.activity + docsNote, author: "website" });
    } else {
      await db.from("lead_activities").insert({
        lead_id: plan.id, kind: "system", body: "عاود بعث استمارة الموقع (بلا معلومات جديدة)" + docsNote, author: "website",
      });
    }
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error("student-form: failed to save", err);
    return res.status(500).json({ ok: false });
  }
}

function admin(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

function safeJson(s: string): unknown {
  try { return JSON.parse(s); } catch { return null; }
}
