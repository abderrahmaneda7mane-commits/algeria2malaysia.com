import { useState } from "react";
import { MapPin } from "lucide-react";
import { useSEO } from "@/hooks/useSEO";
import { formatDay, monthsLabel, nextTermIndex, PRIVATE_TUITION, PROGRAMS, TERMS_2027, VISA, type CambrightProgram } from "@/data/cambright";
import { eur, rm } from "@/data/universities";
import PageHero from "@/components/shared/PageHero";
import PackageFinder from "@/components/shared/PackageFinder";
import PageLink from "@/components/shared/PageLink";
import { WhatsAppButton } from "@/components/shared/WhatsApp";

const TABS: { id: CambrightProgram; label: string }[] = [
  { id: "general4", label: "عامة، 4 ساعات" },
  { id: "general6", label: "عامة، 6 ساعات" },
  { id: "ielts", label: "تحضير IELTS" },
  { id: "private", label: "دروس خاصة" },
];

const CAMP_DAY = [
  ["09:30 – 10:00", "تمارين خفيفة وألعاب صباحية"],
  ["10:00 – 11:30", "مراجعة الواجبات ودراسة الدروس"],
  ["11:45 – 13:00", "أنشطة إنجليزية: تمثيل أدوار، قصص وألعاب"],
  ["13:00 – 13:45", "الغداء"],
  ["13:45 – 15:00", "أنشطة يدوية وعروض تفاعلية"],
  ["15:00 – 15:30", "تقييم اليوم"],
];

const ABOUT = [
  ["بيئة دولية", "طلاب من جنسيات مختلفة ونسبة عربية قليلة، فتتكلم الإنجليزية طوال اليوم."],
  ["تركيز على المحادثة", "المنهج يعطي وقتاً يومياً للكلام والتواصل، وليس القواعد فقط."],
  ["مركز معتمد للإحالة إلى IELTS", "Cambright شريك إحالة رسمي لـ IDP IELTS، فتسجّل للاختبار الرسمي عن طريقه."],
];

