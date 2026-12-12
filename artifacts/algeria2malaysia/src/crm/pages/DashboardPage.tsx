import { useMemo, useState } from "react";
import { Link } from "wouter";
import { Flame, PhoneCall } from "lucide-react";
import { useLeads } from "../lib/api";
import { waLink } from "../lib/phone";
import type { AdVideo, Lead } from "../lib/types";
import { SOURCE_FILTER_LABEL, VIDEO_LABEL, sourceKey, sourceLabel } from "../lib/types";
import { Card, ErrorBox, GradeBadge, Spinner, StageBadge, addDaysISO, displayName, todayISO } from "../components/ui";
import { FollowUp, WhatsAppIcon } from "../components/LeadCard";
import ImportLeadsCard from "../components/ImportLeadsCard";

type Range = "7" | "30" | "all";
const CLOSED = new Set(["lost", "arrived"]);
const PAID = new Set(["deposit", "visa", "arrived"]);

function localDay(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function DashboardPage() {
  const { data: leads, isLoading, error } = useLeads();
  const [range, setRange] = useState<Range>("7");

  const view = useMemo(() => {
    const all = leads ?? [];
    const today = todayISO();
    const since = range === "all" ? "" : addDaysISO(-(Number(range) - 1));
    const inRange = since ? all.filter((l) => localDay(l.created_at) >= since) : all;

    const due = all
      .filter((l) => l.next_follow_up && l.next_follow_up <= today && !CLOSED.has(l.stage))
      .sort((a, b) => (a.next_follow_up! < b.next_follow_up! ? -1 : 1));
    const hot = all.filter((l) => l.grade === "A" && l.stage === "new");

    return {
      today: all.filter((l) => localDay(l.created_at) === today).length,
      total: inRange.length,
      a: inRange.filter((l) => l.grade === "A").length,
      paid: inRange.filter((l) => PAID.has(l.stage)).length,
      unclassified: inRange.filter((l) => !l.grade).length,
      due,
      hot,
      byVideo: breakdown(inRange, (l) => l.ad_video, [...(Object.keys(VIDEO_LABEL) as AdVideo[])], (k) => (k ? VIDEO_LABEL[k as AdVideo] : "غير معروف")),
      bySource: breakdown(inRange, sourceKey, Object.keys(SOURCE_FILTER_LABEL), (k) => (k ? sourceLabel(k) : "—")),
    };
  }, [leads, range]);

  if (isLoading) return <Spinner />;
  if (error) return <ErrorBox error={error} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-extrabold">لوحة القيادة</h1>
        <div className="inline-flex rounded-lg bg-white p-1 ring-1 ring-neutral-200" role="tablist" aria-label="الفترة">
          {([["7", "آخر 7 أيام"], ["30", "آخر 30 يوم"], ["all", "الكل"]] as [Range, string][]).map(([id, label]) => (
            <button
              key={id}
              role="tab"
              aria-selected={range === id}
              onClick={() => setRange(id)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold ${range === id ? "bg-brand-700 text-white" : "text-neutral-600 hover:bg-neutral-100"}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <ImportLeadsCard />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="عملاء جدد اليوم" value={view.today} />
        <Stat label="عملاء في الفترة" value={view.total} hint={view.unclassified ? `${view.unclassified} غير مصنّف` : undefined} />
        <Stat label="عملاء A في الفترة" value={view.a} hint={view.total ? `${Math.round((view.a / view.total) * 100)}% من العملاء` : undefined} />
        <Stat label="دفعوا العربون فما فوق" value={view.paid} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <LeadList
          title="عملاء A ما تعيطلهمش بعد"
          icon={<Flame className="size-4 text-brand-700" />}
          empty="ما كاين حتى عميل A في الانتظار 👌"
          leads={view.hot}
        />
        <LeadList
          title="متابعات اليوم والمتأخرة"
          icon={<PhoneCall className="size-4 text-gold-700" />}
          empty="ما كاين حتى متابعة اليوم."
          leads={view.due}
          showFollowUp
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Breakdown title="حسب فيديو الإعلان" firstCol="الفيديو" rows={view.byVideo} />
        <Breakdown title="حسب المصدر" firstCol="المصدر" rows={view.bySource.filter((r) => r.total > 0)} />
      </div>
    </div>
  );
}

function Stat({ label, value, hint }: { label: string; value: number; hint?: string }) {
  return (
    <Card className="p-4">
      <div className="text-xs font-semibold text-neutral-500">{label}</div>
      <div className="mt-1 text-3xl font-extrabold tabular-nums text-neutral-900">{value}</div>
      {hint && <div className="mt-1 text-xs text-neutral-500">{hint}</div>}
    </Card>
  );
}

function LeadList({ title, icon, empty, leads, showFollowUp }: {
  title: string; icon: React.ReactNode; empty: string; leads: Lead[]; showFollowUp?: boolean;
}) {
  return (
    <Card>
      <div className="flex items-center gap-2 border-b border-neutral-100 px-4 py-3">
        {icon}
        <h2 className="text-sm font-bold">{title}</h2>
        <span className="ms-auto rounded-full bg-neutral-100 px-2 py-0.5 text-xs font-bold tabular-nums">{leads.length}</span>
      </div>
      {leads.length === 0 ? (
        <p className="px-4 py-8 text-center text-sm text-neutral-500">{empty}</p>
      ) : (
        <ul className="max-h-80 divide-y divide-neutral-100 overflow-y-auto">
          {leads.slice(0, 50).map((l) => {
            const wa = waLink(l.phone);
            return (
              <li key={l.id} className="flex items-center gap-3 px-4 py-2.5">
                <GradeBadge grade={l.grade} />
                <Link href={`/leads/${l.id}`} className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold">{displayName(l)}</div>
                  <div className="truncate text-xs text-neutral-500">
                    {[l.program, l.wilaya, l.best_call_time].filter(Boolean).join(" · ") || "—"}
                  </div>
                </Link>
                {showFollowUp ? <FollowUp date={l.next_follow_up} /> : <StageBadge stage={l.stage} />}
                {wa && (
                  <a href={wa} target="_blank" rel="noopener noreferrer" className="rounded-md p-1.5 text-[#1ebe5a] hover:bg-green-50" aria-label="واتساب">
                    <WhatsAppIcon className="size-4" />
                  </a>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

interface Row { key: string; label: string; total: number; a: number; b: number; c: number; paid: number }

function breakdown(
  leads: Lead[], keyOf: (l: Lead) => string | null, order: string[], labelOf: (k: string | null) => string,
): Row[] {
  const map = new Map<string, Row>();
  for (const k of order) map.set(k, { key: k, label: labelOf(k), total: 0, a: 0, b: 0, c: 0, paid: 0 });
  for (const l of leads) {
    const k = keyOf(l) ?? "__none";
    if (!map.has(k)) map.set(k, { key: k, label: labelOf(k === "__none" ? null : k), total: 0, a: 0, b: 0, c: 0, paid: 0 });
    const r = map.get(k)!;
    r.total++;
    if (l.grade === "A") r.a++;
    if (l.grade === "B") r.b++;
    if (l.grade === "C") r.c++;
    if (PAID.has(l.stage)) r.paid++;
  }
  return [...map.values()].filter((r) => r.total > 0 || order.includes(r.key));
}

function Breakdown({ title, firstCol, rows }: { title: string; firstCol: string; rows: Row[] }) {
  return (
    <Card className="overflow-hidden">
      <h2 className="border-b border-neutral-100 px-4 py-3 text-sm font-bold">{title}</h2>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 text-xs text-neutral-500">
            <tr>
              <th className="px-4 py-2 text-start font-semibold">{firstCol}</th>
              <th className="px-2 py-2 text-center font-semibold">المجموع</th>
              <th className="px-2 py-2 text-center font-semibold">A</th>
              <th className="px-2 py-2 text-center font-semibold">B</th>
              <th className="px-2 py-2 text-center font-semibold">C</th>
              <th className="px-4 py-2 text-start font-semibold">نسبة A</th>
              <th className="px-2 py-2 text-center font-semibold">دفعوا</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100 tabular-nums">
            {rows.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-6 text-center text-xs text-neutral-500">ما كاين حتى عميل في هذي الفترة.</td></tr>
            )}
            {rows.map((r) => {
              const pct = r.total ? Math.round((r.a / r.total) * 100) : 0;
              return (
                <tr key={r.key}>
                  <td className="px-4 py-2 font-semibold">{r.label}</td>
                  <td className="px-2 py-2 text-center">{r.total}</td>
                  <td className="px-2 py-2 text-center font-bold text-brand-800">{r.a}</td>
                  <td className="px-2 py-2 text-center">{r.b}</td>
                  <td className="px-2 py-2 text-center text-neutral-500">{r.c}</td>
                  <td className="px-4 py-2">
                    <div className="flex items-center gap-2" title={`${pct}% من عملاء هذا المصدر صنفهم A`}>
                      <div className="h-1.5 w-20 overflow-hidden rounded-full bg-neutral-100">
                        <div className="h-full rounded-full bg-brand-600" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="text-xs text-neutral-600">{pct}%</span>
                    </div>
                  </td>
                  <td className="px-2 py-2 text-center">{r.paid}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
