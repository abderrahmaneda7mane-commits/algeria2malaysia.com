import { useMemo, useState } from "react";
import { Link, useLocation } from "wouter";
import { Download, Search } from "lucide-react";
import { useLeads } from "../lib/api";
import { formatPhone } from "../lib/phone";
import type { AdVideo, Grade, Lead, Stage } from "../lib/types";
import {
  BUDGET_LABEL, GRADE_LABEL, LEVEL_LABEL, SOURCE_FILTER_LABEL, STAGE_LABEL, VIDEO_LABEL, WHO_LABEL, YESNO_LABEL,
  sourceKey, sourceLabel,
} from "../lib/types";
import { Btn, Card, ErrorBox, GradeBadge, SelectInput, Spinner, StageBadge, TextInput, displayName, optionsOf, shortDate } from "../components/ui";
import { FollowUp } from "../components/LeadCard";

export default function LeadsPage() {
  const { data: leads, isLoading, error } = useLeads();
  const [, navigate] = useLocation();
  const [q, setQ] = useState("");
  const [grade, setGrade] = useState<Grade | null>(null);
  const [stage, setStage] = useState<Stage | null>(null);
  const [video, setVideo] = useState<AdVideo | null>(null);
  const [source, setSource] = useState<string | null>(null);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    // "0555 12…", "+213 555…" and "555…" should all find 213555…
    const digits = q.replace(/\D/g, "").replace(/^(00)?213/, "").replace(/^0/, "");
    return (leads ?? []).filter((l) => {
      if (grade && l.grade !== grade) return false;
      if (stage && l.stage !== stage) return false;
      if (video && l.ad_video !== video) return false;
      if (source && sourceKey(l) !== source) return false;
      if (!needle) return true;
      return (
        (l.full_name ?? "").toLowerCase().includes(needle) ||
        (l.email ?? "").toLowerCase().includes(needle) ||
        (l.wilaya ?? "").toLowerCase().includes(needle) ||
        (l.program ?? "").toLowerCase().includes(needle) ||
        (digits.length >= 3 && (l.phone ?? "").includes(digits))
      );
    });
  }, [leads, q, grade, stage, video, source]);

  if (isLoading) return <Spinner />;
  if (error) return <ErrorBox error={error} />;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="me-auto text-xl font-extrabold">العملاء <span className="text-base font-semibold text-neutral-400 tabular-nums">({rows.length})</span></h1>
        <Btn onClick={() => exportCsv(rows)} disabled={rows.length === 0}>
          <Download className="size-4" /> تصدير Excel
        </Btn>
        <Link href="/report" className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-brand-700 px-3 py-2 text-sm font-semibold text-white hover:bg-brand-800">
          <Download className="size-4" /> تقرير PDF
        </Link>
      </div>

      <Card className="grid grid-cols-2 gap-2 p-3 md:grid-cols-5">
        <div className="relative col-span-2 md:col-span-1">
          <Search className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-neutral-400" />
          <TextInput placeholder="بحث: اسم، هاتف، ولاية…" value={q} onChange={(e) => setQ(e.target.value)} className="pe-9" />
        </div>
        <SelectInput value={grade} onChange={setGrade} options={optionsOf(GRADE_LABEL)} placeholder="كل التصنيفات" />
        <SelectInput value={stage} onChange={setStage} options={optionsOf(STAGE_LABEL)} placeholder="كل المراحل" />
        <SelectInput value={video} onChange={setVideo} options={optionsOf(VIDEO_LABEL)} placeholder="كل الفيديوهات" />
        <SelectInput value={source} onChange={setSource} options={optionsOf(SOURCE_FILTER_LABEL)} placeholder="كل المصادر" />
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-sm">
            <thead className="bg-neutral-50 text-xs text-neutral-500">
              <tr>
                <Th>العميل</Th><Th>الهاتف</Th><Th>التصنيف</Th><Th>المرحلة</Th><Th>التخصص</Th>
                <Th>الفيديو / المصدر</Th><Th>الولاية</Th><Th>المتابعة</Th><Th>تاريخ الدخول</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {rows.map((l) => (
                <tr
                  key={l.id}
                  onClick={() => navigate(`/leads/${l.id}`)}
                  onKeyDown={(e) => { if (e.key === "Enter") navigate(`/leads/${l.id}`); }}
                  tabIndex={0}
                  className="cursor-pointer hover:bg-brand-50/50 focus:bg-brand-50/50 focus:outline-none"
                >
                  <td className="px-3 py-2.5">
                    <div className="font-semibold">{displayName(l)}</div>
                    {l.who && <div className="text-xs text-neutral-500">{WHO_LABEL[l.who]}</div>}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-end text-xs tabular-nums" dir="ltr">{formatPhone(l.phone)}</td>
                  <td className="px-3 py-2.5"><GradeBadge grade={l.grade} /></td>
                  <td className="whitespace-nowrap px-3 py-2.5"><StageBadge stage={l.stage} /></td>
                  <td className="px-3 py-2.5 text-xs">{l.program || "—"}</td>
                  <td className="px-3 py-2.5 text-xs">
                    {l.ad_video ? VIDEO_LABEL[l.ad_video] : "—"}
                    <div className="text-neutral-400">{sourceLabel(sourceKey(l))}</div>
                  </td>
                  <td className="px-3 py-2.5 text-xs">{l.wilaya || "—"}</td>
                  <td className="px-3 py-2.5"><FollowUp date={l.next_follow_up} /></td>
                  <td className="px-3 py-2.5 text-xs text-neutral-500">{shortDate(l.created_at)}</td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr><td colSpan={9} className="py-12 text-center text-neutral-500">ما كاين حتى عميل بهذي الفلاتر.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

function Th({ children }: { children: React.ReactNode }) {
  return <th className="px-3 py-2 text-start font-semibold">{children}</th>;
}

function exportCsv(rows: Lead[]) {
  const cols: [string, (l: Lead) => string][] = [
    ["الاسم", (l) => l.full_name ?? ""],
    ["الهاتف", (l) => (l.phone ? `+${l.phone}` : "")],
    ["الإيميل", (l) => l.email ?? ""],
    ["التصنيف", (l) => l.grade ?? ""],
    ["المرحلة", (l) => STAGE_LABEL[l.stage]],
    ["شكون يقرا", (l) => (l.who ? WHO_LABEL[l.who] : "")],
    ["المستوى", (l) => (l.level ? LEVEL_LABEL[l.level] : "")],
    ["الميزانية", (l) => (l.budget ? BUDGET_LABEL[l.budget] : "")],
    ["الجواز", (l) => (l.passport ? YESNO_LABEL[l.passport] : "")],
    ["التخصص", (l) => l.program ?? ""],
    ["الجامعة", (l) => l.university ?? ""],
    ["الولاية", (l) => l.wilaya ?? ""],
    ["الفيديو", (l) => (l.ad_video ? VIDEO_LABEL[l.ad_video] : "")],
    ["المصدر", (l) => sourceLabel(sourceKey(l))],
    ["وقت الاتصال", (l) => l.best_call_time ?? ""],
    ["المتابعة القادمة", (l) => l.next_follow_up ?? ""],
    ["تاريخ الدخول", (l) => l.created_at.slice(0, 10)],
  ];
  // Quote every cell; neutralise values Excel would run as formulas
  const esc = (v: string) => `"${(/^[=+\-@]/.test(v) && !/^\+\d/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;
  const csv = [cols.map(([h]) => esc(h)).join(","), ...rows.map((l) => cols.map(([, f]) => esc(f(l))).join(","))].join("\r\n");
  const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `algeria2malaysia-leads-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
