import { useEffect, useMemo, type ReactNode } from "react";
import { Link } from "wouter";
import { ArrowRight, Download } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { INTAKE_LABEL } from "../../../api/_lib/leadMerge";
import { DOC_LABEL } from "../../../api/_lib/docs";
import { fetchDocs } from "../components/DocumentsCard";
import { useActivities, useLead, useLeads, usePartners } from "../lib/api";
import { formatPhone } from "../lib/phone";
import type { Grade, Lead, Stage } from "../lib/types";
import {
  BUDGET_LABEL, GRADE_LABEL, LEVEL_LABEL, PROGRAM_TYPE_LABEL, SOURCE_LABEL, STAGES, STAGE_LABEL, WHO_LABEL, YESNO_LABEL,
} from "../lib/types";
import { Btn, ErrorBox, Spinner, displayName, shortDate, shortDateTime } from "../components/ui";

/**
 * Branded reports to save as PDF (browser "Print → Save as PDF", A4):
 *   /crm/leads/:id/report   one customer: profile, study plan, documents, form answers, history
 *   /crm/report             the whole pipeline: totals by grade / stage / source and the A list
 * The CRM header is hidden when printing (print:hidden in CrmApp).
 */

const SOURCE_TITLE: Record<string, string> = {
  whatsapp_ai: "ملف واتساب (AI)",
  student_form: "استمارة الموقع",
  website_consultation: "الموقع — استشارة",
  website_apply: "الموقع — تقديم جامعة",
};

function usePrintTitle(title: string) {
  useEffect(() => {
    const prev = document.title;
    document.title = title; // becomes the PDF file name
    return () => { document.title = prev; };
  }, [title]);
}

/* ── One customer ─────────────────────────────────────── */

export function LeadReportPage({ id }: { id: string }) {
  const { data: lead, isLoading, error } = useLead(id);
  if (isLoading) return <Spinner />;
  if (error) return <ErrorBox error={error} />;
  if (!lead) return <p className="py-16 text-center text-neutral-500">العميل غير موجود.</p>;
  return <LeadReport lead={lead} />;
}

