/**
 * One customer = one phone number.
 *
 * Shared by:
 *   - the CRM "drop the WhatsApp file here" import (src/crm/components/ImportLeadsCard.tsx)
 *   - the student form on the site (/form → api/student-form.ts)
 *
 * Both sources speak the same language (the columns of the CSV that the WhatsApp AI agent
 * exports: التخصص، المستوى، المدة، تاريخ البدء، الهدف، الميزانية، الجواز، الوثائق، IELTS).
 * The merge rule is the same everywhere:
 *   - new phone       → new lead
 *   - known phone     → only EMPTY fields are filled, nothing the team typed is overwritten
 *   - grade           → only goes up (C → B → A), never down
 *   - everything raw  → kept in lead.details[source] so nothing is lost
 *
 * Pure TypeScript, no imports: Vercel compiles api/ on its own and the CRM imports it too.
 * Files in api/ that start with "_" are not deployed as endpoints.
 */

export type Grade = "A" | "B" | "C";
export type Level = "bac" | "bac_2027" | "university" | "other";
export type SourceKey = "whatsapp_ai" | "student_form";

/** What we know about a customer, in the words of the WhatsApp export / the form. */
export interface Intake {
  phone: string;
  full_name?: string;
  email?: string;
  wilaya?: string;
  program?: string;
  level?: string;
  duration?: string;
  start?: string;
  goal?: string;
  budget?: string;
  passport?: string;
  photo?: string;
  certificates?: string;
  transcripts?: string;
  ielts?: string;
  notes?: string;
  /** Where they found us: "Instagram", "TikTok"… (see channelOf) */
  channel?: string;
  extra?: Record<string, string>;
}

export const INTAKE_LABEL: Record<Exclude<keyof Intake, "extra">, string> = {
  phone: "الهاتف",
  full_name: "الاسم",
  email: "الإيميل",
  wilaya: "الولاية",
  program: "التخصص",
  level: "المستوى",
  duration: "المدة",
  start: "تاريخ البدء",
  goal: "الهدف",
  budget: "الميزانية",
  passport: "جواز السفر",
  photo: "صورة بخلفية بيضاء",
  certificates: "الشهادات",
  transcripts: "كشف النقاط",
  ielts: "IELTS",
  notes: "ملاحظات",
  channel: "جا من",
};

/** The lead columns this module may fill. */
export interface LeadRow {
  id: string;
  phone: string | null;
  full_name: string | null;
  email: string | null;
  wilaya: string | null;
  program: string | null;
  level: Level | null;
  passport: "yes" | "no" | null;
  intake: string | null;
  grade: Grade | null;
  bot_summary: string | null;
  program_type: "university" | "institute";
  duration_months: number | null;
  university: string | null;
  details: Record<string, unknown> | null;
}

type Fillable = "full_name" | "email" | "wilaya" | "program" | "level" | "passport" | "intake" | "bot_summary" | "duration_months" | "university";

export const LEAD_FIELD_LABEL: Record<Fillable | "grade" | "program_type", string> = {
  full_name: "الاسم",
  email: "الإيميل",
  wilaya: "الولاية",
  program: "التخصص",
  level: "المستوى",
  passport: "جواز السفر",
  intake: "تاريخ البدء",
  bot_summary: "الملخص",
  duration_months: "المدة",
  university: "الجامعة",
  grade: "الدرجة",
  program_type: "النوع",
};

/* ── Social channel ────────────────────────────────────────── */

/**
 * Links algeria2malaysia.com/wa/instagram (facebook, tiktok…) open WhatsApp with
 * "جيت من Instagram…": the same words are recognised here, in the WhatsApp file and in the form.
 */
const CHANNELS: [string, RegExp][] = [
  ["Instagram", /instagram|\binsta\b|\big\b|انستغرام|إنستغرام|انستقرام|إنستقرام|انستا|إنستا/i],
  ["TikTok", /tik\s?tok|تيك\s?توك/i],
  ["Facebook", /facebook|\bfb\b|فيسبوك|فايسبوك|فيس\s?بوك/i],
  ["Snapchat", /snap\s?chat|سناب/i],
  ["YouTube", /you\s?tube|يوتيوب|يوتوب/i],
];

export function channelOf(text: unknown): string | null {
  const s = typeof text === "string" ? text : "";
  return CHANNELS.find(([, re]) => re.test(s))?.[0] ?? null;
}

/** The channel of a saved lead: first WhatsApp message, then the WhatsApp file, then the form. */
export function leadChannel(details: Record<string, unknown> | null | undefined): string | null {
  const at = (k: string) => (details?.[k] ?? {}) as Record<string, unknown>;
  return channelOf(at("whatsapp").first_message) ?? channelOf(at("whatsapp_ai").channel) ?? channelOf(at("student_form").channel);
}

