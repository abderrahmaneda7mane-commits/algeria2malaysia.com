import { useMemo, useState } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { AnimatePresence, motion } from "framer-motion";
import { Download, LayoutGrid, Rows3, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLeads } from "../lib/api";
import { formatPhone } from "../lib/phone";
import { byPriority, leadTriage } from "../lib/priority";
import type { Lead, Stage } from "../lib/types";
import {
  BUDGET_LABEL, LEVEL_LABEL, SOURCE_FILTER_LABEL, STAGE_LABEL, VIDEO_LABEL, WHO_LABEL, YESNO_LABEL,
  sourceKey, sourceLabel,
} from "../lib/types";
import { Btn, Card, ErrorBox, SelectInput, Spinner, StageBadge, TextInput, displayName, optionsOf, shortDate } from "../components/ui";
import { FollowUp } from "../components/LeadCard";
import { GradeTabs, PriorityCard, ScoreRing, type GradeTab } from "../components/Priority";

type View = "cards" | "table";
const VIEW_KEY = "crm-leads-view";
const PAGE = 60;

export default function LeadsPage() {
  const { data: leads, isLoading, error } = useLeads();
  const [, navigate] = useLocation();
  const search = useSearch();
  const [q, setQ] = useState("");
  const [tab, setTab] = useState<GradeTab>(() => {
    const g = new URLSearchParams(search).get("grade");
    return g === "A" || g === "B" || g === "C" || g === "none" ? g : "all";
  });
  const [stage, setStage] = useState<Stage | null>(null);
  const [source, setSource] = useState<string | null>(null);
  const [limit, setLimit] = useState(PAGE);
  const [view, setViewState] = useState<View>(() => {
    try { return localStorage.getItem(VIEW_KEY) === "table" ? "table" : "cards"; } catch { return "cards"; }
  });
  const setView = (v: View) => { setViewState(v); try { localStorage.setItem(VIEW_KEY, v); } catch { /* ignore */ } };

  // Search + stage + source first, so the tab counts follow the other filters
  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    // "0555 12…", "+213 555…" and "555…" should all find 213555…
    const digits = q.replace(/\D/g, "").replace(/^(00)?213/, "").replace(/^0/, "");
    return (leads ?? []).filter((l) => {
      if (stage && l.stage !== stage) return false;
      if (source && sourceKey(l) !== source) return false;
      if (!needle) return true;
      return (
        (l.full_name ?? "").toLowerCase().includes(needle) ||
        (l.email ?? "").toLowerCase().includes(needle) ||
        (l.wilaya ?? "").toLowerCase().includes(needle) ||
        (l.program ?? "").toLowerCase().includes(needle) ||
        leadTriage(l).summary.toLowerCase().includes(needle) ||
        (digits.length >= 3 && (l.phone ?? "").includes(digits))
      );
    });
  }, [leads, q, stage, source]);

  const counts = useMemo(() => {
    const c: Record<GradeTab, number> = { all: filtered.length, A: 0, B: 0, C: 0, none: 0 };
    for (const l of filtered) c[l.grade ?? "none"]++;
    return c;
  }, [filtered]);

  const rows = useMemo(
    () => filtered.filter((l) => tab === "all" || (l.grade ?? "none") === tab).sort(byPriority),
    [filtered, tab],
  );

  if (isLoading) return <Spinner />;
  if (error) return <ErrorBox error={error} />;

  function pickTab(t: GradeTab) {
    setTab(t);
    setLimit(PAGE);
    navigate(t === "all" ? "/leads" : `/leads?grade=${t}`, { replace: true });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-2">
        <div className="me-auto">
          <h1 className="text-2xl font-black tracking-tight">العملاء</h1>
          <p className="text-sm text-neutral-500">مرتّبين حسب الأولوية: الأهم في الأعلى.</p>
        </div>
        <div className="inline-flex rounded-xl bg-white p-1 ring-1 ring-neutral-200" role="group" aria-label="طريقة العرض">
          <button onClick={() => setView("cards")} aria-pressed={view === "cards"} title="بطاقات"
            className={cn("rounded-lg p-2", view === "cards" ? "bg-neutral-900 text-white" : "text-neutral-500 hover:bg-neutral-100")}>
            <LayoutGrid className="size-4" />
          </button>
          <button onClick={() => setView("table")} aria-pressed={view === "table"} title="جدول"
            className={cn("rounded-lg p-2", view === "table" ? "bg-neutral-900 text-white" : "text-neutral-500 hover:bg-neutral-100")}>
            <Rows3 className="size-4" />
          </button>
        </div>
        <Btn onClick={() => exportCsv(rows)} disabled={rows.length === 0}>
          <Download className="size-4" /> Excel
        </Btn>
        <Link href="/report" className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-brand-700 px-3 py-2 text-sm font-semibold text-white hover:bg-brand-800">
          <Download className="size-4" /> PDF
        </Link>
      </div>

      <GradeTabs value={tab} onChange={pickTab} counts={counts} />

      <Card className="grid grid-cols-2 gap-2 rounded-2xl p-3 md:grid-cols-4">
        <div className="relative col-span-2">
          <Search className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-neutral-400" />
          <TextInput placeholder="بحث: اسم، هاتف، تخصص، كلمة من الملخص…" value={q} onChange={(e) => { setQ(e.target.value); setLimit(PAGE); }} className="pe-9" />
        </div>
        <SelectInput value={stage} onChange={setStage} options={optionsOf(STAGE_LABEL)} placeholder="كل المراحل" />
        <SelectInput value={source} onChange={setSource} options={optionsOf(SOURCE_FILTER_LABEL)} placeholder="كل المصادر" />
      </Card>

      {rows.length === 0 ? (
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-2xl border border-dashed border-neutral-300 bg-white py-14 text-center text-neutral-500">
          ما كاين حتى عميل بهذي الفلاتر.
        </motion.p>
      ) : view === "cards" ? (
        <>
          <motion.div layout className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            <AnimatePresence mode="popLayout" initial={false}>
              {rows.slice(0, limit).map((l, i) => <PriorityCard key={l.id} lead={l} index={i} />)}
            </AnimatePresence>
          </motion.div>
          {rows.length > limit && (
            <div className="flex justify-center">
              <Btn onClick={() => setLimit((n) => n + PAGE)}>عرض المزيد ({rows.length - limit})</Btn>
            </div>
          )}
        </>
      ) : (
        <LeadsTable rows={rows} onOpen={(id) => navigate(`/leads/${id}`)} />
      )}
    </div>
  );
}

