import { useEffect, useMemo, useState } from "react";
import { INTAKE_LABEL } from "../../../api/_lib/leadMerge";
import DocumentsCard from "../components/DocumentsCard";
import { Link, useLocation } from "wouter";
import { ArrowRight, FileDown, Phone, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  useActivities, useAddActivity, useCommissions, useDeleteLead, useLead, usePartners, useUpdateLead,
} from "../lib/api";
import { matchPartner, parseLeadSummary } from "../lib/parseLeadSummary";
import { formatPhone, normalizePhone, waLink } from "../lib/phone";
import type { ActivityKind, Lead, LeadInput, Stage } from "../lib/types";
import { ACTIVITY_LABEL, COMMISSION_STATUS_LABEL, SOURCE_LABEL, STAGE_LABEL, euro, sourceKey, sourceLabel } from "../lib/types";
import LeadFields from "../components/LeadFields";
import { motion } from "framer-motion";
import { leadTriage } from "../lib/priority";
import { GRADE_THEME, ScoreRing, ease } from "../components/Priority";
import { WhatsAppIcon } from "../components/LeadCard";
import {
  Btn, Card, ErrorBox, GradeBadge, LinkBtn, Modal, Spinner, StageBadge, TextArea,
  addDaysISO, displayName, shortDate, shortDateTime, timeAgo,
} from "../components/ui";

const EDITABLE: (keyof LeadInput)[] = [
  "full_name", "phone", "email", "wilaya", "who", "university", "program", "level", "budget", "passport",
  "intake", "grade", "stage", "source", "ad_video", "best_call_time", "next_follow_up", "assigned_to",
  "lost_reason", "bot_summary", "partner_id", "partner_ref", "program_type", "duration_months",
];

function pick(lead: Lead): LeadInput {
  const out: Record<string, unknown> = {};
  for (const k of EDITABLE) out[k] = lead[k as keyof Lead];
  return out as LeadInput;
}

export default function LeadPage({ id }: { id: string }) {
  const { data: lead, isLoading, error } = useLead(id);

  if (isLoading) return <Spinner />;
  if (error) return <ErrorBox error={error} />;
  if (!lead) {
    return (
      <div className="py-16 text-center text-neutral-500">
        العميل غير موجود. <Link href="/leads" className="font-semibold text-brand-700 underline">ارجع للقائمة</Link>
      </div>
    );
  }
  return <LeadView key={lead.id} lead={lead} />;
}