export default function CambrightPage() {
  useSEO({
    title: "معهد Cambright كوالالمبور — أسعار ومواعيد 2027 | Algeria2Malaysia",
    description: "أسعار Cambright International Language Centre لسنة 2027: إنجليزية عامة 4 و6 ساعات من شهر إلى 12 شهراً، تحضير IELTS، دروس خاصة، رسوم التأشيرة ومواعيد الدورات.",
    canonicalPath: "/english-course-cambright-klcc",
    keywords: "Cambright، معهد لغة كوالالمبور، IELTS ماليزيا، كورس انجليزي KLCC، أسعار 2027",
  });
  const [tab, setTab] = useState<CambrightProgram>("general4");
  const rows = PROGRAMS[tab].rows;
  const next = nextTermIndex();

  return (
    <div dir="rtl">
      <PageHero tone="navy" back="institutes" backLabel="معهد الإنجليزية"
        media={<span className="logo-box w-28 h-24 sm:w-36 sm:h-28 p-2 flex-shrink-0"><img src="/cambright-logo.webp" alt="شعار Cambright" width={140} height={92} /></span>}
        title={<bdi>Cambright International Language Centre</bdi>}
        lead={next !== null ? `معهد لغة دولي في وسط كوالالمبور. الدورة القادمة تبدأ يوم ${formatDay(TERMS_2027[next][0], true)}.` : "معهد لغة دولي في وسط كوالالمبور."}>
        <div className="flex flex-wrap gap-3">
          <WhatsAppButton size="lg" enquiry={{ package: "كورس إنجليزية في Cambright" }}>اسأل عن مكان في الدورة</WhatsAppButton>
          <PageLink to="apply" state={{ type: "institute" }} className="btn btn-lg btn-glass">سجّل في الدورة</PageLink>
        </div>
      </PageHero>

      <section className="on-mist py-14"><div className="wrap">
        <h2 className="h2 mb-7">احسب تكلفة كورسك</h2>
        <PackageFinder />
      </div></section>

      <section className="wrap py-14">
        <h2 className="h2 mb-2">جدول الأسعار 2027</h2>
        <p className="lead mb-6">كل المبالغ بالرينغيت الماليزي. الإجمالي يشمل التسجيل (150 RM) والكتب وضريبة SST 6%.</p>
        <div role="tablist" aria-label="البرنامج" className="flex gap-2 overflow-x-auto hide-scroll -mx-5 px-5 mb-5">
          {TABS.map((t) => <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className="chip">{t.label}</button>)}
        </div>
        <div className="panel overflow-x-auto" role="tabpanel">
          <table className="price-table">
            <thead><tr><th>المدة</th><th className="hidden sm:table-cell">رسوم الدراسة</th><th className="hidden sm:table-cell">{rows ? "الكتب والمواد" : "سعر الساعة"}</th><th>الإجمالي</th><th><span className="sr-only">واتساب</span></th></tr></thead>
            <tbody>
              {rows ? rows.map((r) => (
                <tr key={r.months}>
                  <td className="font-semibold whitespace-nowrap">{monthsLabel(r.months)}</td>
                  <td className="hidden sm:table-cell"><bdi>{rm(r.fee)}</bdi></td>
                  <td className="hidden sm:table-cell"><bdi>{rm(r.books)}</bdi></td>
                  <td><bdi className="font-bold text-[var(--leaf)]">{rm(r.total)}</bdi> <span className="text-xs text-[var(--soft)] whitespace-nowrap">≈ <bdi>{eur(r.total)}</bdi></span></td>
                  <td className="w-14"><WhatsAppButton size="sm" variant="soft" label={`اطلب ${PROGRAMS[tab].name}، ${monthsLabel(r.months)}`} enquiry={{ package: `Cambright — ${PROGRAMS[tab].nameEn}، ${monthsLabel(r.months)}`, price: r.total, priceNote: "شامل الضريبة" }} /></td>
                </tr>
              )) : PRIVATE_TUITION.map((p) => (
                <tr key={p.hours}>
                  <td className="font-semibold">{p.hours} ساعة</td>
                  <td className="hidden sm:table-cell"><bdi>{rm(p.fee)}</bdi></td>
                  <td className="hidden sm:table-cell"><bdi>{rm(p.perHour)}</bdi></td>
                  <td><bdi className="font-bold text-[var(--leaf)]">{rm(p.total)}</bdi> <span className="text-xs text-[var(--soft)] whitespace-nowrap">≈ <bdi>{eur(p.total)}</bdi></span></td>
                  <td className="w-14"><WhatsAppButton size="sm" variant="soft" label={`اطلب ${p.hours} ساعة خاصة`} enquiry={{ package: `Cambright — Private Tuition، ${p.hours} ساعة`, price: p.total, priceNote: "شامل الضريبة" }} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {tab === "ielts" && (
          <p className="text-[var(--soft)] leading-relaxed mt-4">يشمل البرنامج اختباراً تجريبياً كاملاً كل أسبوع مع تقييم مفصل لكل مهارة. الطالب الذي ينتقل من مستوى <bdi>Intermediate</bdi> إلى <bdi>Advanced</bdi> خلال الدورة يدفع فرق المواد: 150 RM.</p>
        )}

        <div className="grid md:grid-cols-2 gap-10 mt-14">
          <div>
            <h3 className="text-xl font-semibold mb-3">تأشيرة الطالب</h3>
            <p className="text-[var(--soft)] leading-relaxed mb-4">تحتاجها إذا كانت دراستك 4 أشهر أو أكثر. رسومها منفصلة عن الكورس وبلا ضريبة.</p>
            <table className="price-table panel"><tbody>{VISA.map((v) => <tr key={v.months}><td className="font-semibold">{monthsLabel(v.months)}</td><td><bdi className="font-bold text-[var(--leaf)]">{rm(v.total)}</bdi></td><td className="text-[var(--soft)]">≈ <bdi>{eur(v.total)}</bdi></td></tr>)}</tbody></table>
          </div>
          <div>
            <h3 className="text-xl font-semibold mb-3">قبل أن تدفع</h3>
            <ul className="space-y-3 leading-relaxed">
              <li>مكانك مضمون فقط بعد دفع الرسوم كاملة قبل بداية الدورة.</li>
              <li>الرسوم المدفوعة لا تُسترجع.</li>
              <li>تاريخ البداية مرتبط بتوفر الأماكن.</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="on-night py-16"><div className="wrap">
        <h2 className="h2 mb-2">13 دورة في 2027</h2>
        <p className="lead mb-8">من الاثنين إلى الجمعة. يمكنك الالتحاق مع بداية أي دورة.</p>
        <ol className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {TERMS_2027.map(([start, end], i) => (
            <li key={start} className={`rounded-2xl p-4 border ${i === next ? "bg-[var(--lime)] text-[#0c2a12] border-transparent" : "border-white/15"} ${next !== null && i < next ? "opacity-45" : ""}`}>
              <div className="font-heading font-semibold">{formatDay(start)}</div>
              <div className="text-sm opacity-80">إلى {formatDay(end, end.startsWith("2028"))}</div>
              {i === next && <div className="text-sm font-semibold mt-1">الدورة القادمة</div>}
            </li>
          ))}
        </ol>
      </div></section>

      <section className="wrap py-16">
        <h2 className="h2 mb-8">لماذا Cambright؟</h2>
        <div className="grid md:grid-cols-3 gap-8">
          {ABOUT.map(([t, d]) => <div key={t}><h3 className="text-lg font-semibold mb-1.5">{t}</h3><p className="text-[var(--soft)] leading-relaxed">{d}</p></div>)}
        </div>
        <p className="flex items-start gap-2 mt-9"><MapPin size={19} className="mt-1 flex-shrink-0 text-[var(--leaf)]" /><bdi>Level 21, Wisma MCA, 163 Jalan Ampang, 50450 Kuala Lumpur</bdi></p>
      </section>

      <section className="on-mist py-16"><div className="wrap grid lg:grid-cols-[1fr_1.1fr] gap-10 items-start">
        <div>
          <h2 className="h2 mb-3">المخيم الصيفي للأطفال</h2>
          <p className="lead mb-4">للأعمار من 7 إلى 15 سنة: دروس إنجليزية وأنشطة، مع الغداء والكتب وشهادة إتمام.</p>
          <p className="lead mb-6">أسعار ومواعيد 2027 لم يعلنها المعهد بعد. راسلنا ونبلّغك بها فور صدورها.</p>
          <WhatsAppButton size="lg" enquiry={{ package: "Cambright — المخيم الصيفي للأطفال 2027" }}>بلّغوني بأسعار المخيم</WhatsAppButton>
        </div>
        <div className="panel overflow-hidden">
          <h3 className="font-semibold px-4 pt-5 pb-1">يوم في المخيم</h3>
          <table className="price-table"><tbody>{CAMP_DAY.map(([t, a]) => <tr key={t}><td className="whitespace-nowrap w-32 text-[var(--soft)]"><bdi dir="ltr">{t}</bdi></td><td>{a}</td></tr>)}</tbody></table>
        </div>
      </div></section>
    </div>
  );
}
