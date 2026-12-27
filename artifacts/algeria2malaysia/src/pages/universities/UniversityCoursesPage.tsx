import { useRef } from "react";
import { ChevronLeft, ChevronRight, MapPin, Search } from "lucide-react";
import { useCourses } from "@/hooks/useCourses";
import { useSEO } from "@/hooks/useSEO";
import { PAGE_TO_URL } from "@/hooks/useNavigate";
import { eur, LEVELS, priceRows, rmRange, type University } from "@/data/universities";
import { UNIVERSITY_SEO } from "@/data/universitySeo";
import PageHero from "@/components/shared/PageHero";
import EstimatedTag from "@/components/shared/EstimatedTag";
import PriceDisclaimer from "@/components/shared/PriceDisclaimer";
import CourseCard from "@/components/shared/CourseCard";
import { CompareToggle } from "@/components/shared/UniversityCard";
import PageLink from "@/components/shared/PageLink";
import { WhatsAppButton } from "@/components/shared/WhatsApp";

/** One page for the 12 universities (each keeps its own address and its own search-engine texts). */
export default function UniversityCoursesPage({ university: uni }: { university: University }) {
  const seo = UNIVERSITY_SEO[uni.id];
  useSEO({
    title: `الدراسة في جامعة ${seo.ar} ماليزيا 2027 — Algeria2Malaysia`,
    description: seo.description,
    canonicalPath: PAGE_TO_URL[uni.coursePage],
    keywords: seo.keywords,
  });
  const c = useCourses(uni.dbId);
  const list = useRef<HTMLDivElement>(null);
  const rows = priceRows(uni.dbId);

  function turn(p: number) {
    c.setPage(p);
    list.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div dir="rtl">
      <PageHero back="universities" backLabel="كل الجامعات"
        media={<span className="logo-box w-24 h-24 sm:w-28 sm:h-28 p-3 flex-shrink-0"><img src={uni.logoImg} alt={`شعار ${uni.name}`} width={96} height={96} /></span>}
        title={<bdi>{uni.nameFull}</bdi>}
        lead={<span className="flex items-start gap-2"><MapPin size={18} className="mt-1.5 flex-shrink-0" />{uni.nameAr}، {uni.location}</span>}>
        <div className="flex flex-wrap gap-3">
          <WhatsAppButton size="lg" enquiry={{ university: uni.name }}>اسأل عن <bdi>{uni.name}</bdi></WhatsAppButton>
          <PageLink to="apply" state={{ type: "university", university: uni.name }} className="btn btn-lg btn-glass">اطلب القبول</PageLink>
        </div>
      </PageHero>

      <section className="wrap py-12 grid lg:grid-cols-[1.1fr_1fr] gap-10">
        <div>
          <p className="lead">{uni.desc}</p>
          <ul className="mt-6 space-y-2.5">
            {uni.strengths.map((s) => <li key={s} className="flex gap-3"><span className="mt-3 w-4 h-0.5 bg-[var(--lime)] flex-shrink-0" />{s}</li>)}
          </ul>
          <CompareToggle uni={uni} className="mt-7" />
        </div>
        <div className="panel overflow-hidden self-start">
          <h2 className="text-lg font-semibold px-5 pt-5 pb-2">الرسوم حسب المستوى</h2>
          {rows.length ? (
            <table className="price-table">
              <thead><tr><th>المستوى</th><th>السنة الأولى</th><th className="hidden sm:table-cell">الدراسة كاملة</th></tr></thead>
              <tbody>
                {rows.map(({ key, label, price }) => (
                  <tr key={key}>
                    <td className="font-semibold">{label}</td>
                    <td>{price.min ? <><bdi className="font-semibold text-[var(--leaf)]">{rmRange(price.min, price.max!)}</bdi><br /><span className="text-xs text-[var(--soft)]">≈ من <bdi>{eur(price.min)}</bdi></span>{price.estimated && <><br /><EstimatedTag /></>}</> : "عند الطلب"}</td>
                    <td className="hidden sm:table-cell">{price.tmin && !price.estimated ? <bdi>{rmRange(price.tmin, price.tmax!)}</bdi> : price.min ? "حسب التخصص" : "عند الطلب"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="px-5 pb-5">
              <p className="lead mb-4">لا يوجد لدينا سعر رسمي محدّث لهذه الجامعة. اختر التخصص ونأتيك بالسعر من الجامعة مباشرة.</p>
              <WhatsAppButton enquiry={{ university: uni.name }}>اطلب السعر</WhatsAppButton>
            </div>
          )}
        </div>
      </section>

      <section ref={list} className="on-mist py-14 scroll-mt-16">
        <div className="wrap">
          <h2 className="h2 mb-6">تخصصات <bdi>{uni.name}</bdi></h2>
          <div className="relative mb-4">
            <Search size={19} className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--soft)] pointer-events-none" />
            <input type="search" value={c.search} onChange={(e) => c.setSearch(e.target.value)} aria-label="ابحث في تخصصات الجامعة"
              placeholder="اسم التخصص بالإنجليزية" className="field pr-12" />
          </div>
          <div className="flex gap-2 overflow-x-auto hide-scroll -mx-5 px-5 pb-1">
            <button className="chip" aria-pressed={c.level === "all"} onClick={() => c.setLevel("all")}>الكل</button>
            {LEVELS.filter((l) => c.levels.has(l.key)).map((l) => (
              <button key={l.key} className="chip" aria-pressed={c.level === l.key} onClick={() => c.setLevel(l.key)}>{l.label}</button>
            ))}
            {c.pricedCount > 0 && c.pricedCount < c.all && (
              <button className="chip" aria-pressed={c.pricedOnly} onClick={() => c.setPricedOnly(!c.pricedOnly)}>بسعر معلن فقط</button>
            )}
          </div>

          <div className="mt-6" aria-live="polite">
            {c.loading ? (
              <div className="grid md:grid-cols-2 gap-4">{Array.from({ length: 6 }, (_, i) => <div key={i} className="skeleton h-48" />)}</div>
            ) : c.error ? (
              <div className="panel p-8 text-center">
                <p className="font-semibold mb-4">تعذّر تحميل قائمة التخصصات. تأكد من الإنترنت وأعد المحاولة.</p>
                <button className="btn btn-md btn-green" onClick={c.retry}>أعد المحاولة</button>
              </div>
            ) : c.total === 0 ? (
              <div className="panel p-8 text-center">
                <p className="font-semibold mb-1">لا يوجد تخصص بهذا الاسم في <bdi>{uni.name}</bdi></p>
                <p className="text-[var(--soft)] mb-5">جرّب كلمة أقصر، أو اسألنا عنه مباشرة.</p>
                <WhatsAppButton enquiry={{ university: uni.name, course: c.search || undefined }}>اسأل عن التخصص</WhatsAppButton>
              </div>
            ) : (
              <>
                <p className="text-sm text-[var(--soft)] mb-4">{c.total} تخصص</p>
                <div className="grid md:grid-cols-2 gap-4">{c.courses.map((x) => <CourseCard key={x.id} course={x} />)}</div>
                {c.totalPages > 1 && (
                  <nav aria-label="صفحات التخصصات" className="flex items-center justify-center gap-4 mt-8">
                    <button className="btn btn-md btn-line" disabled={c.page === 1} onClick={() => turn(c.page - 1)}><ChevronRight size={18} />السابق</button>
                    <span className="num text-sm">{c.page} من {c.totalPages}</span>
                    <button className="btn btn-md btn-line" disabled={c.page === c.totalPages} onClick={() => turn(c.page + 1)}>التالي<ChevronLeft size={18} /></button>
                  </nav>
                )}
              </>
            )}
          </div>
          <PriceDisclaimer className="mt-8" />
        </div>
      </section>
    </div>
  );
}