function LeadsTable({ rows, onOpen }: { rows: Lead[]; onOpen: (id: string) => void }) {
  return (
    <Card className="overflow-hidden rounded-2xl">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[920px] text-sm">
          <thead className="bg-neutral-50 text-xs text-neutral-500">
            <tr>
              <Th>الأولوية</Th><Th>العميل</Th><Th>واش يحب (الملخص)</Th><Th>المرحلة</Th>
              <Th>الفيديو / المصدر</Th><Th>المتابعة</Th><Th>تاريخ الدخول</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {rows.map((l) => {
              const t = leadTriage(l);
              return (
                <tr
                  key={l.id}
                  onClick={() => onOpen(l.id)}
                  onKeyDown={(e) => { if (e.key === "Enter") onOpen(l.id); }}
                  tabIndex={0}
                  className="cursor-pointer transition-colors hover:bg-brand-50/50 focus:bg-brand-50/50 focus:outline-none"
                >
                  <td className="px-3 py-2.5"><ScoreRing grade={t.grade} score={t.score} size={38} /></td>
                  <td className="px-3 py-2.5">
                    <div className="font-semibold">{displayName(l)}</div>
                    <div className="text-xs text-neutral-500 tabular-nums" dir="ltr" style={{ textAlign: "right" }}>
                      {l.full_name ? formatPhone(l.phone) : l.who ? WHO_LABEL[l.who] : ""}
                    </div>
                  </td>
                  <td className="max-w-md px-3 py-2.5 text-xs text-neutral-700"><span className="line-clamp-2" dir="auto">{t.summary || l.program || "—"}</span></td>
                  <td className="whitespace-nowrap px-3 py-2.5"><StageBadge stage={l.stage} /></td>
                  <td className="px-3 py-2.5 text-xs">
                    {l.ad_video ? VIDEO_LABEL[l.ad_video] : "—"}
                    <div className="text-neutral-400">{sourceLabel(sourceKey(l))}</div>
                  </td>
                  <td className="px-3 py-2.5"><FollowUp date={l.next_follow_up} /></td>
                  <td className="px-3 py-2.5 text-xs text-neutral-500">{shortDate(l.created_at)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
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
    ["الأولوية", (l) => String(leadTriage(l).score)],
    ["الملخص", (l) => leadTriage(l).summary],
    ["الخطوة التالية", (l) => leadTriage(l).next],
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
