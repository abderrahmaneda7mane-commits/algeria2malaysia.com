import { leadChannel } from "../../../api/_lib/leadMerge";

export type Grade = "A" | "B" | "C";
export type Stage = "new" | "contacted" | "file" | "deposit" | "visa" | "arrived" | "lost";
export type Source =
  | "whatsapp" | "website_consultation" | "website_apply" | "manual" | "referral" | "other";
export type AdVideo = "cyber" | "ai" | "fintech" | "general";
export type Who = "student" | "parent";
export type Level = "bac" | "bac_2027" | "university" | "other";
export type Budget = "ok" | "thinking" | "over";
export type YesNo = "yes" | "no";
export type ActivityKind = "note" | "call" | "whatsapp" | "stage" | "system";

export interface Lead {
  id: string;
  created_at: string;
  updated_at: string;
  full_name: string | null;
  phone: string | null;
  email: string | null;
  wilaya: string | null;
  who: Who | null;
  university: string | null;
  program: string | null;
  level: Level | null;
  budget: Budget | null;
  passport: YesNo | null;
  intake: string | null;
  grade: Grade | null;
  stage: Stage;
  source: Source;
  ad_video: AdVideo | null;
  best_call_time: string | null;
  next_follow_up: string | null; // YYYY-MM-DD
  assigned_to: string | null;
  lost_reason: string | null;
  bot_summary: string | null;
  details: Record<string, unknown>;
  partner_id: string | null;
  partner_ref: string | null;
  program_type: ProgramType;
  duration_months: number | null;
}

export type ProgramType = "university" | "institute";
export type PartnerKind = "influencer" | "student" | "agent" | "other";
export type CommissionStatus = "pending" | "earned" | "paid" | "cancelled";

export interface Partner {
  id: string;
  created_at: string;
  name: string;
  code: string;
  kind: PartnerKind;
  phone: string | null;
  email: string | null;
  payout_method: string | null;
  notes: string | null;
  active: boolean;
  portal_token: string;
}

export type PartnerInput = Partial<Omit<Partner, "id" | "created_at" | "portal_token">>;

export interface Commission {
  id: string;
  created_at: string;
  lead_id: string;
  partner_id: string;
  amount_eur: number | null;
  manual_amount: boolean;
  status: CommissionStatus;
  earned_at: string | null;
  paid_at: string | null;
  paid_method: string | null;
  note: string | null;
}

export interface CommissionRule {
  id: string;
  program_type: ProgramType;
  min_months: number;
  max_months: number | null;
  amount_eur: number;
  label: string;
}

export const PROGRAM_TYPE_LABEL: Record<ProgramType, string> = { university: "جامعة", institute: "معهد لغة" };
export const PARTNER_KIND_LABEL: Record<PartnerKind, string> = {
  influencer: "مؤثر / صانع محتوى",
  student: "طالب في ماليزيا",
  agent: "وكيل",
  other: "أخرى",
};
export const COMMISSION_STATUS_LABEL: Record<CommissionStatus, string> = {
  pending: "قيد الانتظار",
  earned: "مستحقة",
  paid: "مدفوعة",
  cancelled: "ملغاة",
};

export const SITE_URL = "https://algeria2malaysia.com";
/** The partner's WhatsApp link: opens WhatsApp with "APU CODE" and counts the click */
export const partnerLink = (code: string) => `${SITE_URL}/wa/${code}`;
export const partnerPortalLink = (token: string) => `${SITE_URL}/partner/${token}`;

export function euro(n: number | null | undefined): string {
  if (n === null || n === undefined) return "—";
  return `${Number(n).toLocaleString("fr-FR", { maximumFractionDigits: 2 })} €`;
}

export type LeadInput = Partial<Omit<Lead, "id" | "created_at" | "updated_at">>;

export interface Activity {
  id: string;
  lead_id: string;
  created_at: string;
  author: string | null;
  kind: ActivityKind;
  body: string;
}

export const STAGES: { id: Stage; label: string }[] = [
  { id: "new", label: "جديد" },
  { id: "contacted", label: "تم الاتصال" },
  { id: "file", label: "الملف قيد التحضير" },
  { id: "deposit", label: "دفع العربون" },
  { id: "visa", label: "الفيزا" },
  { id: "arrived", label: "وصل لماليزيا" },
  { id: "lost", label: "خسرناه" },
];
export const STAGE_LABEL = Object.fromEntries(STAGES.map((s) => [s.id, s.label])) as Record<Stage, string>;

export const GRADE_LABEL: Record<Grade, string> = {
  A: "A — جاد",
  B: "B — لاحقاً",
  C: "C — فضول",
};

export const SOURCE_LABEL: Record<Source, string> = {
  whatsapp: "واتساب",
  website_consultation: "الموقع — استشارة",
  website_apply: "الموقع — تقديم جامعة",
  manual: "يدوي",
  referral: "توصية",
  other: "أخرى",
};

/** What the team sees as "source": the social network when we know it, else the lead's source. */
export function sourceKey(lead: Pick<Lead, "source" | "details">): string {
  return leadChannel(lead.details) ?? lead.source;
}
export const CHANNEL_LABEL: Record<string, string> = {
  Instagram: "إنستغرام", TikTok: "تيك توك", Facebook: "فيسبوك", Snapchat: "سناب شات", YouTube: "يوتيوب",
};
export const SOURCE_FILTER_LABEL: Record<string, string> = { ...CHANNEL_LABEL, ...SOURCE_LABEL };
export const sourceLabel = (key: string) => SOURCE_FILTER_LABEL[key] ?? key;

export const VIDEO_LABEL: Record<AdVideo, string> = {
  cyber: "Cyber",
  ai: "AI",
  fintech: "FinTech",
  general: "General APU",
};

export const WHO_LABEL: Record<Who, string> = { student: "الطالب", parent: "ولي الأمر" };
export const LEVEL_LABEL: Record<Level, string> = {
  bac: "عنده الباك",
  bac_2027: "يحضّر الباك 2027",
  university: "جامعي",
  other: "أخرى",
};
export const BUDGET_LABEL: Record<Budget, string> = {
  ok: "مناسبة",
  thinking: "يحتاج يفكر",
  over: "فوق الميزانية",
};
export const YESNO_LABEL: Record<YesNo, string> = { yes: "نعم", no: "لا" };

export const ACTIVITY_LABEL: Record<ActivityKind, string> = {
  note: "ملاحظة",
  call: "مكالمة",
  whatsapp: "واتساب",
  stage: "تغيير",
  system: "النظام",
};