function LeadReport({ lead }: { lead: Lead }) {
  const name = displayName(lead);
  usePrintTitle(`A2M — ${name} — ${new Date().toISOString().slice(0, 10)}`);
  const { data: partners } = usePartners();
  const { data: activities } = useActivities(lead.id);
  const docs = useQuery({ queryKey: ["lead-docs", lead.phone], enabled: !!lead.phone, queryFn: () => fetchDocs(lead.phone!) });
  const partner = partners?.find((p) => p.id === lead.partner_id);
  const details = Object.entries(lead.details ?? {}) as [string, Record<string, unknown>][];
  const answers = useMemo(() => {
    // Latest answer per question across all sources (form wins over the WhatsApp file when both exist)
    const order = ["whatsapp_ai", "website_consultation", "website_apply", "student_form"];
    const merged: Record<string, string> = {};
    for (const [src, data] of [...details].sort(([a], [b]) => order.indexOf(a) - order.indexOf(b))) {
      for (const [k, v] of Object.entries(data ?? {})) {
        if (k === "updated_at" || v === null || v === undefined || String(v).trim() === "") continue;
        merged[k] = String(v);
        void src;
      }
    }
    return merged;
  }, [details]);

  const docStatus = (k: "passport" | "photo" | "certificates" | "transcripts") => answers[k] ?? "—";

  return (
    <Report
      kicker="ملف الطالب"
      title={name}
      subtitle={`${formatPhone(lead.phone)}${lead.email ? ` · ${lead.email}` : ""}`}
      badges={[
        lead.grade ? GRADE_LABEL[lead.grade] : "غير مصنّف",
        STAGE_LABEL[lead.stage],
        SOURCE_LABEL[lead.source],
      ]}
      back={`/leads/${lead.id}`}
    >
      <Section title="المعلومات الشخصية">
        <Grid rows={[
          ["الاسم", lead.full_name],
          ["الهاتف / واتساب", formatPhone(lead.phone)],
          ["الإيميل", lead.email],
          ["الولاية", lead.wilaya],
          ["شكون حاب يقرا", lead.who ? WHO_LABEL[lead.who] : null],
          ["دخل للـ CRM", shortDate(lead.created_at)],
          ["الشريك", partner ? `${partner.name} (${partner.code})` : lead.partner_ref],
          ["الوقت المناسب للاتصال", lead.best_call_time],
        ]} />
      </Section>

      <Section title="مشروع الدراسة">
        <Grid rows={[
          ["التخصص", lead.program],
          ["نوع البرنامج", PROGRAM_TYPE_LABEL[lead.program_type]],
          ["الجامعة / المعهد", lead.university],
          ["المستوى", lead.level ? LEVEL_LABEL[lead.level] : answers.level],
          ["المستوى (كيما كتب)", answers.level],
          ["المدة", lead.duration_months ? `${lead.duration_months} شهر` : answers.duration],
          ["الدخول (Intake)", lead.intake],
          ["الهدف", answers.goal],
          ["الميزانية", lead.budget ? BUDGET_LABEL[lead.budget] : answers.budget],
          ["الميزانية (كيما كتب)", answers.budget],
          ["IELTS / الإنجليزية", answers.ielts],
        ]} />
      </Section>

      <Section title="الوثائق">
        <Grid rows={[
          ["جواز السفر", lead.passport ? `${YESNO_LABEL[lead.passport]} — ${docStatus("passport")}` : docStatus("passport")],
          ["صورة بخلفية بيضاء", docStatus("photo")],
          ["الشهادات", docStatus("certificates")],
          ["كشف النقاط", docStatus("transcripts")],
        ]} />
        <div className="mt-3">
          <div className="mb-1 text-[11px] font-bold text-neutral-500">الملفات المرفوعة</div>
          {docs.isLoading ? (
            <p className="text-xs text-neutral-500">جاري التحميل…</p>
          ) : (docs.data ?? []).length === 0 ? (
            <p className="text-xs text-neutral-500">ما كاين حتى ملف مرفوع.</p>
          ) : (
            <table className="w-full text-xs">
              <tbody>
                {docs.data!.map((d, i) => (
                  <tr key={i} className="border-b border-neutral-100">
                    <td className="py-1 pe-3 font-semibold">{DOC_LABEL[d.kind] ?? d.kind}</td>
                    <td className="py-1 pe-3" dir="auto">{d.name}</td>
                    <td className="py-1 text-neutral-500">{d.at ? shortDate(new Date(d.at).toISOString()) : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </Section>

      {lead.bot_summary && (
        <Section title="الملخص">
          <p className="whitespace-pre-wrap text-sm leading-relaxed" dir="auto">{lead.bot_summary}</p>
        </Section>
      )}

      {details.length > 0 && (
        <Section title="الأجوبة حسب المصدر">
          {details.map(([src, data]) => (
            <div key={src} className="mb-3 break-inside-avoid last:mb-0">
              <div className="mb-1 text-xs font-bold text-brand-800">
                {SOURCE_TITLE[src] ?? src}
                {typeof data?.updated_at === "string" && <span className="font-normal text-neutral-400"> · {shortDate(data.updated_at)}</span>}
              </div>
              <Grid rows={Object.entries(data ?? {})
                .filter(([k]) => k !== "updated_at")
                .map(([k, v]) => [INTAKE_LABEL[k as keyof typeof INTAKE_LABEL] ?? k, typeof v === "object" ? JSON.stringify(v) : String(v ?? "")])} />
            </div>
          ))}
        </Section>
      )}

      {(activities ?? []).length > 0 && (
        <Section title="آخر النشاطات">
          <table className="w-full text-xs">
            <tbody>
              {activities!.slice(0, 15).map((a) => (
                <tr key={a.id} className="border-b border-neutral-100 align-top">
                  <td className="w-32 py-1 pe-3 text-neutral-500 tabular-nums">{shortDateTime(a.created_at)}</td>
                  <td className="py-1" dir="auto">{a.body}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>
      )}
    </Report>
  );
}

/* ── Whole pipeline ───────────────────────────────────── */

export function PipelineReportPage() {
  const { data: leads, isLoading, error } = useLeads();
  usePrintTitle(`A2M — تقرير العملاء — ${new Date().toISOString().slice(0, 10)}`);
  if (isLoading) return <Spinner />;
  if (error) return <ErrorBox error={error} />;
  const all = leads ?? [];
  const count = <K extends string>(get: (l: Lead) => K | null | undefined) => {
    const m = new Map<string, number>();
    for (const l of all) { const k = get(l) ?? "—"; m.set(k, (m.get(k) ?? 0) + 1); }
    return m;
  };
  const byGrade = count((l) => l.grade);
  const byStage = count((l) => l.stage);
  const bySource = count((l) => l.source);
  const byType = count((l) => l.program_type);
  const hot = all.filter((l) => l.grade === "A" && l.stage !== "lost");
  const pct = (n: number) => (all.length ? `${Math.round((n / all.length) * 100)}%` : "0%");

  return (
    <Report kicker="تقرير" title="العملاء والـ Pipeline" subtitle={`${all.length} عميل · ${shortDate(new Date().toISOString())}`} back="/">
      <div className="grid grid-cols-4 gap-3">
        {(["A", "B", "C"] as Grade[]).map((g) => (
          <Kpi key={g} label={GRADE_LABEL[g]} value={byGrade.get(g) ?? 0} hint={pct(byGrade.get(g) ?? 0)} />
        ))}
        <Kpi label="غير مصنّف" value={byGrade.get("—") ?? 0} hint={pct(byGrade.get("—") ?? 0)} />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Section title="حسب المرحلة">
          <Bars rows={STAGES.map((s) => [s.label, byStage.get(s.id as Stage) ?? 0])} total={all.length} />
        </Section>
        <Section title="حسب المصدر والنوع">
          <Bars rows={[...bySource.entries()].map(([k, n]) => [SOURCE_LABEL[k as keyof typeof SOURCE_LABEL] ?? k, n])} total={all.length} />
          <div className="mt-3" />
          <Bars rows={[...byType.entries()].map(([k, n]) => [PROGRAM_TYPE_LABEL[k as keyof typeof PROGRAM_TYPE_LABEL] ?? k, n])} total={all.length} />
        </Section>
      </div>

      <Section title={`عملاء A (${hot.length})`}>
        {hot.length === 0 ? <p className="text-sm text-neutral-500">ما كاين حتى عميل A.</p> : (
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b-2 border-brand-700 text-start text-[11px] text-neutral-500">
                <th className="py-1 pe-2 text-start">العميل</th><th className="py-1 pe-2 text-start">الهاتف</th>
                <th className="py-1 pe-2 text-start">التخصص</th><th className="py-1 pe-2 text-start">الدخول</th>
                <th className="py-1 text-start">المرحلة</th>
              </tr>
            </thead>
            <tbody>
              {hot.map((l) => (
                <tr key={l.id} className="border-b border-neutral-100 align-top">
                  <td className="py-1 pe-2 font-semibold">{l.full_name ?? "—"}</td>
                  <td className="py-1 pe-2 tabular-nums" dir="ltr" style={{ textAlign: "right" }}>{formatPhone(l.phone)}</td>
                  <td className="py-1 pe-2" dir="auto">{l.program ?? "—"}</td>
                  <td className="py-1 pe-2">{l.intake ?? "—"}</td>
                  <td className="py-1">{STAGE_LABEL[l.stage]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Section>
    </Report>
  );
}

/* ── Layout ───────────────────────────────────────────── */

function Report({ kicker, title, subtitle, badges, back, children }: {
  kicker: string; title: string; subtitle?: string; badges?: string[]; back: string; children: ReactNode;
}) {
  return (
    <div className="report">
      <style>{`@media print { @page { size: A4; margin: 12mm; } body { background: #fff !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; } }`}</style>
      <div className="mb-4 flex items-center gap-2 print:hidden">
        <Link href={back} className="inline-flex items-center gap-1 text-sm font-semibold text-neutral-500 hover:text-neutral-800">
          <ArrowRight className="size-4" /> رجوع
        </Link>
        <Btn variant="primary" className="ms-auto" onClick={() => window.print()}>
          <Download className="size-4" /> تحميل PDF
        </Btn>
      </div>
      <p className="mb-3 text-xs text-neutral-500 print:hidden">في نافذة الطباعة اختار «Save as PDF» / «Enregistrer au format PDF».</p>

      <article className="mx-auto max-w-[210mm] overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-neutral-200 print:max-w-none print:rounded-none print:shadow-none print:ring-0">
        <header className="flex items-center gap-4 bg-brand-800 px-7 py-6 text-white">
          <img src="/logo-hq.jpg" alt="Algeria2Malaysia" className="size-16 shrink-0 rounded-full bg-white object-cover ring-4 ring-white/30" />
          <div className="min-w-0 flex-1">
            <div className="text-xs font-bold uppercase tracking-wider text-white/70">Algeria2Malaysia · {kicker}</div>
            <h1 className="truncate text-2xl font-extrabold">{title}</h1>
            {subtitle && <div className="mt-0.5 text-sm text-white/80" dir="auto">{subtitle}</div>}
          </div>
          {badges && (
            <div className="flex shrink-0 flex-col items-end gap-1">
              {badges.map((b) => <span key={b} className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-bold">{b}</span>)}
            </div>
          )}
        </header>

        <div className="space-y-5 px-7 py-6">{children}</div>

        <footer className="flex items-center justify-between border-t border-neutral-200 px-7 py-3 text-[11px] text-neutral-500">
          <span>Algeria2Malaysia · algeria2malaysia.com · +60 11-1220 0603</span>
          <span>سرّي — للاستعمال الداخلي · {shortDateTime(new Date().toISOString())}</span>
        </footer>
      </article>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="break-inside-avoid">
      <h2 className="mb-2 border-b-2 border-brand-700 pb-1 text-sm font-extrabold text-brand-800">{title}</h2>
      {children}
    </section>
  );
}

function Grid({ rows }: { rows: [string, string | null | undefined][] }) {
  const shown = rows.filter(([, v]) => v !== null && v !== undefined && String(v).trim() !== "");
  if (!shown.length) return <p className="text-xs text-neutral-500">—</p>;
  return (
    <dl className="grid grid-cols-2 gap-x-6">
      {shown.map(([k, v]) => (
        <div key={k} className="flex gap-2 border-b border-neutral-100 py-1 text-xs">
          <dt className="w-28 shrink-0 text-neutral-500">{k}</dt>
          <dd className="min-w-0 break-words font-semibold" dir="auto">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function Kpi({ label, value, hint }: { label: string; value: number; hint?: string }) {
  return (
    <div className="rounded-xl bg-brand-50 px-3 py-3 text-center">
      <div className="text-2xl font-extrabold tabular-nums text-brand-900">{value}</div>
      <div className="text-xs font-bold text-brand-800">{label}</div>
      {hint && <div className="text-[11px] text-brand-700">{hint}</div>}
    </div>
  );
}

function Bars({ rows, total }: { rows: [string, number][]; total: number }) {
  return (
    <div className="space-y-1.5">
      {rows.filter(([, n]) => n > 0).map(([label, n]) => (
        <div key={label} className="flex items-center gap-2 text-xs">
          <span className="w-32 shrink-0 truncate">{label}</span>
          <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-neutral-100">
            <span className="block h-full rounded-full bg-brand-600" style={{ width: `${total ? (n / total) * 100 : 0}%` }} />
          </span>
          <span className="w-8 shrink-0 text-end font-bold tabular-nums">{n}</span>
        </div>
      ))}
    </div>
  );
}
