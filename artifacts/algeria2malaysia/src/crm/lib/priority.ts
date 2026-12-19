import type { Triage } from "../../../api/_lib/leadMerge";
import type { Grade, Lead } from "./types";
import { BUDGET_LABEL, LEVEL_LABEL } from "./types";

/**
 * What the team sees first on every lead: grade, priority (0-100), a one-line summary,
 * why it has this grade and what to do next.
 * Comes from lead.details.triage (written by the import), else is guessed from the lead's fields.
 */
export interface LeadTriage {
  grade: Grade | null;
  score: number;
  summary: string;
  reason: string;
  next: string;
  /** true when a person / AI wrote it in the imported file */
  fromFile: boolean;
}

const NEXT: Record<Grade, string> = {
  A: "اتصل اليوم وابدأ ملف التسجيل",
  B: "اسأل على المعلومة الناقصة (الميزانية / التاريخ / الجواز)",
  C: "رسالة واحدة فقط، وتابع إذا جاوب",
};

const BASE: Record<Grade, number> = { A: 70, B: 45, C: 20 };
const GRADE_RANK: Record<string, number> = { A: 0, B: 1, C: 2 };
const CLOSED = new Set(["lost", "arrived"]);

/** "التخصص: X | المستوى: Y" (the old bot line) → "X · Y" */
function tidySummary(s: string | null): string {
  if (!s) return "";
  const line = s.replace(/^\s*\[LEAD:\s*|\]\s*$/g, "").trim();
  if (!/\|/.test(line)) return line;
  return line.split("|").map((p) => p.replace(/^[^:]{1,20}:\s*/, "").trim()).filter(Boolean).join(" · ");
}

export function leadTriage(l: Lead): LeadTriage {
  const t = (l.details?.triage ?? null) as Partial<Triage> | null;
  if (t && typeof t.score === "number") {
    const grade = l.grade ?? (t.grade as Grade | undefined) ?? null;
    return {
      grade,
      // the team moved the grade by hand → keep the order sensible
      score: t.grade && grade && t.grade !== grade ? Math.round((t.score + BASE[grade]) / 2) : t.score,
      summary: t.summary || tidySummary(l.bot_summary),
      reason: t.reason ?? "",
      next: t.next || (grade ? NEXT[grade] : ""),
      fromFile: t.by === "file",
    };
  }

  let score = l.grade ? BASE[l.grade] : 10;
  if (l.passport === "yes") score += 8;
  if (l.budget === "ok") score += 8;
  if (l.budget === "over") score -= 15;
  if (l.intake) score += 6;
  score = Math.max(0, Math.min(100, score));

  const fallback = [l.program, l.level ? LEVEL_LABEL[l.level] : null, l.intake, l.budget ? `الميزانية: ${BUDGET_LABEL[l.budget]}` : null]
    .filter(Boolean).join(" · ");
  return {
    grade: l.grade,
    score,
    summary: tidySummary(l.bot_summary) || fallback,
    reason: "",
    next: l.grade ? NEXT[l.grade] : "صنّفه A / B / C بعد أول تواصل",
    fromFile: false,
  };
}

/** Best first: grade A → C, then priority, then the newest. Closed leads go last. */
export function byPriority(a: Lead, b: Lead): number {
  const closed = Number(CLOSED.has(a.stage)) - Number(CLOSED.has(b.stage));
  if (closed) return closed;
  const g = (GRADE_RANK[a.grade ?? ""] ?? 3) - (GRADE_RANK[b.grade ?? ""] ?? 3);
  if (g) return g;
  const s = leadTriage(b).score - leadTriage(a).score;
  if (s) return s;
  return a.created_at < b.created_at ? 1 : -1;
}

/** Leads to contact now: never contacted yet, best first. */
export function toContact(leads: Lead[]): Lead[] {
  return leads.filter((l) => l.stage === "new" && (l.grade === "A" || l.grade === "B")).sort(byPriority);
}
