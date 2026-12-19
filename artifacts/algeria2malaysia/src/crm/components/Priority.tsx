import { useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { animate, motion, useInView } from "framer-motion";
import { ArrowLeft, Check, CheckCircle2, FileText, Lightbulb, Plane, Sparkles, Wallet, X } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useUpdateLead } from "../lib/api";
import { formatPhone, waLink } from "../lib/phone";
import { leadTriage } from "../lib/priority";
import type { Grade, Lead } from "../lib/types";
import { BUDGET_LABEL, LEVEL_LABEL, sourceKey, sourceLabel } from "../lib/types";
import { WhatsAppIcon } from "./LeadCard";
import { StageBadge, addDaysISO, displayName, timeAgo } from "./ui";

/* ── Grade look ──────────────────────────────────────────── */

export const GRADE_THEME: Record<Grade | "none", { ring: string; soft: string; text: string; bar: string; label: string; hint: string }> = {
  A: { ring: "stroke-brand-600", soft: "bg-brand-50", text: "text-brand-800", bar: "bg-brand-600", label: "جاد — ابدأ به", hint: "جاهز تقريباً: اتصل اليوم" },
  B: { ring: "stroke-gold-500", soft: "bg-gold-50", text: "text-gold-800", bar: "bg-gold-500", label: "مهتم — يحتاج متابعة", hint: "ينقصه شيء واحد أو جوج" },
  C: { ring: "stroke-neutral-400", soft: "bg-neutral-100", text: "text-neutral-600", bar: "bg-neutral-300", label: "فضول — أولوية منخفضة", hint: "رسالة واحدة تكفي" },
  none: { ring: "stroke-neutral-300", soft: "bg-white", text: "text-neutral-500", bar: "bg-neutral-200", label: "غير مصنّف", hint: "صنّفه بعد أول تواصل" },
};

export const ease = [0.22, 1, 0.36, 1] as const;

/* ── Animated number ─────────────────────────────────────── */

export function AnimatedNumber({ value, className }: { value: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const prev = useRef(0);
  const inView = useInView(ref, { once: true });
  useEffect(() => {
    if (!inView || !ref.current) return;
    const node = ref.current;
    const controls = animate(prev.current, value, {
      duration: 0.9,
      ease,
      onUpdate: (v) => { node.textContent = Math.round(v).toLocaleString("en-US"); },
    });
    prev.current = value;
    return () => controls.stop();
  }, [value, inView]);
  return <span ref={ref} className={cn("tabular-nums", className)}>0</span>;
}

/* ── Score ring: the grade letter inside, the priority around ── */

export function ScoreRing({ grade, score, size = 48 }: { grade: Grade | null; score: number; size?: number }) {
  const t = GRADE_THEME[grade ?? "none"];
  const r = 20;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} title={`الأولوية ${score}/100`}>
      <svg viewBox="0 0 48 48" className="size-full -rotate-90">
        <circle cx="24" cy="24" r={r} className="fill-none stroke-neutral-100" strokeWidth="4" />
        <motion.circle
          cx="24" cy="24" r={r}
          className={cn("fill-none", t.ring)}
          strokeWidth="4"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: Math.max(0.02, score / 100) }}
          transition={{ duration: 1, ease }}
        />
      </svg>
      <span className={cn("absolute inset-0 grid place-items-center text-base font-black", t.text)}>{grade ?? "?"}</span>
    </div>
  );
}

/* ── The priority card ───────────────────────────────────── */

function greetingFor(lead: Lead): string {
  return `السلام عليكم ${lead.full_name ?? ""}، معك فريق Algeria2Malaysia بخصوص طلبك للدراسة في ماليزيا 🎓`.replace(/\s+،/, "،");
}

