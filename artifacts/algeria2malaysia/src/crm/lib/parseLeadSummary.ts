import type { AdVideo, Budget, Grade, LeadInput, Level, Who, YesNo } from "./types";

/**
 * Parses the bot's internal summary line, e.g.
 * [LEAD: A | من: ولي | تخصص: Cyber | مستوى: باك | ميزانية: نعم | جواز: نعم | ولاية: الجزائر | وقت الاتصال: مساء]
 * Unknown or empty values are left out so they never overwrite what the user typed.
 */
export function parseLeadSummary(text: string): LeadInput {
  const out: LeadInput = {};
  // Old internal line "[LEAD: …]", or the customer-facing recap "📋 ملخص طلبك: … | …"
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
      const w = whoOf(value);
      if (w) out.who = w;
    } else if (key.includes("تخصص")) {
      out.program = programOf(value);
      const v = videoOf(value);
      if (v) out.ad_video = v;
    } else if (key.includes("مستوى")) {
      out.level = levelOf(value);
    } else if (key.includes("ميزانية")) {
      const b = budgetOf(value);
      if (b) out.budget = b;
    } else if (key.includes("جواز")) {
      const p = yesNoOf(value);
      if (p) out.passport = p;
    } else if (key.includes("ولاية")) {
      out.wilaya = value;
    } else if (key.includes("وقت")) {
      out.best_call_time = value;
    } else if (key.includes("اسم")) {
      out.full_name = value;
    }
  }

  // A line that starts with "[LEAD: A | ..." has the grade before the first "|"
  if (!out.grade) {
    const g = gradeOf(parts[0] ?? "");
    if (g) out.grade = g;
  }
  // Customer-facing recap: the grade is hidden in the closing sentence
  if (!out.grade) {
    const g = gradeFromClosing(text);
    if (g) out.grade = g;
  }
  return out;
}

/**
 * The bot ends the customer recap with a fixed sentence per grade, so the customer sees a polite
 * message and the CRM still knows the grade:
 *   A: "مستشارنا يتواصل معك في أقرب وقت"   B: "نبعثلك تذكير قبل آجال التسجيل"   C: "بالتوفيق في مشوارك"
 */
export function gradeFromClosing(text: string): Grade | undefined {
  if (/مستشار\S*\s+(\S+\s+)?يتواصل/.test(text)) return "A";
  if (/تذكير\s+قبل/.test(text)) return "B";
  if (/بالتوفيق\s+في\s+مشوار/.test(text)) return "C";
  return undefined;
}

const NOT_CODES = new Set(["APU", "AI", "CYBER", "FINTECH", "LEAD", "A", "B", "C"]);

/** Finds the partner a lead came from: their code anywhere in the text ("APU KARIM"), or their exact name. */
export function matchPartner<P extends { id: string; code: string; name: string; active: boolean }>(
  partners: P[], ...texts: (string | null | undefined)[]
): P | undefined {
  const active = partners.filter((p) => p.active);
  for (const text of texts) {
    if (!text) continue;
    const tokens = text.toUpperCase().split(/[^A-Z0-9_-]+/).filter((t) => t.length >= 2 && !NOT_CODES.has(t));
    const byCode = active.find((p) => tokens.includes(p.code));
    if (byCode) return byCode;
    const t = text.trim().toLowerCase();
    const byName = active.find((p) => p.name.trim().toLowerCase() === t);
    if (byName) return byName;
  }
  return undefined;
}

function gradeOf(v: string): Grade | undefined {
  const m = v.trim().match(/^(?:LEAD\s*:?\s*)?([ABC])\b/i);
  return m ? (m[1].toUpperCase() as Grade) : undefined;
}

function whoOf(v: string): Who | undefined {
  // Arabic letters are not "word" characters for \b, so match whole tokens explicitly
  if (/ولي|ولد|بنت|ابن|إبن|(^|\s)(الأب|الاب|الأم|الام|أب|أم)(\s|$)|parent|père|mère|fils|fille/i.test(v)) return "parent";
  if (/طالب|هو|أنا|انا|أنت|انت|نفس|student|étudiant|moi|vous/i.test(v)) return "student";
  return undefined;
}

function levelOf(v: string): Level {
  if (/2027|يحضر|يحضّر/.test(v)) return "bac_2027";
  if (/جامع|ليسانس|licence|university|master/i.test(v)) return "university";
  if (/باك|bac/i.test(v)) return "bac";
  return "other";
}

function budgetOf(v: string): Budget | undefined {
  if (/فوق|غالي|(^|\s)لا(\s|$)|over/i.test(v)) return "over";
  if (/نفكر|يفكر|متردد|ربما|thinking/i.test(v)) return "thinking";
  if (/نعم|مناسب|ok|oui|yes/i.test(v)) return "ok";
  return undefined;
}

function yesNoOf(v: string): YesNo | undefined {
  if (/^(نعم|ايه|إيه|yes|oui)/i.test(v)) return "yes";
  if (/^(لا|no|non)/i.test(v)) return "no";
  return undefined;
}

export function videoOf(v: string): AdVideo | undefined {
  if (/cyber|سايبر|أمن/i.test(v)) return "cyber";
  if (/fin\s*tech|فينتك/i.test(v)) return "fintech";
  if (/\bAI\b|artificial|ذكاء/i.test(v)) return "ai";
  return undefined;
}

function programOf(v: string): string {
  const video = videoOf(v);
  if (video === "cyber") return "Cybersecurity";
  if (video === "ai") return "Artificial Intelligence";
  if (video === "fintech") return "FinTech";
  return v;
}