/* ── Normalising ─────────────────────────────────────────────── */

/** International digits, no "+". Algerian 0XXXXXXXXX → 213XXXXXXXXX. */
export function normalizePhone(raw: string | null | undefined): string {
  let d = (raw ?? "").replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  else if (/^0[5-7]\d{8}$/.test(d)) d = "213" + d.slice(1);
  return d.slice(0, 20);
}

const EMPTY = new Set([
  "", '""', "-", "—", "–", "/", ".", "n/a", "na", "none yet", "not provided", "not provided yet",
  "detailed in chat", "غير محدد", "لا شيء بعد", "null", "undefined",
]);

export function clean(v: unknown, max = 400): string {
  if (v === null || v === undefined) return "";
  const s = String(v).replace(/\s+/g, " ").trim();
  if (EMPTY.has(s.toLowerCase())) return "";
  return s.slice(0, max);
}

type Status = "yes" | "pending" | "no" | null;

/** "جاهز" / "تم الإرسال" / "valide jusqu'à 2033" → yes · "في الانتظار" → pending · "لا" → no */
export function statusOf(v: string | undefined): Status {
  const s = clean(v).toLowerCase();
  if (!s) return null;
  if (/انتظار|سيرسل|سأرسل|قيد|لاحقا|لاحقاً|à envoyer|en cours|pending|later|soon|مطلوب|غير مترجم/.test(s)) return "pending";
  if (/^(لا|لم|ما |ماعند|مكاش|ليس|no\b|non\b|not\b|pas\b|none|aucun)/.test(s)) return "no";
  return "yes";
}

/** Free-text level → CRM level. */
export function levelOf(v: string | undefined): Level | null {
  const s = clean(v).toLowerCase();
  if (!s) return null;
  if (/2027/.test(s) && /(باك|بكالوريا|bac)/.test(s) && !/بكالوريوس|bachelor/.test(s)) return "bac_2027";
  if (/بكالوريوس|ليسانس|ماستر|ماجستير|دكتوراه|جامعي|جامعة|licence|master|phd|doctorat|doctor|bachelor|dipl|دبلوم|l[1-3]\b|m[12]\b|university|étudiant|student/.test(s)) return "university";
  if (/بكالوريا|باك|bac|baccalaur/.test(s)) return "bac";
  return "other";
}

/** "6 أشهر" → 6 · "شهر واحد" → 1 · "سنة" → 12 · "3-4 years" → 36 · "12 mois" → 12 */
export function monthsOf(v: string | undefined): number | null {
  const s = clean(v).toLowerCase();
  if (!s) return null;
  const num = s.match(/(\d+(?:[.,]\d+)?)/);
  const n = num ? Number(num[1].replace(",", ".")) : null;
  const years = /(سنة|سنوات|سنين|عام|year|ans?\b|année)/.test(s);
  const months = /(شهر|أشهر|اشهر|شهور|month|mois)/.test(s);
  let out: number | null = null;
  if (years && (!months || s.search(/(سنة|سنوات|عام|year|an)/) < s.search(/(شهر|أشهر|اشهر|month|mois)/))) {
    out = Math.round((n ?? 1) * 12);
  } else if (months) {
    out = n !== null ? Math.round(n) : /شهرين/.test(s) ? 2 : 1;
  } else if (/شهرين/.test(s)) {
    out = 2;
  }
  if (out === null || out < 1) return null;
  return Math.min(out, 96);
}

const LANGUAGE = /انجليز|إنجليز|الانكليز|english|anglais|ielts|آيلتس|ايلتس|toefl|توفل|لغة|langue|language/i;

export function programTypeOf(i: Intake): "university" | "institute" {
  const program = clean(i.program);
  if (program) return LANGUAGE.test(program) && !/master|ماستر|bachelor|بكالوريوس|ليسانس|licence/i.test(program) ? "institute" : "university";
  return LANGUAGE.test(clean(i.goal)) ? "institute" : "university";
}

/**
 * A — ready to move: documents in hand (2+), or a passport plus a date/budget.
 * B — knows what they want: speciality + level + (duration | start | budget | goal).
 * C — the rest.
 */
export function gradeOf(i: Intake): Grade {
  const docs = [i.passport, i.photo, i.certificates, i.transcripts].map(statusOf);
  const ready = docs.filter((d) => d === "yes").length;
  const passport = docs[0] === "yes";
  if (ready >= 2 || (passport && (clean(i.start) || clean(i.budget)))) return "A";
  const knows = clean(i.program) && (clean(i.level) || clean(i.duration));
  const plan = clean(i.duration) || clean(i.start) || clean(i.budget) || clean(i.goal);
  if (knows && plan) return "B";
  return "C";
}

