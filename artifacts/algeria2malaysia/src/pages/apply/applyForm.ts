import { GENERAL_4H, GENERAL_6H, IELTS, monthsLabel, PRIVATE_TUITION, PROGRAMS, TERMS_2027, formatDay, type CambrightProgram } from "@/data/cambright";
import { LEVELS, levelLabel, rm, type LevelKey } from "@/data/universities";
import { getReferralCode } from "@/lib/referral";
import type { PageState } from "@/hooks/useNavigate";
import { normalizePhone } from "../../../api/_lib/leadMerge";
import type { DocKind } from "../../../api/_lib/docs";

/** The questions of /apply, their checks, and what is sent to the CRM (api/student-form.ts). */

export type Track = "university" | "institute";
export type StepId = "study" | "person" | "docs" | "review";
export const STEPS: { id: StepId; label: string }[] = [
  { id: "study", label: "الدراسة" },
  { id: "person", label: "معلوماتك" },
  { id: "docs", label: "الوثائق" },
  { id: "review", label: "المراجعة" },
];

export interface ApplyForm {
  track: Track;
  university: string;
  studyLevel: LevelKey | "";
  course: string;
  start: string;
  program: CambrightProgram;
  amount: number;
  term: string;
  who: "student" | "parent";
  fullName: string;
  phone: string;
  email: string;
  wilaya: string;
  currentLevel: string;
  average: string;
  english: string;
  budget: string;
  parentName: string;
  parentPhone: string;
  channel: string;
  notes: string;
  /** hidden field: only bots fill it */
  website: string;
}

export const UNDECIDED = "لم أقرر بعد";
export const STARTS = ["في أقرب دخول", "خلال 2027", "في 2028", UNDECIDED];
export const CURRENT_LEVELS = ["بكالوريا", "أحضّر بكالوريا 2027", "ليسانس", "ماستر", "دكتوراه", "ثانوي أو متوسط"];
export const ENGLISH = ["مبتدئ", "A2", "B1", "B2", "C1", "لا أعرف"];
export const BUDGETS = ["أقل من 4,000 €", "4,000 – 6,000 €", "6,000 – 9,000 €", "أكثر من 9,000 €", "لم أحددها بعد"];
export const CHANNELS = ["Instagram", "TikTok", "Facebook", "YouTube", "صديق", "بحث Google", "أخرى"];
export const STUDY_LEVELS = LEVELS.filter((l) => l.key !== "certificate");

const DRAFT = "a2m_apply";
const EMPTY: ApplyForm = {
  track: "university", university: "", studyLevel: "", course: "", start: "", program: "general4", amount: 3, term: "",
  who: "student", fullName: "", phone: "", email: "", wilaya: "", currentLevel: "", average: "", english: "", budget: "",
  parentName: "", parentPhone: "", channel: "", notes: "", website: "",
};

/** Answers typed in this tab, then what the visitor just clicked on the site. */
export function initialForm(start: PageState): ApplyForm {
  let draft: Partial<ApplyForm> = {};
  try { draft = JSON.parse(sessionStorage.getItem(DRAFT) ?? "{}"); } catch { /* unreadable draft: start clean */ }
  const f = { ...EMPTY, ...draft };
  if (start.type) f.track = start.type;
  if (start.university || start.course) Object.assign(f, { university: start.university ?? "", course: start.course ?? "", studyLevel: start.level ?? "" });
  if (start.program) f.program = start.program;
  if (start.amount) f.amount = start.amount;
  return f;
}
export function saveDraft(f: ApplyForm) {
  try { sessionStorage.setItem(DRAFT, JSON.stringify(f)); } catch { /* private mode */ }
}
export function clearDraft() {
  try { sessionStorage.removeItem(DRAFT); } catch { /* private mode */ }
}

/** Same key as the CRM; also repairs "+213 0555…" and "555…". */
export function phoneKey(raw: string): string {
  const latin = raw.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
  const d = normalizePhone(latin).replace(/^2130(?=[5-7]\d{8}$)/, "213");
  return /^[5-7]\d{8}$/.test(d) ? `213${d}` : d;
}
function phoneProblem(raw: string): string {
  const d = phoneKey(raw);
  if (!d) return "اكتب رقم واتساب لنتواصل معك.";
  if (d.startsWith("213") ? !/^213[5-7]\d{8}$/.test(d) : !/^[1-9]\d{8,14}$/.test(d)) return "الرقم غير مكتمل. مثال: 0555 12 34 56، أو مع رمز الدولة.";
  return "";
}

