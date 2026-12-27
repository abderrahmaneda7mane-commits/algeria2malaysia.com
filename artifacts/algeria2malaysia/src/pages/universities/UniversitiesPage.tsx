import { useMemo, useState } from "react";
import { ArrowLeft, X } from "lucide-react";
import { useSEO } from "@/hooks/useSEO";
import { headlinePrice, LEVELS, levelPrice, offersLevel, UNIVERSITIES, type LevelKey } from "@/data/universities";
import { clearCompare, MAX_COMPARE, toggleCompare, useCompareList } from "@/lib/compareList";
import PageHero from "@/components/shared/PageHero";
import PageLink from "@/components/shared/PageLink";
import PriceDisclaimer from "@/components/shared/PriceDisclaimer";
import UniversityCard from "@/components/shared/UniversityCard";

const TYPES = ["الكل", "حكومية", "شبه حكومية", "خاصة"];
const FILTER_LEVELS = LEVELS.filter((l) => l.key !== "certificate");

export default function UniversitiesPage() {
  useSEO({
    title: "أفضل الجامعات الماليزية للجزائريين 2027 — Algeria2Malaysia",
    description: "دليل 12 جامعة ماليزية معتمدة: APU، تايلورز، MMU، UniKL، UPM وأكثر. تخصصات هندسة وأعمال وطب، مع رسوم السنة الأولى ومقارنة مباشرة.",
    canonicalPath: "/universities",
    keywords: "جامعات ماليزيا، الدراسة في ماليزيا، APU ماليزيا، تايلورز ماليزيا، جامعات للجزائريين",
  });
  const [type, setType] = useState(TYPES[0]);
  const [level, setLevel] = useState<LevelKey | "all">("all");
  const [cheapest, setCheapest] = useState(false);
  const picked = useCompareList();

  const shown = useMemo(() => {
    const list = UNIVERSITIES.filter((u) => (type === "الكل" || u.type === type) && (level === "all" || offersLevel(u, level)));
    const price = (id: number) => (level === "all" ? headlinePrice(id)?.rm : levelPrice(id, level)?.min) ?? Infinity;
    return cheapest ? [...list].sort((a, b) => price(a.dbId) - price(b.dbId)) : list;
  }, [type, level, cheapest]);

  return (
    <div dir="rtl">
      <PageHero title="12 جامعة ماليزية، بأسعارها" lead="اختر النوع والمستوى، وافتح الجامعة لترى تخصصاتها، أو أضف حتى 3 جامعات للمقارنة." />

      <div className="on-mist pt-8 pb-16">
        <div className="wrap">
          <div className="space-y-3 mb-8">
            <div role="group" aria-label="نوع الجامعة" className="flex gap-2 overflow-x-auto hide-scroll -mx-5 px-5">
              {TYPES.map((t) => <button key={t} className="chip" aria-pressed={type === t} onClick={() => setType(t)}>{t}</button>)}
            </div>
            <div role="group" aria-label="المستوى" className="flex gap-2 overflow-x-auto hide-scroll -mx-5 px-5">
              <button className="chip" aria-pressed={level === "all"} onClick={() => setLevel("all")}>كل المستويات</button>
              {FILTER_LEVELS.map((l) => <button key={l.key} className="chip" aria-pressed={level === l.key} onClick={() => setLevel(l.key)}>{l.label}</button>)}
              <button className="chip" aria-pressed={cheapest} onClick={() => setCheapest(!cheapest)}>الأرخص أولاً</button>
            </div>
          </div>

          {shown.length ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">{shown.map((u) => <UniversityCard key={u.id} uni={u} />)}</div>
          ) : (
            <div className="panel p-8 text-center">
              <p className="font-semibold mb-4">لا توجد جامعة تجمع هذه الشروط.</p>
              <button className="btn btn-md btn-green" onClick={() => { setType("الكل"); setLevel("all"); }}>أظهر كل الجامعات</button>
            </div>
          )}
          <PriceDisclaimer className="mt-8" />
        </div>
      </div>

      {picked.length > 0 && (
        <div className="sticky bottom-[4.75rem] lg:bottom-5 z-40 px-3 pb-2">
          <div className="mx-auto max-w-2xl bg-[var(--night)] text-white rounded-3xl p-3 pr-5 flex items-center gap-3 shadow-2xl page-in">
            <div className="flex-1 min-w-0 flex gap-2 overflow-x-auto hide-scroll">
              {picked.map((id) => {
                const u = UNIVERSITIES.find((x) => x.id === id);
                return u && (
                  <button key={id} onClick={() => toggleCompare(id)} aria-label={`أزل ${u.name} من المقارنة`} className="flex items-center gap-1.5 text-sm bg-white/12 rounded-full px-3 min-h-10 whitespace-nowrap">
                    <bdi>{u.name}</bdi><X size={14} />
                  </button>
                );
              })}
            </div>
            <button onClick={clearCompare} className="hidden sm:block text-sm text-white/75 hover:text-white px-2 min-h-10">مسح</button>
            <PageLink to="compare" className="btn btn-sm btn-lime"><span className="num">{picked.length}/{MAX_COMPARE}</span> قارن <ArrowLeft size={16} className="go" /></PageLink>
          </div>
        </div>
      )}
    </div>
  );
}