function LeadView({ lead }: { lead: Lead }) {
  const [, navigate] = useLocation();
  const update = useUpdateLead();
  const remove = useDeleteLead();
  const { data: partners } = usePartners();
  const [form, setForm] = useState<LeadInput>(() => pick(lead));
  const [confirmDelete, setConfirmDelete] = useState(false);

  const dirty = useMemo(() => {
    const base = pick(lead);
    return EDITABLE.some((k) => (form[k] ?? null) !== (base[k] ?? null) &&
      !(k === "phone" && normalizePhone(form.phone) === (lead.phone ?? "")));
  }, [form, lead]);

  // Warn before leaving with unsaved changes
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  function patch(p: LeadInput) {
    setForm((f) => ({ ...f, ...p }));
  }

  function save(extra?: LeadInput) {
    update.mutate(
      { id: lead.id, patch: { ...form, ...extra } },
      {
        onSuccess: (saved) => { setForm(pick(saved)); toast.success("تم الحفظ"); },
        onError: (e) => toast.error(e instanceof Error ? e.message : "فشل الحفظ"),
      },
    );
  }

  function applySummary() {
    const parsed = parseLeadSummary(form.bot_summary ?? "");
    const partner = matchPartner(partners ?? [], parsed.partner_ref, form.bot_summary);
    if (partner && !form.partner_id) parsed.partner_id = partner.id;
    if (Object.keys(parsed).length === 0) {
      toast.error("ما لقيتش سطر [LEAD: …] في النص");
      return;
    }
    patch(parsed);
    toast.success("تم تعبئة الخانات — اضغط حفظ");
  }

  const wa = waLink(lead.phone);
  const greeting = `السلام عليكم ${lead.full_name ?? ""}، معك فريق Algeria2Malaysia بخصوص الدراسة في APU 🎓`.replace(/\s+،/, "،");
  // details.triage is shown in its own panel at the top
  const details = Object.entries(lead.details ?? {}).filter(([k]) => k !== "triage");

  return (
    <div className="space-y-4">
      <Link href="/pipeline" className="inline-flex items-center gap-1 text-sm font-semibold text-neutral-500 hover:text-neutral-800">
        <ArrowRight className="size-4" /> رجوع
      </Link>

      <Card className="flex flex-wrap items-center gap-3 p-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="truncate text-xl font-extrabold">{displayName(lead)}</h1>
            <GradeBadge grade={lead.grade} long />
            <StageBadge stage={lead.stage} />
          </div>
          <div className="mt-1 text-xs text-neutral-500">
            <span dir="ltr" className="tabular-nums">{formatPhone(lead.phone)}</span>
            {" · "}{sourceLabel(sourceKey(lead))}{" · "}دخل {timeAgo(lead.created_at)} ({shortDate(lead.created_at)})
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {wa && (
            <LinkBtn variant="whatsapp" href={waLink(lead.phone, greeting) ?? wa} target="_blank" rel="noopener noreferrer">
              <WhatsAppIcon className="size-4" /> واتساب
            </LinkBtn>
          )}
          {lead.phone && (
            <LinkBtn href={`tel:+${lead.phone}`}><Phone className="size-4" /> اتصال</LinkBtn>
          )}
          <Link href={`/leads/${lead.id}/report`} className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-white px-3 py-2 text-sm font-semibold text-neutral-800 ring-1 ring-neutral-200 hover:bg-neutral-50">
            <FileDown className="size-4" /> تقرير PDF
          </Link>
          <Btn variant="danger" onClick={() => setConfirmDelete(true)} aria-label="حذف العميل"><Trash2 className="size-4" /></Btn>
        </div>
      </Card>

      <TriagePanel lead={lead} />

      <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
        <div className="space-y-4">
          <Card className="p-4">
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <h2 className="me-auto text-sm font-bold">معلومات العميل</h2>
              <span className="text-xs text-neutral-500">متابعة بعد:</span>
              {[1, 3, 7].map((d) => (
                <button key={d} onClick={() => patch({ next_follow_up: addDaysISO(d) })}
                  className="rounded-md bg-neutral-100 px-2 py-1 text-xs font-semibold text-neutral-700 hover:bg-neutral-200">
                  {d === 1 ? "غداً" : `${d} أيام`}
                </button>
              ))}
            </div>
            <LeadFields value={form} onChange={patch} />
            <div className="sticky bottom-0 -mx-4 -mb-4 mt-5 flex items-center justify-end gap-2 rounded-b-xl border-t border-neutral-100 bg-white/95 px-4 py-3">
              {dirty && <span className="me-auto text-xs font-semibold text-gold-700">تغييرات غير محفوظة</span>}
              <Btn variant="ghost" disabled={!dirty} onClick={() => setForm(pick(lead))}>تراجع</Btn>
              <Btn variant="primary" disabled={!dirty} loading={update.isPending} onClick={() => save()}>حفظ</Btn>
            </div>
          </Card>

          <Card className="p-4">
            <div className="mb-2 flex items-center gap-2">
              <h2 className="me-auto text-sm font-bold">ملخص البوت / المحادثة</h2>
              <Btn onClick={applySummary} disabled={!form.bot_summary}>
                <Sparkles className="size-4" /> عمّر الخانات من الملخص
              </Btn>
            </div>
            <TextArea
              dir="auto"
              rows={4}
              placeholder="الصق هنا سطر [LEAD: …] أو أجزاء من المحادثة"
              value={form.bot_summary ?? ""}
              onChange={(e) => patch({ bot_summary: e.target.value })}
            />
          </Card>

          {details.length > 0 && (
            <Card className="p-4">
              <h2 className="mb-3 text-sm font-bold">بيانات الملف (واتساب / الاستمارة / الموقع)</h2>
              {details.map(([form, data]) => {
                const rows = detailRows(data);
                const when = (data as Record<string, unknown> | null)?.updated_at;
                return (
                  <div key={form} className="mb-4 last:mb-0">
                    <div className="mb-1 flex items-center gap-2 text-xs font-bold text-brand-800">
                      <span>{DETAIL_SOURCE[form] ?? SOURCE_LABEL[form as keyof typeof SOURCE_LABEL] ?? form}</span>
                      {typeof when === "string" && <span className="font-normal text-neutral-400">· {shortDate(when)}</span>}
                    </div>
                    <dl className="grid grid-cols-1 gap-x-4 gap-y-1 text-sm sm:grid-cols-2">
                      {rows.map(([label, v]) => (
                        <div key={label} className="flex gap-2 border-b border-neutral-100 py-1">
                          <dt className="w-28 shrink-0 text-xs text-neutral-500">{label}</dt>
                          <dd className="min-w-0 break-words text-xs font-medium" dir="auto">{v}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                );
              })}
            </Card>
          )}
        </div>

        <div className="space-y-4">
          {lead.partner_id && <PartnerBox lead={lead} />}
          <DocumentsCard phone={lead.phone} />
          <Timeline leadId={lead.id} />
        </div>
      </div>

      <Modal open={confirmDelete} onClose={() => setConfirmDelete(false)} title="حذف العميل نهائياً؟">
        <p className="text-sm text-neutral-700">
          غادي يتحذف <b>{displayName(lead)}</b> مع كل الملاحظات تاعو. هذا ما يتعاودش.
          إذا العميل ما كملش، الأحسن تحطه في مرحلة «خسرناه» باش تبقى الإحصائيات صحيحة.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Btn variant="ghost" onClick={() => setConfirmDelete(false)}>إلغاء</Btn>
          <Btn onClick={() => { setConfirmDelete(false); save({ stage: "lost" }); }}>حطه في «خسرناه»</Btn>
          <Btn
            variant="danger"
            loading={remove.isPending}
            onClick={() => remove.mutate(lead.id, {
              onSuccess: () => { toast.success("تم الحذف"); navigate("/leads"); },
              onError: (e) => toast.error(e instanceof Error ? e.message : "فشل الحذف"),
            })}
          >
            حذف نهائي
          </Btn>
        </div>
      </Modal>
    </div>
  );
}

function PartnerBox({ lead }: { lead: Lead }) {
  const { data: partners } = usePartners();
  const { data: commissions } = useCommissions();
  const partner = partners?.find((p) => p.id === lead.partner_id);
  const c = commissions?.find((x) => x.lead_id === lead.id);
  return (
    <Card className="border-gold-200 bg-gold-50/40 p-4">
      <div className="text-xs font-bold text-gold-800">جا من طرف شريك</div>
      {partner ? (
        <Link href={`/partners/${partner.id}`} className="mt-1 block text-base font-extrabold hover:text-brand-700">
          {partner.name} <span dir="ltr" className="font-mono text-xs text-neutral-500">{partner.code}</span>
        </Link>
      ) : <div className="mt-1 text-sm text-neutral-500">…</div>}
      <div className="mt-2 text-sm">
        {c ? (
          <>العمولة: <b>{c.amount_eur === null ? "حدد المدة" : euro(c.amount_eur)}</b> · {COMMISSION_STATUS_LABEL[c.status]}</>
        ) : (
          <span className="text-neutral-600">العمولة تتعمل وحدها كي يدفع العربون.</span>
        )}
      </div>
    </Card>
  );
}

function Timeline({ leadId }: { leadId: string }) {
  const { data: items, isLoading, error } = useActivities(leadId);
  const add = useAddActivity();
  const [kind, setKind] = useState<ActivityKind>("note");
  const [body, setBody] = useState("");

  function submit() {
    const text = body.trim();
    if (!text) return;
    add.mutate({ leadId, kind, body: text }, {
      onSuccess: () => setBody(""),
      onError: (e) => toast.error(e instanceof Error ? e.message : "فشل الإضافة"),
    });
  }

  return (
    <Card className="h-fit p-4">
      <h2 className="mb-3 text-sm font-bold">السجل والملاحظات</h2>
      <div className="mb-2 flex gap-1">
        {(["note", "call", "whatsapp"] as ActivityKind[]).map((k) => (
          <button key={k} onClick={() => setKind(k)} aria-pressed={kind === k}
            className={`rounded-md px-2.5 py-1 text-xs font-semibold ${kind === k ? "bg-brand-700 text-white" : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200"}`}>
            {ACTIVITY_LABEL[k]}
          </button>
        ))}
      </div>
      <TextArea
        rows={3}
        placeholder={kind === "call" ? "واش قال في المكالمة؟" : "اكتب ملاحظة…"}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) submit(); }}
      />
      <div className="mt-2 flex justify-end">
        <Btn variant="primary" onClick={submit} loading={add.isPending} disabled={!body.trim()}>إضافة</Btn>
      </div>

      <div className="mt-4 border-t border-neutral-100 pt-3">
        {isLoading && <Spinner />}
        {error && <ErrorBox error={error} />}
        {items && items.length === 0 && <p className="py-6 text-center text-xs text-neutral-400">ما كاين حتى نشاط بعد.</p>}
        <ol className="space-y-3">
          {items?.map((a) => (
            <li key={a.id} className="relative ps-4">
              <span className={`absolute start-0 top-1.5 size-2 rounded-full ${a.kind === "stage" || a.kind === "system" ? "bg-neutral-300" : "bg-brand-600"}`} />
              <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-neutral-500">
                <span className="font-bold text-neutral-700">{ACTIVITY_LABEL[a.kind]}</span>
                <span>{shortDateTime(a.created_at)}</span>
                {a.author && <span dir="ltr" className="truncate">{a.author}</span>}
              </div>
              <p className="mt-0.5 whitespace-pre-wrap break-words text-sm text-neutral-800" dir="auto">
                {a.kind === "stage" ? a.body.replace(/\b(new|contacted|file|deposit|visa|arrived|lost)\b/g, (s) => STAGE_LABEL[s as Stage]) : a.body}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </Card>
  );
}

/* ── "What does this customer want?" — first thing the team reads ── */

function TriagePanel({ lead }: { lead: Lead }) {
  const t = leadTriage(lead);
  const theme = GRADE_THEME[t.grade ?? "none"];
  if (!t.summary && !t.reason && !t.next) return null;
  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0, transition: { duration: 0.45, ease } }}
      className={cn("relative overflow-hidden rounded-2xl border border-neutral-200 p-4 sm:p-5", theme.soft)}
    >
      <div className="flex items-start gap-4">
        <ScoreRing grade={t.grade} score={t.score} size={64} />
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className={cn("text-sm font-extrabold", theme.text)}>{theme.label}</h2>
            <span className="rounded-full bg-white/80 px-2 py-0.5 text-[11px] font-bold tabular-nums text-neutral-600">الأولوية {t.score}/100</span>
            {t.fromFile && <span className="text-[11px] text-neutral-500">تصنيف من ملف الاستيراد</span>}
          </div>
          {t.summary && <p className="text-[15px] font-semibold leading-relaxed text-neutral-900" dir="auto">{t.summary}</p>}
          <div className="grid gap-2 sm:grid-cols-2">
            {t.reason && (
              <div className="rounded-xl bg-white/80 px-3 py-2 text-xs text-neutral-700">
                <div className="mb-0.5 flex items-center gap-1 font-bold text-neutral-500"><Sparkles className="size-3.5" /> علاش هذا التصنيف</div>
                {t.reason}
              </div>
            )}
            {t.next && (
              <div className="rounded-xl bg-white px-3 py-2 text-xs font-semibold text-neutral-900 ring-1 ring-neutral-200">
                <div className="mb-0.5 font-bold text-neutral-500">الخطوة التالية</div>
                {t.next}
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.section>
  );
}

/* ── Answers kept in lead.details, shown with Arabic labels in a fixed order ── */

const DETAIL_SOURCE: Record<string, string> = {
  whatsapp_ai: "ملف واتساب (AI)",
  student_form: "استمارة الموقع /form",
};

function detailRows(data: unknown): [string, string][] {
  const obj = (data ?? {}) as Record<string, unknown>;
  const order = Object.keys(INTAKE_LABEL);
  return Object.entries(obj)
    .filter(([k, v]) => k !== "updated_at" && v !== null && v !== undefined && String(v).trim() !== "")
    .sort(([a], [b]) => (order.indexOf(a) + 1 || 99) - (order.indexOf(b) + 1 || 99))
    .map(([k, v]) => [INTAKE_LABEL[k as keyof typeof INTAKE_LABEL] ?? k, typeof v === "object" ? JSON.stringify(v) : String(v)]);
}
