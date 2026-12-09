import { useState } from "react";
import { Smartphone, Monitor } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CommissionStatus, ProgramType, Stage } from "../lib/types";
import { timeAgo } from "./ui";

/** Shape returned by the partner_portal() database function */
export interface PortalLead {
  name: string;
  program: string | null;
  program_type: ProgramType;
  stage: Stage;
  created_at: string;
  commission_status: CommissionStatus | null;
  commission_eur: number | null;
}

export interface PortalClicks {
  total: number;
  people: number;
  last7: number;
  daily: { day: string; n: number }[] | null;
  sources: { source: string; n: number }[];
  recent: { at: string; source: string | null; device: string | null }[];
}

export interface PortalData {
  name: string;
  code: string;
  since?: string;
  leads: PortalLead[];
  rules: { label: string; amount_eur: number }[];
  clicks?: PortalClicks;
}

export const SOURCE_NAME: Record<string, string> = {
  instagram: "Instagram",
  tiktok: "TikTok",
  facebook: "Facebook",
  snapchat: "Snapchat",
  whatsapp: "WhatsApp",
  telegram: "Telegram",
  x: "X",
  youtube: "YouTube",
  direct: "رابط منسوخ / بلا منصة",
  other: "مواقع أخرى",
};

const ENROLLED: Stage[] = ["deposit", "visa", "arrived"];

const AR_DAY = new Intl.DateTimeFormat("ar-DZ-u-nu-latn", { day: "numeric", month: "short" });
const dayLabel = (iso: string) => AR_DAY.format(new Date(`${iso}T12:00:00`));

export default function PartnerAnalytics({ data, compact }: { data: PortalData; compact?: boolean }) {
  const clicks = data.clicks ?? { total: 0, people: 0, last7: 0, daily: [], sources: [], recent: [] };
  const leads = data.leads.length;
  const enrolled = data.leads.filter((l) => ENROLLED.includes(l.stage)).length;
  const arrived = data.leads.filter((l) => l.stage === "arrived").length;

  return (
    <div className="space-y-4">
      <Funnel
        steps={[
          { label: "فتحوا الرابط", hint: "كل ضغطة على الرابط تاعك", value: clicks.total },
          { label: "أشخاص مختلفين", hint: "نفس الشخص يتحسب مرة وحدة", value: clicks.people },
          { label: "تواصلوا معانا", hint: "بعثوا رسالة في الواتساب", value: leads },
          { label: "سجّلوا", hint: "دفعوا العربون", value: enrolled },
          { label: "وصلوا لماليزيا 🎓", hint: "العمولة تولي مستحقة", value: arrived },
        ]}
      />
      <Insights clicks={clicks} leads={leads} />
      <div className={cn("grid gap-4", !compact && "lg:grid-cols-5")}>
        <div className={cn(!compact && "lg:col-span-3")}><DailyChart daily={clicks.daily ?? []} last7={clicks.last7} /></div>
        <div className={cn("space-y-4", !compact && "lg:col-span-2")}>
          <Sources sources={clicks.sources} total={clicks.total} />
          <Recent recent={clicks.recent} />
        </div>
      </div>
    </div>
  );
}

function Panel({ title, aside, children }: { title: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-neutral-200">
      <div className="mb-3 flex items-baseline gap-2">
        <h2 className="text-sm font-bold text-neutral-900">{title}</h2>
        {aside && <div className="ms-auto text-xs text-neutral-500">{aside}</div>}
      </div>
      {children}
    </section>
  );
}

