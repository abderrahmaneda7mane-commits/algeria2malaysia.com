import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { clean, normalizePhone, planMerge, type Intake, type LeadRow, type MergePlan } from "./_lib/leadMerge.js"; // ".js": the package is ESM, Vercel resolves it to the .ts file
import { DOC_LABEL, MAX_DOCS_PER_FORM, isDocKind, type DocKind } from "./_lib/docs.js";

/**
 * POST /api/student-form — both forms of the site:
 *   - /form: the page the WhatsApp bot sends to serious customers (lead.details.student_form)
 *   - /apply: the public registration form, body.form = "apply" (lead.details.website_apply)
 *
 * Same rule as the CRM file import (api/_lib/leadMerge.ts):
 *   phone already in the CRM → only empty fields are filled, grade only goes up, raw answers kept
 *   in lead.details.student_form, one line in the timeline; new phone → new lead (source whatsapp
 *   for /form, since that link only reaches people through WhatsApp; website_apply for /apply).
 *
 * Visitors never read anything back: the answer is always {"ok":true}.
 * Env: SUPABASE_SERVICE_ROLE_KEY (+ SUPABASE_URL or VITE_SUPABASE_URL), already set for the webhook.
 */

const FIELDS = [
  "full_name", "wilaya", "program", "level", "duration", "start", "goal", "budget",
  "passport", "photo", "certificates", "transcripts", "ielts", "notes", "channel",
] as const;

/** Answers only /apply asks for → the label the team sees in the CRM. */
const APPLY_EXTRA: Record<string, string> = {
  study_level: "مستوى الدراسة المطلوب",
  price: "السعر المعروض في الموقع",
  filled_by: "عبّأ النموذج",
  parent_name: "اسم ولي الأمر",
  parent_phone: "هاتف ولي الأمر",
};

const LEAD_COLS =
  "id, phone, full_name, email, wilaya, program, level, passport, budget, intake, grade, bot_summary, program_type, duration_months, university, details, stage, who, partner_id, partner_ref";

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

  const apply = body.form === "apply";
  if (apply) {
    intake.email = clean(body.email, 160);
    intake.university = clean(body.university, 120);
    intake.program_type = body.track === "institute" ? "institute" : "university";
    intake.extra = {};
    for (const [k, label] of Object.entries(APPLY_EXTRA)) {
      const v = clean(body[k], 160);
      if (v) intake.extra[label] = v;
    }
  }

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
    intake.extra = { ...intake.extra, "الوثائق المرفوعة": [...uploaded].map((k) => DOC_LABEL[k]).join("، ") };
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

    const existing = found as SiteLead | null;
    const plan = planMerge(existing, intake, apply ? "website_apply" : "student_form");
    if (apply) await addApplyColumns(db, plan, existing, body);
    const request = apply ? `طلب تسجيل من الموقع: ${[intake.university, intake.program].filter(Boolean).join(" — ")}. ` : "";

    if (plan.kind === "insert") {
      const { data, error } = await db.from("leads").insert(plan.row).select("id").single();
      if (error) throw error;
      await db.from("lead_activities").insert({ lead_id: data.id, kind: "system", body: request + plan.activity + docsNote, author: "website" });
    } else if (plan.kind === "update") {
      const { error } = await db.from("leads").update(plan.patch).eq("id", plan.id);
      if (error) throw error;
      await db.from("lead_activities").insert({ lead_id: plan.id, kind: "system", body: request + plan.activity + docsNote, author: "website" });
    } else {
      await db.from("lead_activities").insert({
        lead_id: plan.id, kind: "system", body: request + "عاود بعث استمارة الموقع (بلا معلومات جديدة)" + docsNote, author: "website",
      });
    }
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error("student-form: failed to save", err);
    return res.status(500).json({ ok: false });
  }
}

type SiteLead = LeadRow & { who: string | null; partner_id: string | null; partner_ref: string | null };

/** Who filled it, and the partner whose link brought them (first partner wins). Same "only empty" rule. */
async function addApplyColumns(db: SupabaseClient, plan: MergePlan, existing: SiteLead | null, body: Record<string, unknown>) {
  if (plan.kind === "same") return;
  const cols = plan.kind === "insert" ? plan.row : plan.patch;
  if (!existing?.who && (body.who === "student" || body.who === "parent")) cols.who = body.who;

  const ref = clean(body.ref, 24).toUpperCase().replace(/[^A-Z0-9_-]/g, "");
  if (!ref || existing?.partner_id || existing?.partner_ref) return;
  const { data } = await db.from("partners").select("id").eq("code", ref).eq("active", true).maybeSingle();
  cols.partner_ref = ref;
  if (data) cols.partner_id = data.id;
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
