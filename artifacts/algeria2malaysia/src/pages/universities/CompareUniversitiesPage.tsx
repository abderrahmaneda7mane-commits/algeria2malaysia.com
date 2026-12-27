import type { ReactNode } from "react";
import { Check, Plus, X } from "lucide-react";
import { useSEO } from "@/hooks/useSEO";
import { eur, LEVELS, levelPrice, offersLevel, priceRows, rm, UNIVERSITIES, type University } from "@/data/universities";
import { MAX_COMPARE, toggleCompare, useCompareList } from "@/lib/compareList";
import PageHero from "@/components/shared/PageHero";
import PageLink from "@/components/shared/PageLink";
import EstimatedTag from "@/components/shared/EstimatedTag";
import PriceDisclaimer from "@/components/shared/PriceDisclaimer";
import { WhatsAppButton } from "@/components/shared/WhatsApp";

function Row({ label, unis, cell }: { label: string; unis: University[]; cell: (u: University) => ReactNode }) {
  return (
    <tr className="align-top">
      <th scope="row" className="sticky right-0 bg-white z-10">{label}</th>
      {unis.map((u) => <td key={u.id}>{cell(u)}</td>)}
    </tr>
  );
}

export default function CompareUniversitiesPage() {
  useSEO({
    title: "مقارنة الجامعات الماليزية 2027 — Algeria2Malaysia",
    description: "قارن حتى 3 جامعات ماليزية جنباً إلى جنب: رسوم السنة الأولى لكل مستوى، المدة، الموقع، نقاط القوة والتخصصات.",
    canonicalPath: "/compare-universities",
    keywords: "مقارنة جامعات ماليزيا، أسعار جامعات ماليزيا، أفضل جامعة ماليزية",
  });
  const picked = useCompareList();
  const unis = picked.flatMap((id) => UNIVERSITIES.find((u) => u.id === id) ?? []);
  const levels = LEVELS.filter((l) => unis.some((u) => offersLevel(u, l.key)));

  /** Cheapest of the row, only meaningful when at least two universities have a price. */
  const best = (key: (typeof LEVELS)[number]["key"]) => {
    const prices = unis.flatMap((u) => levelPrice(u.dbId, key)?.min ?? []);
    return prices.length > 1 ? Math.min(...prices) : null;
  };

  return (
    <div dir="rtl">
      <PageHero back="universities" backLabel="كل الجامعات" title="قارن بين الجامعات" lead={`اختر من 2 إلى ${MAX_COMPARE} جامعات، والجدول يظهر مباشرة.`} />
      <div className="wrap py-10">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {UNIVERSITIES.map((u) => {
            const on = picked.includes(u.id);
            return (
              <button key={u.id} aria-pressed={on} disabled={!on && picked.length >= MAX_COMPARE} onClick={() => toggleCompare(u.id)}
                className={`relative rounded-2xl border-2 bg-white p-3 pt-4 text-center disabled:opacity-40 ${on ? "border-[var(--leaf)] bg-[#f1f8ee]" : "border-[var(--line)] hover:border-[#9ccc90]"}`}>
                <img src={u.logoImg} alt="" loading="lazy" width={90} height={40} className="h-10 w-full object-contain mb-2" />
                <span className="text-sm font-semibold"><bdi>{u.name}</bdi></span>
                <span className={`absolute top-2 left-2 w-5 h-5 rounded-full grid place-items-center ${on ? "bg-[var(--leaf)] text-white" : "text-[var(--soft)]"}`}>{on ? <Check size={13} /> : <Plus size={15} />}</span>
              </button>
            );
          })}
        </div>

        {unis.length < 2 ? (
          <div className="on-mist rounded-3xl p-8 sm:p-12 text-center mt-8">
            <p className="font-heading text-xl font-semibold mb-2">{unis.length ? "أضف جامعة ثانية" : "ابدأ باختيار جامعتين"}</p>
            <p className="text-[var(--soft)]">اضغط على شعار الجامعة في الأعلى. يمكنك اختيار حتى {MAX_COMPARE}.</p>
          </div>
        ) : (
          <>
            <div className="panel overflow-x-auto mt-8" tabIndex={0} role="region" aria-label="جدول المقارنة">
              <table className="price-table" style={{ minWidth: `${7 + unis.length * 11}rem` }}>
                <thead>
                  <tr>
                    <th className="sticky right-0 bg-white z-10 w-28"><span className="sr-only">المعيار</span></th>
                    {unis.map((u) => (
                      <th key={u.id} scope="col">
                        <div className="flex items-start justify-between gap-2 whitespace-normal">
                          <div><img src={u.logoImg} alt="" width={100} height={40} className="h-10 w-auto max-w-28 object-contain mb-2" /><bdi className="text-base text-[var(--ink)]">{u.name}</bdi></div>
                          <button onClick={() => toggleCompare(u.id)} aria-label={`أزل ${u.name}`} className="w-9 h-9 grid place-items-center rounded-full hover:bg-[var(--mist)]"><X size={16} /></button>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {levels.map((l) => {
                    const min = best(l.key);
                    return (
                      <Row key={l.key} label={l.label} unis={unis} cell={(u) => {
                        const p = levelPrice(u.dbId, l.key);
                        if (!offersLevel(u, l.key)) return <span className="text-[var(--soft)]">غير متوفر</span>;
                        if (!p?.min) return "عند الطلب";
                        return (
                          <>
                            <div className="text-xs text-[var(--soft)]">السنة الأولى من</div>
                            <bdi className="font-semibold text-[var(--leaf)]">{rm(p.min)}</bdi> {min === p.min && <span className="tag">الأقل</span>} {p.minEstimated && <EstimatedTag />}
                            <div className="text-xs text-[var(--soft)]">≈ <bdi>{eur(p.min)}</bdi></div>
                          </>
                        );
                      }} />
                    );
                  })}
                  <Row label="النوع" unis={unis} cell={(u) => u.type} />
                  <Row label="الموقع" unis={unis} cell={(u) => u.location} />
                  <Row label="تأسست" unis={unis} cell={(u) => u.established} />
                  <Row label="برامج مسجلة" unis={unis} cell={(u) => priceRows(u.dbId).reduce((n, r) => n + r.price.count, 0) || "اسألنا"} />
                  <Row label="نقاط القوة" unis={unis} cell={(u) => <ul className="space-y-1.5 text-sm">{u.strengths.map((s) => <li key={s}>{s}</li>)}</ul>} />
                  <Row label="الخطوة التالية" unis={unis} cell={(u) => (
                    <div className="flex flex-col gap-2 items-start">
                      <WhatsAppButton size="sm" enquiry={{ university: u.name }}>اختر <bdi>{u.name}</bdi></WhatsAppButton>
                      <PageLink to={u.coursePage} className="link text-sm py-1">تصفح التخصصات</PageLink>
                    </div>
                  )} />
                </tbody>
              </table>
            </div>
            <div className="on-night rounded-3xl p-6 sm:p-9 mt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
              <div><h2 className="text-xl font-semibold">محتار بينها؟</h2><p className="text-[#b9cdbf] mt-1">أرسل لنا المقارنة، ونقول لك ما يناسب معدلك وميزانيتك.</p></div>
              <WhatsAppButton size="lg" enquiry={{ university: unis.map((u) => u.name).join(" أو ") }}>أرسل المقارنة</WhatsAppButton>
            </div>
          </>
        )}
        <PriceDisclaimer className="mt-8" />
      </div>
    </div>
  );
}