function Funnel({ steps }: { steps: { label: string; hint: string; value: number }[] }) {
  const max = Math.max(1, ...steps.map((s) => s.value));
  return (
    <Panel title="الطريق من الرابط حتى ماليزيا">
      <ol className="space-y-2.5">
        {steps.map((s, i) => {
          const prev = i > 0 ? steps[i - 1].value : 0;
          const rate = i > 0 && prev > 0 ? Math.min(100, Math.round((s.value / prev) * 100)) : null;
          return (
            <li key={s.label}>
              <div className="flex items-baseline gap-2 text-sm">
                <span className="font-semibold text-neutral-800">{s.label}</span>
                <span className="hidden text-[11px] text-neutral-400 sm:inline">{s.hint}</span>
                <span className="ms-auto text-base font-extrabold tabular-nums text-neutral-900">{s.value}</span>
              </div>
              <div className="mt-1 flex items-center gap-2">
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-neutral-100">
                  <div
                    className="h-full rounded-full bg-brand-600 transition-[width] duration-700"
                    style={{ width: `${s.value === 0 ? 0 : Math.max(3, (s.value / max) * 100)}%`, opacity: 1 - i * 0.12 }}
                  />
                </div>
                <span className="w-10 text-end text-[11px] tabular-nums text-neutral-500">{rate === null ? "" : `${rate}%`}</span>
              </div>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-[11px] text-neutral-400">النسبة على اليسار = شحال من المرحلة اللي قبلها وصلوا لهذي.</p>
    </Panel>
  );
}

function Insights({ clicks, leads }: { clicks: PortalClicks; leads: number }) {
  const tips: string[] = [];
  const top = clicks.sources[0];
  if (top && clicks.total >= 5) {
    tips.push(`أكثر ناس يجيو من ${SOURCE_NAME[top.source] ?? top.source} (${Math.round((top.n / clicks.total) * 100)}%) — ركّز عليها.`);
  }
  if (clicks.people >= 20 && leads > 0) {
    const per100 = Math.round((leads / clicks.people) * 100);
    if (per100 >= 1) tips.push(`من كل 100 شخص يفتحو الرابط، حوالي ${per100} يبعثولنا في الواتساب.`);
  }
  const best = (clicks.daily ?? []).reduce<{ day: string; n: number } | null>((b, d) => (d.n > (b?.n ?? 0) ? d : b), null);
  if (best && best.n >= 3) tips.push(`أحسن يوم كان ${dayLabel(best.day)} بـ ${best.n} ضغطة — شوف واش نشرت ذاك النهار وعاودو.`);
  if (clicks.total === 0) tips.push("مازال حتى واحد ما فتح الرابط. حطو في البايو، وفي ستوري مع ملصق «رابط».");
  if (tips.length === 0) return null;
  return (
    <div className="rounded-2xl bg-brand-50 p-4 ring-1 ring-brand-100">
      <div className="text-xs font-bold text-brand-800">💡 نصائح من الأرقام تاعك</div>
      <ul className="mt-1.5 space-y-1 text-sm text-brand-900">
        {tips.map((t) => <li key={t}>• {t}</li>)}
      </ul>
    </div>
  );
}

function DailyChart({ daily, last7 }: { daily: { day: string; n: number }[]; last7: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...daily.map((d) => d.n));
  const total = daily.reduce((s, d) => s + d.n, 0);
  const h = hover !== null ? daily[hover] : null;
  return (
    <Panel title="الضغطات — آخر 30 يوم" aside={<>آخر 7 أيام: <b className="tabular-nums text-neutral-800">{last7}</b></>}>
      <div className="relative">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-5 text-center text-xs text-neutral-600" aria-live="polite">
          {h ? <><b className="tabular-nums text-neutral-900">{h.n}</b> ضغطة · {dayLabel(h.day)}</> : <span className="text-neutral-400">مرّر على يوم باش تشوف الرقم</span>}
        </div>
        <div
          dir="ltr"
          className="mt-6 flex h-36 items-end gap-[2px] border-b border-neutral-200"
          role="img"
          aria-label={`${total} ضغطة في آخر 30 يوم، أعلى يوم ${max}`}
          onMouseLeave={() => setHover(null)}
        >
          {daily.map((d, i) => (
            <button
              key={d.day}
              type="button"
              className="group flex h-full flex-1 items-end focus:outline-none"
              onMouseEnter={() => setHover(i)}
              onFocus={() => setHover(i)}
              onClick={() => setHover(i)}
              aria-label={`${dayLabel(d.day)}: ${d.n}`}
            >
              <span
                className={cn(
                  "block w-full rounded-t-[4px] transition-colors",
                  d.n === 0 ? "bg-neutral-100" : hover === i ? "bg-brand-800" : "bg-brand-600",
                )}
                style={{ height: d.n === 0 ? 2 : `${Math.max(4, (d.n / max) * 100)}%` }}
              />
            </button>
          ))}
        </div>
        {daily.length > 0 && (
          <div dir="ltr" className="mt-1 flex justify-between text-[10px] text-neutral-400">
            <span>{dayLabel(daily[0].day)}</span>
            <span>{dayLabel(daily[Math.floor(daily.length / 2)].day)}</span>
            <span>اليوم</span>
          </div>
        )}
      </div>
    </Panel>
  );
}

function Sources({ sources, total }: { sources: { source: string; n: number }[]; total: number }) {
  return (
    <Panel title="منين يجيو">
      {sources.length === 0 ? (
        <p className="py-4 text-center text-xs text-neutral-400">تبان هنا كي الناس يبداو يفتحو الرابط.</p>
      ) : (
        <ul className="space-y-2">
          {sources.slice(0, 6).map((s) => {
            const pct = total ? Math.round((s.n / total) * 100) : 0;
            return (
              <li key={s.source}>
                <div className="flex items-baseline text-sm">
                  <span className="font-semibold text-neutral-800">{SOURCE_NAME[s.source] ?? s.source}</span>
                  <span className="ms-auto tabular-nums text-neutral-900"><b>{s.n}</b> <span className="text-xs text-neutral-500">({pct}%)</span></span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-neutral-100">
                  <div className="h-full rounded-full bg-brand-600" style={{ width: `${Math.max(2, pct)}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}

function Recent({ recent }: { recent: PortalClicks["recent"] }) {
  if (recent.length === 0) return null;
  return (
    <Panel title="آخر النشاط" aside={<span className="inline-flex items-center gap-1"><span className="size-1.5 animate-pulse rounded-full bg-green-500" /> يتحدّث كل دقيقة</span>}>
      <ul className="space-y-2 text-sm">
        {recent.map((r, i) => (
          <li key={i} className="flex items-center gap-2">
            {r.device === "desktop"
              ? <Monitor className="size-3.5 shrink-0 text-neutral-400" aria-label="كمبيوتر" />
              : <Smartphone className="size-3.5 shrink-0 text-neutral-400" aria-label="هاتف" />}
            <span className="text-neutral-700">شخص فتح الرابط{r.source && r.source !== "direct" && r.source !== "other" ? ` من ${SOURCE_NAME[r.source]}` : ""}</span>
            <span className="ms-auto shrink-0 text-xs text-neutral-400">{timeAgo(r.at)}</span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
