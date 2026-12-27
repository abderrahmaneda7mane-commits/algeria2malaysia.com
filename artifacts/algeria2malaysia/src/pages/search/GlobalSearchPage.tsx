import { useEffect, useMemo, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { getNavState, navigate } from "@/hooks/useNavigate";
import { useSEO } from "@/hooks/useSEO";
import { byPrice, loadUniversityCourses, searchCourses, type CatalogCourse } from "@/data/catalog";
import { eur, LEVELS, rm, universityByDbId, UNIVERSITIES, type LevelKey } from "@/data/universities";
import PageHero from "@/components/shared/PageHero";
import EstimatedTag from "@/components/shared/EstimatedTag";
import PriceDisclaimer from "@/components/shared/PriceDisclaimer";
import CourseCard from "@/components/shared/CourseCard";
import { WhatsAppButton } from "@/components/shared/WhatsApp";

const IDEAS = ["Computer Science", "Engineering", "Business", "Accounting", "Cyber Security", "Law", "Pharmacy", "APU"];
const STEP = 20;

/** A university name ("APU", "تايلور") lists all its courses instead of searching course names. */
function matchUniversity(term: string) {
  const t = term.trim().toLowerCase();
  if (t.length < 2) return undefined;
  return UNIVERSITIES.find((u) => u.name.toLowerCase() === t || u.id === t)
    ?? (t.length > 3 ? UNIVERSITIES.find((u) => u.nameFull.toLowerCase().includes(t) || u.nameAr.includes(term.trim())) : undefined);
}

/** "Bachelor of Science (Hons) in Computer Science" → "Computer Science" */
function subjectOf(name: string) {
  const s = name
    .replace(/\(.*?\)|\[.*?\]/g, " ")
    .replace(/\b(with honou?rs|hons|honou?rs)\b/gi, " ")
    .replace(/^\s*(foundation|diploma|bachelor|master|doctor|certificate|advanced diploma|executive master|bsc|ba|beng|msc|phd|ph\.d\.?)\b/i, " ")
    .replace(/^\s*(of|in)\s+(science|arts|philosophy|engineering|information technology)\s+in\b/i, " ")
    .replace(/^[\s\-–:]*(of|in)\b/i, " ")
    .replace(/[^A-Za-z&/ ]+/g, " ").trim();
  return s.split(/\s+/).slice(0, 2).join(" ");
}

export default function GlobalSearchPage() {
  useSEO({
    title: "ابحث عن تخصصك في ماليزيا 2027 — Algeria2Malaysia",
    description: "ابحث في تخصصات 12 جامعة ماليزية دفعة واحدة: السعر، المدة، مواعيد الدخول وشروط اللغة. دليل الطلاب الجزائريين 2027.",
    canonicalPath: "/search",
  });
  const [query, setQuery] = useState(() => getNavState().state.query ?? new URLSearchParams(window.location.search).get("q") ?? "");
  const [level, setLevel] = useState<LevelKey | "all">("all");
  const [results, setResults] = useState<CatalogCourse[] | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [attempt, setAttempt] = useState(0);
  const [limit, setLimit] = useState(STEP);
  const input = useRef<HTMLInputElement>(null);

  const [subject, setSubject] = useState("");
  const [offers, setOffers] = useState<CatalogCourse[] | null>(null);
  const sheet = useRef<HTMLDialogElement>(null);

  useEffect(() => { if (matchMedia("(hover: hover)").matches) input.current?.focus(); }, []);

  useEffect(() => {
    const term = query.trim();
    setLimit(STEP);
    if (term.length < 2) { setResults(null); setStatus("idle"); return; }
    let live = true;
    setStatus("loading");
    const t = setTimeout(() => {
      const uni = matchUniversity(term);
      (uni ? loadUniversityCourses(uni.dbId) : searchCourses(term, 200))
        .then((r) => { if (live) { setResults(r); setStatus("done"); } })
        .catch(() => { if (live) setStatus("error"); });
    }, 250);
    return () => { live = false; clearTimeout(t); };
  }, [query, attempt]);

  const levels = useMemo(() => new Set(results?.map((c) => c.level)), [results]);
  const activeLevel = level !== "all" && levels.has(level) ? level : "all";
  const shown = useMemo(() => (results ?? []).filter((c) => activeLevel === "all" || c.level === activeLevel), [results, activeLevel]);
  const uniCount = new Set(shown.map((c) => c.uniId)).size;

  function comparePrice(course: CatalogCourse) {
    const s = subjectOf(course.name) || course.name;
    setSubject(s);
    setOffers(null);
    sheet.current?.showModal();
    searchCourses(s, 200)
      .then((r) => {
        // One line per university: its cheapest course of the same level
        const cheapest = new Map<number, CatalogCourse>();
        r.filter((c) => c.level === course.level).sort(byPrice).forEach((c) => { if (!cheapest.has(c.uniId)) cheapest.set(c.uniId, c); });
        cheapest.set(course.uniId, course);
        setOffers([...cheapest.values()].sort(byPrice));
      })
      .catch(() => setOffers([course]));
  }

  return (
    <div dir="rtl">
      <PageHero title="ابحث عن تخصصك" lead="اكتب اسم التخصص بالإنجليزية، أو اسم الجامعة. نرتب لك النتائج من الأرخص إلى الأغلى.">
        <div className="relative max-w-2xl">
          <Search size={20} className="absolute right-5 top-1/2 -translate-y-1/2 text-[var(--soft)] pointer-events-none" />
          <input ref={input} type="search" enterKeyHint="search" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="اسم التخصص أو الجامعة"
            placeholder="مثال: Computer Science" className="field !rounded-full !min-h-14 pr-13 pl-13" />
          {query && <button onClick={() => { setQuery(""); input.current?.focus(); }} aria-label="امسح البحث" className="absolute left-2 top-1/2 -translate-y-1/2 w-11 h-11 grid place-items-center text-[var(--soft)]"><X size={18} /></button>}
        </div>
        <div className="flex gap-2 mt-4 overflow-x-auto hide-scroll -mx-5 px-5">
          {IDEAS.map((s) => <button key={s} dir="ltr" onClick={() => setQuery(s)} className="btn btn-sm btn-glass flex-shrink-0">{s}</button>)}
        </div>
      </PageHero>

      <div className="on-mist py-10 min-h-[45vh]">
        <div className="wrap" aria-live="polite">
          {status === "idle" && (
            <div className="max-w-xl">
              <h2 className="h2 mb-3">لا تعرف ماذا تختار؟</h2>
              <p className="lead mb-6">أخبرنا بمعدلك وما تحب، ونقترح عليك تخصصات وجامعات تناسبك.</p>
              <WhatsAppButton size="lg">ساعدوني في الاختيار</WhatsAppButton>
            </div>
          )}
          {status === "loading" && <div className="grid md:grid-cols-2 gap-4">{Array.from({ length: 4 }, (_, i) => <div key={i} className="skeleton h-48" />)}</div>}
          {status === "error" && (
            <div className="panel p-8 text-center"><p className="font-semibold mb-4">تعذّر البحث. تأكد من الإنترنت وأعد المحاولة.</p>
              <button className="btn btn-md btn-green" onClick={() => setAttempt((n) => n + 1)}>أعد المحاولة</button></div>
          )}
          {status === "done" && results && (results.length === 0 ? (
            <div className="panel p-8 text-center">
              <p className="font-semibold mb-1">لا نتائج لـ «<bdi>{query.trim()}</bdi>»</p>
              <p className="text-[var(--soft)] mb-5">تأكد أن الاسم بالإنجليزية، أو اسألنا عنه مباشرة.</p>
              <WhatsAppButton enquiry={{ course: query.trim() }}>اسأل عن التخصص</WhatsAppButton>
            </div>
          ) : (
            <>
              <div className="flex gap-2 overflow-x-auto hide-scroll -mx-5 px-5 mb-5">
                <button className="chip" aria-pressed={activeLevel === "all"} onClick={() => setLevel("all")}>كل المستويات</button>
                {LEVELS.filter((l) => levels.has(l.key)).map((l) => <button key={l.key} className="chip" aria-pressed={activeLevel === l.key} onClick={() => setLevel(l.key)}>{l.label}</button>)}
              </div>
              <p className="text-sm text-[var(--soft)] mb-4">{shown.length} تخصص في {uniCount === 1 ? "جامعة واحدة" : uniCount === 2 ? "جامعتين" : `${uniCount} جامعات`}</p>
              <div className="grid md:grid-cols-2 gap-4">{shown.slice(0, limit).map((c) => <CourseCard key={c.id} course={c} showUniversity onCompare={comparePrice} />)}</div>
              {shown.length > limit && <div className="text-center mt-8"><button className="btn btn-lg btn-line" onClick={() => setLimit(limit + STEP)}>أظهر المزيد</button></div>}
            </>
          ))}
          <PriceDisclaimer className="mt-10" />
        </div>
      </div>

      {/* Same subject and level in the other universities */}
      <dialog ref={sheet} className="sheet" dir="rtl" aria-label="مقارنة السعر" onClick={(e) => { if (e.target === sheet.current) sheet.current.close(); }}>
        <div className="p-5 sm:p-7">
          <div className="flex items-start justify-between gap-4 mb-5">
            <div><h2 className="text-xl font-semibold">نفس المجال في الجامعات الأخرى</h2><p dir="ltr" className="text-right text-[var(--soft)]">{subject}</p></div>
            <button onClick={() => sheet.current?.close()} aria-label="إغلاق" className="w-11 h-11 -mt-1 grid place-items-center rounded-full bg-[var(--mist)] flex-shrink-0"><X size={18} /></button>
          </div>
          {!offers ? <div className="py-10 grid place-items-center"><div className="loader" /></div> : (
            <ul className="divide-y divide-[var(--line)]">
              {offers.map((c) => {
                const u = universityByDbId(c.uniId);
                return u && (
                  <li key={c.id} className="py-3.5 flex items-center gap-3">
                    <span className="logo-box w-12 h-12 p-1.5 flex-shrink-0"><img src={u.logoImg} alt="" width={40} height={40} /></span>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold"><bdi>{u.name}</bdi></p>
                      <p dir="ltr" className="text-right text-sm text-[var(--soft)] line-clamp-2">{c.name}</p>
                      <p className="num text-sm font-semibold text-[var(--leaf)] mt-0.5">{c.firstYear ? <><bdi>{rm(c.firstYear)}</bdi> <span className="font-normal text-[var(--soft)]">السنة الأولى، ≈ <bdi>{eur(c.firstYear)}</bdi></span> {c.estimated && <EstimatedTag />}</> : "السعر عند الطلب"}</p>
                    </div>
                    <WhatsAppButton size="sm" variant="soft" label={`اسأل عن ${c.name} في ${u.name}`} enquiry={{ university: u.name, course: c.name, price: c.firstYear, priceNote: c.estimated ? "السنة الأولى، سعر مبدئي" : "السنة الأولى" }} />
                  </li>
                );
              })}
            </ul>
          )}
          <button className="btn btn-md btn-green w-full mt-5" onClick={() => { sheet.current?.close(); navigate("apply", { type: "university", course: offers?.[0]?.name, level: offers?.[0]?.level }); }}>سجّل في هذا التخصص</button>
        </div>
      </dialog>
    </div>
  );
}
