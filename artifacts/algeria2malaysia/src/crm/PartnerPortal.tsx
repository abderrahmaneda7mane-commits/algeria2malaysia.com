import { useEffect, useState } from "react";
import { BadgeCheck, Copy, Loader2, Share2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";
import type { CommissionStatus, Stage } from "./lib/types";
import { COMMISSION_STATUS_LABEL, PROGRAM_TYPE_LABEL, euro, partnerLink } from "./lib/types";
import { shortDate } from "./components/ui";
import { WhatsAppIcon } from "./components/LeadCard";
import PartnerAnalytics, { type PortalData, type PortalLead } from "./components/PartnerAnalytics";

// What a partner sees: a simpler path than the team's pipeline
const STEPS: { label: string; stages: Stage[] }[] = [
  { label: "تواصل", stages: ["new", "contacted"] },
  { label: "الملف", stages: ["file"] },
  { label: "العربون", stages: ["deposit"] },
  { label: "الفيزا", stages: ["visa"] },
  { label: "وصل 🎓", stages: ["arrived"] },
];

export default function PartnerPortal({ token }: { token: string }) {
  const [data, setData] = useState<PortalData | null>(null);
  const [state, setState] = useState<"loading" | "ok" | "missing" | "error">("loading");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    document.title = "صفحة الشريك — Algeria2Malaysia";
    document.documentElement.dir = "rtl";
    let robots = document.querySelector('meta[name="robots"]');
    if (!robots) {
      robots = document.createElement("meta");
      robots.setAttribute("name", "robots");
      document.head.appendChild(robots);
    }
    robots.setAttribute("content", "noindex, nofollow");

    if (!supabase) { setState("error"); return; }
    const db = supabase;
    let first = true;
    const load = () => db.rpc("partner_portal", { p_token: token }).then(({ data, error }) => {
      if (error) { if (first) setState("error"); return; }
      first = false;
      if (!data) { setState("missing"); return; }
      setData(data as PortalData);
      setState("ok");
    });
    load();
    // Keep the numbers live while the page is open
    const t = window.setInterval(() => { if (!document.hidden) load(); }, 60_000);
    return () => window.clearInterval(t);
  }, [token]);

  if (state === "loading") {
    return <Screen><Loader2 className="mx-auto size-6 animate-spin text-brand-700" /></Screen>;
  }
  if (state !== "ok" || !data) {
    return (
      <Screen>
        <p className="font-bold">{state === "missing" ? "هذا الرابط ما يخدمش." : "صار مشكل، عاود جرب بعد شوية."}</p>
        <p className="mt-1 text-sm text-neutral-500">تواصل مع فريق Algeria2Malaysia باش يعطوك الرابط الصحيح.</p>
      </Screen>
    );
  }

  const link = partnerLink(data.code);
  const sum = (s: CommissionStatus) => data.leads.filter((l) => l.commission_status === s).reduce((t, l) => t + Number(l.commission_eur ?? 0), 0);
  const enrolled = data.leads.filter((l) => ["deposit", "visa", "arrived"].includes(l.stage)).length;
  const shareText = `تحب تقرا في ماليزيا؟ 🇲🇾 تواصل مع Algeria2Malaysia من هنا: ${link}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* ignore */ }
  }

  return (
    <div dir="rtl" className="min-h-screen bg-neutral-50 text-neutral-900">
      <header className="bg-gradient-to-br from-brand-900 via-brand-800 to-brand-700 px-4 pb-16 pt-8 text-white">
        <div className="mx-auto max-w-4xl">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-bold text-gold-200 ring-1 ring-white/15">
            <BadgeCheck className="size-3.5" /> شريك رسمي — Algeria2Malaysia
          </div>
          <h1 className="mt-2 text-2xl font-extrabold">مرحبا {data.name} 👋</h1>
          <p className="mt-1 text-sm text-brand-100">
            هنا تتبع كل شخص فتح الرابط تاعك، حتى يوصل لماليزيا وتوصلك العمولة.
            {data.since && <span className="text-brand-200"> · شريك منذ {shortDate(data.since)}</span>}
          </p>
        </div>
      </header>

      <main className="mx-auto -mt-10 max-w-4xl space-y-4 px-4 pb-10">
        <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-neutral-200">
          <div className="flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-full bg-[#25D366] text-white"><WhatsAppIcon className="size-4" /></span>
            <div>
              <div className="text-sm font-bold">رابط الواتساب الخاص بيك</div>
              <div className="text-xs text-neutral-500">حطه في البايو، الستوري ولا تحت الفيديو — يفتح الواتساب مباشرة.</div>
            </div>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <code dir="ltr" className="w-full min-w-0 truncate rounded-lg bg-neutral-50 px-3 py-2.5 text-center text-sm font-semibold sm:w-auto sm:flex-1">{link}</code>
            <button onClick={copy} className="inline-flex items-center gap-1.5 rounded-lg bg-brand-700 px-3 py-2.5 text-sm font-bold text-white hover:bg-brand-800">
              <Copy className="size-4" /> {copied ? "تم النسخ ✓" : "نسخ"}
            </button>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
              target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#25D366] px-3 py-2.5 text-sm font-bold text-white hover:bg-[#1ebe5a]"
            >
              <Share2 className="size-4" /> شارك
            </a>
          </div>
          <p className="mt-2 text-xs text-neutral-500">
            كل ضغطة تتحسب ليك هنا. الرسالة تتكتب وحدها بالكود تاعك <b dir="ltr" className="font-mono">APU {data.code}</b>، وحتى إذا العميل كتب الكود بيدو يتحسب عليك.
          </p>
        </section>

        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Tile label="فتحوا الرابط" value={String(data.clicks?.total ?? 0)} hint={data.clicks?.last7 ? `+${data.clicks.last7} هذا الأسبوع` : undefined} />
          <Tile label="تواصلوا معانا" value={String(data.leads.length)} hint={enrolled ? `${enrolled} سجّلوا` : undefined} />
          <Tile label="مستحقة ليك" value={euro(sum("earned"))} hint={sum("pending") ? `+ ${euro(sum("pending"))} قيد الانتظار` : undefined} strong />
          <Tile label="وصلتك" value={euro(sum("paid"))} />
        </section>

        <PartnerAnalytics data={data} />

        <section className="rounded-2xl bg-white shadow-sm ring-1 ring-neutral-200">
          <h2 className="border-b border-neutral-100 px-4 py-3 text-sm font-bold">العملاء تاعك</h2>
          {data.leads.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-neutral-500">مازال ما جا حتى عميل من طرفك. شارك الرابط تاعك وابدا 🚀</p>
          ) : (
            <ul className="divide-y divide-neutral-100">
              {data.leads.map((l, i) => <LeadRow key={i} lead={l} />)}
            </ul>
          )}
        </section>

        <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-neutral-200">
          <h2 className="text-sm font-bold">كيفاش تتحسب العمولة</h2>
          <ul className="mt-2 grid gap-1.5 text-sm sm:grid-cols-2">
            {data.rules.map((r) => (
              <li key={r.label} className="flex justify-between rounded-lg bg-neutral-50 px-3 py-2">
                <span>{r.label}</span><b className="tabular-nums">{euro(r.amount_eur)}</b>
              </li>
            ))}
          </ul>
          <ul className="mt-3 list-disc space-y-1 ps-5 text-xs text-neutral-600">
            <li>العمولة تبدا «قيد الانتظار» كي الطالب يدفع العربون، وتولي «مستحقة» كي يوصل ويبدا الدراسة.</li>
            <li>إذا الطالب ألغى، العمولة تتلغى.</li>
            <li>أول شريك جاب العميل هو اللي يتحسبلو (صالح 90 يوم).</li>
          </ul>
        </section>

        <p className="text-center text-xs text-neutral-400">هذي الصفحة خاصة بيك — ما تعطيش الرابط تاعها لحتى واحد.</p>
      </main>
    </div>
  );
}

function LeadRow({ lead }: { lead: PortalLead }) {
  const lost = lead.stage === "lost";
  const current = STEPS.findIndex((s) => s.stages.includes(lead.stage));
  return (
    <li className="px-4 py-3">
      <div className="flex flex-wrap items-center gap-2">
        <bdi className="font-bold">{lead.name}</bdi>
        <span className="text-xs text-neutral-500">{PROGRAM_TYPE_LABEL[lead.program_type]}{lead.program && <> · <bdi>{lead.program}</bdi></>}</span>
        <span className="ms-auto text-xs text-neutral-400">{shortDate(lead.created_at)}</span>
      </div>
      {lost ? (
        <div className="mt-2 text-xs font-semibold text-red-700">ما كملش</div>
      ) : (
        <ol className="mt-2 flex gap-1" aria-label="مرحلة العميل">
          {STEPS.map((s, i) => (
            <li key={s.label} className="flex-1">
              <div className={cn("h-1.5 rounded-full", i <= current ? "bg-brand-600" : "bg-neutral-200")} />
              <div className={cn("mt-1 text-[10px]", i === current ? "font-bold text-brand-800" : "text-neutral-400")}>{s.label}</div>
            </li>
          ))}
        </ol>
      )}
      {lead.commission_status && (
        <div className="mt-1 text-xs">
          العمولة: <b className="tabular-nums">{euro(lead.commission_eur)}</b> · {COMMISSION_STATUS_LABEL[lead.commission_status]}
        </div>
      )}
    </li>
  );
}

function Tile({ label, value, hint, strong }: { label: string; value: string; hint?: string; strong?: boolean }) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-neutral-200">
      <div className="text-xs font-semibold text-neutral-500">{label}</div>
      <div className={cn("mt-1 text-2xl font-extrabold tabular-nums", strong && "text-gold-800")}>{value}</div>
      {hint && <div className="mt-0.5 text-[11px] text-neutral-500">{hint}</div>}
    </div>
  );
}

function Screen({ children }: { children: React.ReactNode }) {
  return (
    <div dir="rtl" className="flex min-h-screen items-center justify-center bg-neutral-50 p-6">
      <div className="max-w-sm rounded-2xl bg-white p-6 text-center shadow-sm ring-1 ring-neutral-200">{children}</div>
    </div>
  );
}