const GRADE_RANK: Record<Grade, number> = { C: 1, B: 2, A: 3 };

/** One line for the lead card, in the same style as the bot's "ملخص طلبك". */
export function summaryOf(i: Intake): string {
  const parts: string[] = [];
  const push = (label: string, v?: string) => { const c = clean(v, 120); if (c) parts.push(`${label}: ${c}`); };
  push("التخصص", i.program);
  push("المستوى", i.level);
  push("المدة", i.duration);
  push("البدء", i.start);
  push("الهدف", i.goal);
  push("الميزانية", i.budget);
  push("IELTS", i.ielts);
  return parts.join(" | ").slice(0, 900);
}

/** The intake as stored in lead.details[source] (only filled answers). */
export function rawOf(i: Intake): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(i)) {
    if (k === "extra" || k === "phone") continue;
    const c = clean(v);
    if (c) out[k] = k === "channel" ? channelOf(c) ?? c : c;
  }
  for (const [k, v] of Object.entries(i.extra ?? {})) {
    const c = clean(v);
    if (c) out[k.slice(0, 60)] = c;
  }
  return out;
}

/* ── The merge ───────────────────────────────────────────────── */

export interface InsertPlan {
  kind: "insert";
  phone: string;
  grade: Grade;
  row: Record<string, unknown>;
  activity: string;
}

export interface UpdatePlan {
  kind: "update";
  id: string;
  phone: string;
  grade: Grade | null;
  patch: Record<string, unknown>;
  /** Labels of the fields that got a value (for the timeline / the preview). */
  filled: string[];
  activity: string;
}

export interface SamePlan {
  kind: "same";
  id: string;
  phone: string;
  grade: Grade | null;
}

export type MergePlan = InsertPlan | UpdatePlan | SamePlan;

const SOURCE_NAME: Record<SourceKey, string> = {
  whatsapp_ai: "ملف واتساب (AI)",
  student_form: "استمارة الموقع",
};

export function planMerge(existing: LeadRow | null, intake: Intake, source: SourceKey, now = new Date().toISOString()): MergePlan {
  const phone = normalizePhone(intake.phone);
  const grade = gradeOf(intake);
  const raw = rawOf(intake);
  const months = monthsOf(intake.duration);
  const passport = statusOf(intake.passport);
  const apu = /\bapu\b/i.test(`${intake.program ?? ""} ${intake.goal ?? ""}`);

  const values: Partial<Record<Fillable, unknown>> = {
    full_name: clean(intake.full_name, 120) || null,
    email: clean(intake.email, 160) || null,
    wilaya: clean(intake.wilaya, 60) || null,
    program: clean(intake.program, 160) || null,
    level: levelOf(intake.level),
    passport: passport === "yes" ? "yes" : passport === "no" ? "no" : null,
    intake: clean(intake.start, 80) || null,
    bot_summary: summaryOf(intake) || null,
    duration_months: months,
    university: apu ? "APU" : null,
  };

  if (!existing) {
    const row: Record<string, unknown> = {
      phone,
      source: "whatsapp",
      stage: "new",
      grade,
      program_type: programTypeOf(intake),
      details: { [source]: { ...raw, updated_at: now } },
    };
    for (const [k, v] of Object.entries(values)) row[k] = v ?? null;
    return {
      kind: "insert",
      phone,
      grade,
      row,
      activity: `أضيف من ${SOURCE_NAME[source]} — درجة ${grade}`,
    };
  }

  const patch: Record<string, unknown> = {};
  const filled: string[] = [];
  for (const [k, v] of Object.entries(values) as [Fillable, unknown][]) {
    if (v === null || v === undefined || v === "") continue;
    const cur = existing[k];
    if (cur === null || cur === undefined || cur === "") {
      patch[k] = v;
      filled.push(LEAD_FIELD_LABEL[k]);
    }
  }
  // Language-school answers on a lead still marked "university" by default → fix the type once
  if (programTypeOf(intake) === "institute" && existing.program_type === "university" && !existing.program && patch.program) {
    patch.program_type = "institute";
  }

  let newGrade: Grade | null = existing.grade;
  if (!existing.grade || GRADE_RANK[grade] > GRADE_RANK[existing.grade]) {
    patch.grade = grade;
    newGrade = grade;
    filled.push(existing.grade ? `الدرجة ${existing.grade} ← ${grade}` : `الدرجة ${grade}`);
  }

  // Raw answers: new keys always kept; a key that changed is kept too (latest wins inside the source)
  const details = (existing.details ?? {}) as Record<string, unknown>;
  const before = (details[source] ?? {}) as Record<string, string>;
  const changedRaw = Object.entries(raw).filter(([k, v]) => before[k] !== v);
  if (changedRaw.length) {
    patch.details = { ...details, [source]: { ...before, ...raw, updated_at: now } };
    if (!filled.length) filled.push(...changedRaw.map(([k]) => INTAKE_LABEL[k as keyof typeof INTAKE_LABEL] ?? k));
  }

  if (!Object.keys(patch).length) return { kind: "same", id: existing.id, phone, grade: existing.grade };

  return {
    kind: "update",
    id: existing.id,
    phone,
    grade: newGrade,
    patch,
    filled,
    activity: `تحدّث من ${SOURCE_NAME[source]}: ${filled.join("، ")}`,
  };
}