export function PriorityCard({ lead, index = 0, compact }: { lead: Lead; index?: number; compact?: boolean }) {
  const t = leadTriage(lead);
  const theme = GRADE_THEME[t.grade ?? "none"];
  const wa = waLink(lead.phone, greetingFor(lead));
  const update = useUpdateLead();

  function contacted() {
    const before = { stage: lead.stage, next_follow_up: lead.next_follow_up };
    update.mutate(
      { id: lead.id, patch: { stage: "contacted", next_follow_up: lead.next_follow_up ?? addDaysISO(2) } },
      {
        onSuccess: () => toast.success("تمام ✓ تحوّل لـ «تم الاتصال» — متابعة بعد يومين", {
          action: { label: "تراجع", onClick: () => update.mutate({ id: lead.id, patch: before }) },
        }),
        onError: (e) => toast.error(e instanceof Error ? e.message : "ما تسجلش"),
      },
    );
  }

  const chips = [
    lead.program && { icon: <FileText className="size-3" />, text: lead.program },
    lead.level && lead.level !== "other" && { text: LEVEL_LABEL[lead.level] },
    lead.intake && { icon: <Plane className="size-3" />, text: lead.intake },
    lead.budget && { icon: <Wallet className="size-3" />, text: BUDGET_LABEL[lead.budget], tone: lead.budget === "over" ? "bg-red-50 text-red-700" : lead.budget === "ok" ? "bg-brand-50 text-brand-800" : undefined },
    lead.passport === "yes" && { icon: <Check className="size-3" />, text: "الجواز جاهز", tone: "bg-brand-50 text-brand-800" },
  ].filter(Boolean) as { icon?: React.ReactNode; text: string; tone?: string }[];

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0, transition: { duration: 0.45, ease, delay: Math.min(index, 12) * 0.04 } }}
      exit={{ opacity: 0, x: -40, scale: 0.97, transition: { duration: 0.3, ease } }}
      whileHover={{ y: -3 }}
      className="group relative overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm transition-shadow hover:shadow-lg hover:shadow-neutral-200/70"
    >
      <span className={cn("absolute inset-y-0 start-0 w-1", theme.bar)} aria-hidden />
      <div className="p-4 ps-5">
        <div className="flex items-start gap-3">
          <ScoreRing grade={t.grade} score={t.score} />
          <Link href={`/leads/${lead.id}`} className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <h3 className="truncate text-[15px] font-extrabold text-neutral-900 group-hover:text-brand-800">{displayName(lead)}</h3>
              <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-bold", theme.soft, theme.text)}>{theme.label}</span>
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-neutral-500">
              {lead.full_name && lead.phone && <span dir="ltr" className="tabular-nums">{formatPhone(lead.phone)}</span>}
              <span>{sourceLabel(sourceKey(lead))}</span>
              <span>· {timeAgo(lead.created_at)}</span>
            </div>
          </Link>
          <div className="flex shrink-0 flex-col items-end gap-1">
            <StageBadge stage={lead.stage} />
            <span className="text-[10px] font-bold tabular-nums text-neutral-400">أولوية {t.score}</span>
          </div>
        </div>

        {t.summary && (
          <p className={cn("mt-3 text-sm leading-relaxed text-neutral-800", compact ? "line-clamp-2" : "line-clamp-3")} dir="auto">
            {t.summary}
          </p>
        )}

        {!compact && chips.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {chips.map((c, i) => (
              <span key={i} className={cn("inline-flex max-w-full items-center gap-1 truncate rounded-full bg-neutral-100 px-2 py-0.5 text-[11px] font-semibold text-neutral-700", c.tone)}>
                {c.icon}{c.text}
              </span>
            ))}
          </div>
        )}

        {(t.reason || t.next) && (
          <div className={cn("mt-3 space-y-1.5 rounded-xl px-3 py-2.5 text-xs", theme.soft)}>
            {t.reason && (
              <div className="flex items-start gap-1.5 text-neutral-700">
                <Sparkles className={cn("mt-0.5 size-3.5 shrink-0", theme.text)} />
                <span><b className={theme.text}>علاش {t.grade ?? ""}؟</b> {t.reason}</span>
              </div>
            )}
            {t.next && (
              <div className="flex items-start gap-1.5 font-semibold text-neutral-900">
                <ArrowLeft className={cn("mt-0.5 size-3.5 shrink-0", theme.text)} />
                <span>{t.next}</span>
              </div>
            )}
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {wa ? (
            <motion.a
              whileTap={{ scale: 0.96 }}
              href={wa}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#25D366] px-3 py-2 text-xs font-bold text-white shadow-sm shadow-green-200 hover:bg-[#1ebe5a]"
            >
              <WhatsAppIcon className="size-4" /> راسله
            </motion.a>
          ) : (
            <span className="rounded-xl bg-neutral-100 px-3 py-2 text-xs font-semibold text-neutral-500">بلا رقم — راسله من الحساب</span>
          )}
          {lead.stage === "new" && (
            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={contacted}
              disabled={update.isPending}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-bold text-neutral-800 ring-1 ring-neutral-200 hover:bg-neutral-50 disabled:opacity-50"
            >
              <CheckCircle2 className="size-4 text-brand-700" /> تواصلت معه
            </motion.button>
          )}
          <Link href={`/leads/${lead.id}`} className="ms-auto inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-xs font-bold text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900">
            الملف الكامل <ArrowLeft className="size-3.5" />
          </Link>
        </div>
      </div>
    </motion.article>
  );
}