export type Errors = Partial<Record<keyof ApplyForm, string>>;
export function problems(f: ApplyForm, step: StepId): Errors {
  const e: Errors = {};
  if (step === "study" && f.track === "university" && !f.studyLevel) e.studyLevel = "اختر المستوى الذي تريد دراسته.";
  if (step === "person") {
    if (f.fullName.trim().length < 3) e.fullName = "اكتب الاسم واللقب.";
    const p = phoneProblem(f.phone);
    if (p) e.phone = p;
    if (f.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim())) e.email = "البريد غير صحيح. مثال: name@gmail.com";
    if (!f.currentLevel) e.currentLevel = "اختر مستواك الحالي.";
  }
  return e;
}

/* ── Cambright package ── */
const ROWS = { general4: GENERAL_4H, general6: GENERAL_6H, ielts: IELTS };
export function amountsOf(program: CambrightProgram): { value: number; label: string }[] {
  return program === "private"
    ? PRIVATE_TUITION.map((p) => ({ value: p.hours, label: `${p.hours} ساعة` }))
    : ROWS[program].map((r) => ({ value: r.months, label: monthsLabel(r.months) }));
}
export function packageOf(f: ApplyForm) {
  const amounts = amountsOf(f.program);
  const pick = amounts.find((a) => a.value === f.amount) ?? amounts[Math.min(2, amounts.length - 1)];
  const total = f.program === "private"
    ? PRIVATE_TUITION.find((p) => p.hours === pick.value)!.total
    : ROWS[f.program].find((r) => r.months === pick.value)!.total;
  return { ...pick, total };
}
export function openTerms(today = new Date()) {
  const iso = today.toISOString().slice(0, 10);
  return TERMS_2027.filter(([s]) => s >= iso).map(([s]) => formatDay(s, true));
}

/* ── What the visitor sees in the summary, and what the CRM gets ── */
export function studySummary(f: ApplyForm): [string, string][] {
  if (f.track === "institute") {
    const p = packageOf(f);
    return [["المعهد", "Cambright، كوالالمبور"], ["البرنامج", PROGRAMS[f.program].name], ["المدة", p.label], ["السعر", `${rm(p.total)} شامل الضريبة`], ["بداية الدورة", f.term || UNDECIDED]];
  }
  return [["الجامعة", f.university || UNDECIDED], ["المستوى", f.studyLevel ? levelLabel(f.studyLevel) : ""], ["التخصص", f.course.trim() || UNDECIDED], ["الدخول", f.start]];
}
export function personSummary(f: ApplyForm): [string, string][] {
  return [
    ["الاسم", f.fullName], ["واتساب", f.phone && `+${phoneKey(f.phone)}`], ["البريد", f.email], ["الولاية", f.wilaya],
    ["المستوى الحالي", [f.currentLevel, f.average && `المعدل ${f.average}`].filter(Boolean).join("، ")],
    ["الإنجليزية", f.english], ["الميزانية السنوية", f.track === "university" ? f.budget : ""],
    ["ولي الأمر", [f.parentName, f.parentPhone].filter(Boolean).join("، ")],
  ];
}

export function toPayload(f: ApplyForm, documents: { kind: DocKind; path: string }[]) {
  const undecided = (v: string) => (v === UNDECIDED || v === "لم أحددها بعد" ? "" : v);
  const pack = packageOf(f);
  const study = f.track === "institute"
    ? {
        university: "Cambright",
        program: `${PROGRAMS[f.program].nameEn} — ${PROGRAMS[f.program].name}`,
        // the CRM reads the number of months from this text
        duration: f.program === "private" ? pack.label : `${pack.value} أشهر`,
        start: undecided(f.term),
        price: `${rm(pack.total)} (${pack.label}، شامل الضريبة)`,
      }
    : {
        university: f.university,
        program: f.course.trim() || `${f.studyLevel ? levelLabel(f.studyLevel) : ""} — التخصص غير محدد`,
        study_level: f.studyLevel ? levelLabel(f.studyLevel) : "",
        start: undecided(f.start),
        budget: undecided(f.budget),
      };
  return {
    form: "apply", track: f.track, ...study,
    who: f.who, filled_by: f.who === "parent" ? "ولي الأمر" : "الطالب",
    full_name: f.fullName, phone: phoneKey(f.phone), email: f.email.trim(), wilaya: f.wilaya,
    level: [f.currentLevel, f.average && `المعدل ${f.average}`].filter(Boolean).join(" — "),
    ielts: f.english && f.english !== "لا أعرف" ? `مستوى الإنجليزية ${f.english}` : "",
    parent_name: f.parentName, parent_phone: f.parentPhone,
    channel: f.channel, notes: f.notes, ref: getReferralCode(), documents, website: f.website,
  };
}

/** Plan B when the network fails: the same answers, ready to send on WhatsApp. */
export function asMessage(f: ApplyForm): string {
  const rows = [...studySummary(f), ...personSummary(f), ["ملاحظة", f.notes] as [string, string]].filter(([, v]) => v);
  return ["السلام عليكم، هذا طلب تسجيلي:", ...rows.map(([k, v]) => `${k}: ${v}`)].join("\n");
}