/* ── The WhatsApp CSV ───────────────────────────────────────── */

/** RFC-4180 CSV → rows of strings (handles quotes, "" escapes, CRLF, BOM). */
export function parseCsv(text: string): string[][] {
  const src = text.replace(/^﻿/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"') {
        if (src[i + 1] === '"') { cell += '"'; i++; } else quoted = false;
      } else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      if (row.some((x) => x.trim() !== "")) rows.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell);
  if (row.some((x) => x.trim() !== "")) rows.push(row);
  return rows;
}

/** Which Intake field a column header is (the export's headers are Arabic; matched loosely). */
export function fieldOfHeader(h: string): Exclude<keyof Intake, "extra"> | null {
  const s = h.trim().toLowerCase();
  if (/whatsapp|wa id|phone|هاتف|رقم/.test(s)) return "phone";
  if (/المصدر|سمعت|منصة|source|platform/.test(s)) return "channel";
  if (/الاسم|name|nom/.test(s)) return "full_name";
  if (/email|ايميل|إيميل|البريد/.test(s)) return "email";
  if (/ولاية|wilaya|city|المدينة/.test(s)) return "wilaya";
  if (/التخصص|specialit|major|program|filière/.test(s)) return "program";
  if (/المستوى|level|niveau/.test(s)) return "level";
  if (/مدة|duration|durée/.test(s)) return "duration";
  if (/تاريخ|start|début|intake/.test(s)) return "start";
  if (/الهدف|goal|objectif/.test(s)) return "goal";
  if (/الميزانية|budget/.test(s)) return "budget";
  if (/جواز|passport|passeport/.test(s)) return "passport";
  if (/صورة|photo/.test(s)) return "photo";
  if (/كشف|transcript|relev/.test(s)) return "transcripts";
  if (/الشهادات|certificat|diplom/.test(s)) return "certificates";
  if (/ielts|آيلتس|ايلتس/.test(s)) return "ielts";
  if (/ملاحظ|note/.test(s)) return "notes";
  return null;
}

/** CSV text → one Intake per phone (a later row for the same phone completes the earlier one). */
export function intakesFromCsv(text: string): { intakes: Intake[]; skipped: number; headers: string[] } {
  const rows = parseCsv(text);
  if (rows.length < 2) return { intakes: [], skipped: 0, headers: rows[0] ?? [] };
  const headers = rows[0];
  const fields = headers.map(fieldOfHeader);
  if (!fields.includes("phone")) throw new Error("ما لقيتش عمود رقم الواتساب في الملف (WhatsApp ID).");

  const byPhone = new Map<string, Intake>();
  let skipped = 0;
  for (const r of rows.slice(1)) {
    const intake: Intake = { phone: "", extra: {} };
    headers.forEach((h, idx) => {
      const f = fields[idx];
      const v = clean(r[idx]);
      if (!v) return;
      if (f === "phone") intake.phone = normalizePhone(v);
      else if (f) intake[f] = intake[f] ? `${intake[f]} — ${v}` : v;
      else intake.extra![h.trim()] = v;
    });
    const hasInfo = Object.entries(intake).some(([k, v]) => k !== "phone" && k !== "extra" && !!v) || Object.keys(intake.extra!).length > 0;
    if (intake.phone.length < 8 || !hasInfo) { skipped++; continue; }
    const prev = byPhone.get(intake.phone);
    if (!prev) byPhone.set(intake.phone, intake);
    else {
      for (const [k, v] of Object.entries(intake)) {
        if (k === "extra" || k === "phone" || !v) continue;
        const key = k as Exclude<keyof Intake, "extra">;
        if (!prev[key]) prev[key] = v as string;
      }
      prev.extra = { ...intake.extra, ...prev.extra };
    }
  }
  return { intakes: [...byPhone.values()], skipped, headers };
}
