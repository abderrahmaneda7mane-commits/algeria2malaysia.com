import { ArrowLeft, CalendarDays, MapPin } from "lucide-react";
import { useSEO } from "@/hooks/useSEO";
import { formatDay, GENERAL_4H, IELTS, nextTermIndex, PRIVATE_TUITION, TERMS_2027 } from "@/data/cambright";
import { rm } from "@/data/universities";
import PageHero from "@/components/shared/PageHero";
import PageLink from "@/components/shared/PageLink";
import PackageFinder from "@/components/shared/PackageFinder";
import { WhatsAppButton } from "@/components/shared/WhatsApp";

const PROGRAMS = [
  { title: "الإنجليزية العامة", text: "4 أو 6 ساعات يومياً، من شهر إلى 12 شهراً.", from: GENERAL_4H[0].total, unit: "للشهر الأول", pkg: "General English" },
  { title: "تحضير IELTS", text: "من شهر إلى 6 أشهر، مع اختبار تجريبي كامل كل أسبوع.", from: IELTS[0].total, unit: "للشهر الأول", pkg: "IELTS Preparation" },
  { title: "الدروس الخاصة", text: "20 أو 40 ساعة مع مدرّس لك وحدك.", from: PRIVATE_TUITION[0].total, unit: "لـ 20 ساعة", pkg: "Private Tuition" },
];

export default function InstituteListPage() {
  useSEO({
    title: "دراسة الإنجليزية في ماليزيا 2027 — معهد Cambright | Algeria2Malaysia",
    description: "تعلّم الإنجليزية في قلب كوالالمبور مع Cambright International Language Centre: إنجليزية عامة، تحضير IELTS ودروس خاصة. أسعار 2027 كاملة وحاسبة تكلفة.",
    canonicalPath: "/institutes",
    keywords: "معهد إنجليزية ماليزيا، كورس إنجليزي كوالالمبور، IELTS ماليزيا، Cambright",
  });
  const next = nextTermIndex();
  return (
    <div dir="rtl">
      <PageHero tone="navy" title="تعلّم الإنجليزية في قلب كوالالمبور"
        lead={<>نعمل مع معهد واحد نعرفه جيداً: <bdi>Cambright International Language Centre</bdi>.</>}
        media={<span className="logo-box w-28 h-24 sm:w-36 sm:h-28 p-2 flex-shrink-0"><img src="/cambright-logo.webp" alt="شعار Cambright" width={140} height={92} /></span>}>
        <div className="flex flex-wrap gap-x-7 gap-y-2 text-[#cbd5f0]">
          <span className="flex items-center gap-2"><MapPin size={17} /><bdi>Wisma MCA, Jalan Ampang</bdi></span>
          {next !== null && <span className="flex items-center gap-2"><CalendarDays size={17} />الدورة القادمة: {formatDay(TERMS_2027[next][0], true)}</span>}
        </div>
      </PageHero>
      <section className="on-mist py-14">
        <div className="wrap">
          <h2 className="h2 mb-2">احسب تكلفة كورسك</h2>
          <p className="lead mb-7">السعر النهائي بكل ما فيه: الدراسة، التسجيل، الكتب والضريبة.</p>
          <PackageFinder />
        </div>
      </section>
      <section className="wrap py-14">
        <h2 className="h2 mb-8">ثلاثة برامج</h2>
        <div className="grid md:grid-cols-3 gap-5">
          {PROGRAMS.map((p) => (
            <div key={p.title} className="panel p-6 flex flex-col">
              <h3 className="text-xl font-semibold">{p.title}</h3>
              <p className="text-[var(--soft)] mt-2 mb-6 leading-relaxed">{p.text}</p>
              <p className="mt-auto text-sm text-[var(--soft)]">من <bdi className="num font-heading text-xl font-bold text-[var(--leaf)]">{rm(p.from)}</bdi> {p.unit}</p>
              <WhatsAppButton size="sm" variant="soft" className="mt-4" enquiry={{ package: `Cambright — ${p.pkg}` }}>اسأل عن البرنامج</WhatsAppButton>
            </div>
          ))}
        </div>
        <PageLink to="cambright-institute" className="btn btn-lg btn-green mt-8">كل الأسعار ومواعيد 2027 <ArrowLeft size={18} className="go" /></PageLink>
      </section>
    </div>
  );
}