/* ── Grade tabs with a sliding pill ─────────────────────── */

export type GradeTab = "all" | Grade | "none";

export function GradeTabs({ value, onChange, counts, id = "grade-pill" }: {
  value: GradeTab; onChange: (v: GradeTab) => void; counts: Record<GradeTab, number>; id?: string;
}) {
  const tabs: { v: GradeTab; label: string; dot?: string }[] = [
    { v: "all", label: "الكل" },
    { v: "A", label: "A جاد", dot: "bg-brand-600" },
    { v: "B", label: "B مهتم", dot: "bg-gold-500" },
    { v: "C", label: "C فضول", dot: "bg-neutral-400" },
  ];
  if (counts.none) tabs.push({ v: "none", label: "غير مصنّف", dot: "bg-neutral-200" });
  return (
    <div role="tablist" aria-label="التصنيف" className="inline-flex flex-wrap gap-1 rounded-2xl bg-white p-1 ring-1 ring-neutral-200">
      {tabs.map((t) => {
        const active = value === t.v;
        return (
          <button
            key={t.v}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(t.v)}
            className={cn("relative rounded-xl px-3.5 py-2 text-sm font-bold transition-colors", active ? "text-white" : "text-neutral-600 hover:text-neutral-900")}
          >
            {active && <motion.span layoutId={id} className="absolute inset-0 rounded-xl bg-neutral-900" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
            <span className="relative flex items-center gap-1.5">
              {t.dot && <span className={cn("size-2 rounded-full", t.dot)} />}
              {t.label}
              <span className={cn("rounded-full px-1.5 text-[11px] tabular-nums", active ? "bg-white/20" : "bg-neutral-100")}>{counts[t.v]}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

/* ── "How to use" for the team ──────────────────────────── */

const HOWTO_KEY = "crm-howto-hidden-v1";

export function HowToUse() {
  const [hidden, setHidden] = useState(() => {
    try { return localStorage.getItem(HOWTO_KEY) === "1"; } catch { return false; }
  });
  if (hidden) return null;
  const steps = [
    { n: "1", title: "ابدأ بـ A", body: "عملاء A جاهزين تقريباً. القائمة مرتبة: الأول هو الأهم (الرقم حول الحرف = الأولوية من 100)." },
    { n: "2", title: "اقرأ الملخص والخطوة", body: "كل بطاقة تقولك واش يحب العميل، علاش هو في هذا التصنيف، وواش لازم تدير." },
    { n: "3", title: "راسله ثم «تواصلت معه»", body: "زر الواتساب يفتح المحادثة برسالة جاهزة. بعدها اضغط «تواصلت معه» وتتحط متابعة بعد يومين." },
  ];
  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="relative overflow-hidden rounded-2xl border border-brand-100 bg-gradient-to-l from-brand-50 via-white to-gold-50 p-4"
    >
      <button
        onClick={() => { try { localStorage.setItem(HOWTO_KEY, "1"); } catch { /* private mode */ } setHidden(true); }}
        className="absolute end-3 top-3 rounded-lg p-1 text-neutral-400 hover:bg-white hover:text-neutral-700"
        aria-label="إخفاء"
      >
        <X className="size-4" />
      </button>
      <div className="mb-3 flex items-center gap-2 text-sm font-extrabold text-brand-900">
        <Lightbulb className="size-4 text-gold-600" /> كيفاش نخدم بالـ CRM؟ 3 خطوات
      </div>
      <ol className="grid gap-3 sm:grid-cols-3">
        {steps.map((s, i) => (
          <motion.li
            key={s.n}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0, transition: { delay: 0.1 + i * 0.08, ease } }}
            className="flex gap-3 rounded-xl bg-white/80 p-3 ring-1 ring-white"
          >
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand-700 text-xs font-black text-white">{s.n}</span>
            <div>
              <div className="text-sm font-bold text-neutral-900">{s.title}</div>
              <p className="mt-0.5 text-xs leading-relaxed text-neutral-600">{s.body}</p>
            </div>
          </motion.li>
        ))}
      </ol>
    </motion.div>
  );
}

