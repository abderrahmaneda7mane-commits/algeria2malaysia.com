import { useEffect } from "react";
import { ArrowLeft, ChevronDown, FileCheck, Globe, GraduationCap, Home, Plane, Shield, Wallet, type LucideIcon } from "lucide-react";
import { getNavState } from "@/hooks/useNavigate";
import { useReveal } from "@/hooks/useReveal";
import { useSEO } from "@/hooks/useSEO";
import { eur, headlinePrice, levelPrice, rm, UNIVERSITIES } from "@/data/universities";
import { GENERAL_4H, GENERAL_6H, IELTS } from "@/data/cambright";
import ParallaxImage from "@/components/effects/ParallaxImage";
import TextReveal from "@/components/effects/TextReveal";
import PageLink from "@/components/shared/PageLink";
import PriceDisclaimer from "@/components/shared/PriceDisclaimer";
import UniversityCard from "@/components/shared/UniversityCard";
import { WhatsAppButton } from "@/components/shared/WhatsApp";
import Journey from "./Journey";

/* First-year bachelor range across the universities, from data/price-summary.json */
const bachelors = UNIVERSITIES.flatMap((u) => { const p = levelPrice(u.dbId, "bachelor"); return p?.min ? [p.min, p.max!] : []; });
const FROM = Math.min(...bachelors);
const TO = Math.max(...bachelors);

/* Three cards on the home page: the universities with a known price, cheapest first */
const FEATURED = [...UNIVERSITIES]
  .sort((a, b) => (headlinePrice(a.dbId)?.rm ?? Infinity) - (headlinePrice(b.dbId)?.rm ?? Infinity))
  .slice(0, 3);

const WHY = [
  { icon: Wallet, title: "تكلفة معقولة", text: "الدراسة والمعيشة أقل بكثير من أوروبا وأمريكا." },
  { icon: Globe, title: "الدراسة بالإنجليزية", text: "بشهادات معترف بها دولياً، وجامعات معروفة في التصنيفات." },
  { icon: Shield, title: "بلد مسلم وآمن", text: "الأكل الحلال ونمط الحياة قريبان مما تعودت عليه." },
  { icon: Plane, title: "رحلات مباشرة", text: "منذ 2026 توجد رحلات مباشرة بين الجزائر وماليزيا." },
];

const SERVICES = [
  { icon: GraduationCap, title: "القبول الجامعي", text: "نقدّم ملفك للجامعة أو المعهد ونتابعه حتى خطاب القبول." },
  { icon: FileCheck, title: "التأشيرة", text: "نجهز ملف تأشيرة الطالب ونتابعه حتى الموافقة." },
  { icon: Plane, title: "الاستقبال في المطار", text: "نستقبلك في كوالالمبور ونوصلك إلى سكنك، مع شريحة اتصال محلية." },
  { icon: Home, title: "السكن", text: "نساعدك على إيجاد سكن قريب من جامعتك وفي حدود ميزانيتك." },
];

const COURSES = [
  { name: "إنجليزية عامة، 4 ساعات يومياً", price: GENERAL_4H[0].total },
  { name: "إنجليزية عامة، 6 ساعات يومياً", price: GENERAL_6H[0].total },
  { name: "تحضير IELTS", price: IELTS[0].total },
];

const FAQ = [
  { q: "هل يحتاج الجزائري تأشيرة للدراسة في ماليزيا؟", a: "نعم، الدراسة في الجامعات تحتاج تأشيرة طالب. أما في معاهد اللغة فيمكن الدراسة أول 3 أشهر بدونها، ثم تبدأ إجراءاتها إذا أردت الاستمرار." },
  { q: "كم تكلفة الدراسة في ماليزيا؟", a: `رسوم السنة الأولى في البكالوريوس تبدأ من ${rm(FROM)} (حوالي ${eur(FROM)}) وتصل إلى ${rm(TO)} (حوالي ${eur(TO)}) حسب الجامعة والتخصص، والطب هو الأغلى. السكن والمعيشة يُحسبان فوقها.` },
  { q: "هل ماليزيا مناسبة للطلاب الجزائريين؟", a: "نعم. بلد مسلم وآمن، تكاليفه معقولة، والدراسة فيه بالإنجليزية بشهادات معترف بها دولياً." },
  { q: "ما هي الوثائق المطلوبة؟", a: "شهادة البكالوريا أو الشهادة الجامعية، كشف النقاط، نسخة واضحة من جواز السفر، وصور شخصية بخلفية بيضاء، مع ترجمة الوثائق إلى الإنجليزية. وفي بعض الحالات شهادة لغة مثل IELTS." },
  { q: "كم تستغرق إجراءات القبول؟", a: "أحياناً 3 أيام عمل، خاصة للبكالوريوس، وقد تصل إلى 6 أسابيع حسب الجامعة والتخصص. كلما كان ملفك جاهزاً كانت أسرع." },
  { q: "هل يمكن العمل أثناء الدراسة؟", a: "يمكن العمل بدوام جزئي في فترات معينة خارج وقت الدراسة." },
];

function IconList({ items }: { items: { icon: LucideIcon; title: string; text: string }[] }) {
  const reveal = useReveal();
  return (
    <ul ref={reveal} className="stagger-children grid sm:grid-cols-2 gap-x-10 gap-y-9">
      {items.map(({ icon: Icon, title, text }) => (
        <li key={title}>
          <Icon size={28} className="text-[var(--leaf)] mb-3" strokeWidth={1.6} />
          <h3 className="font-semibold text-lg mb-1">{title}</h3>
          <p className="text-[var(--soft)] leading-relaxed">{text}</p>
        </li>
      ))}
    </ul>
  );
}

export default function HomePage() {
  useSEO({
    title: "Algeria2Malaysia — الدراسة في ماليزيا للجزائريين 2027",
    description: "وكالة Algeria2Malaysia تساعد الطلاب الجزائريين على الدراسة في ماليزيا: 12 جامعة بأسعارها، كورس إنجليزية في كوالالمبور، قبول وتأشيرة واستقبال. استشارة مجانية.",
    canonicalPath: "/",
    keywords: "دراسة في ماليزيا جزائر، الدراسة في ماليزيا 2027، جامعات ماليزيا، معاهد كوالالمبور، Algeria2Malaysia",
  });

  useEffect(() => {
    const id = getNavState().state.scrollTo;
    if (!id) return;
    const t = setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" }), 80);
    return () => clearTimeout(t);
  }, []);

  return (
    <div dir="rtl">
      <Journey />

      {/* ── Universities ── */}
      <section id="universities" className="section on-mist">
        <div className="wrap">
          <div className="section-head">
            <TextReveal text="جامعات بأسعار واضحة" className="h2" />
            <p className="lead">نبدأ بالأرخص. افتح أي جامعة لترى تخصصاتها ورسومها.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">{FEATURED.map((u) => <UniversityCard key={u.id} uni={u} />)}</div>
          <div className="text-center mt-10"><PageLink to="universities" className="btn btn-lg btn-green">كل الجامعات <ArrowLeft size={18} className="go" /></PageLink></div>
          <PriceDisclaimer className="mt-8" />
        </div>
      </section>

      {/* ── Why Malaysia ── */}
      <section id="why" className="section">
        <div className="wrap grid lg:grid-cols-[.85fr_1fr] gap-10 lg:gap-20 items-center">
          <ParallaxImage src="/klcc-sunset.webp" width={900} height={1350} drift={3} position="center 42%" alt="برجا بتروناس وحديقة KLCC في كوالالمبور عند الغروب" className="aspect-[4/5]" />
          <div>
            <TextReveal text="لماذا ماليزيا؟" className="h2 mb-8 lg:mb-10" />
            <IconList items={WHY} />
          </div>
        </div>
      </section>

      {/* ── What the agency does ── */}
      <section id="about" className="section on-mist">
        <div className="wrap grid lg:grid-cols-[.85fr_1fr] gap-10 lg:gap-20 items-center">
          <div>
            <TextReveal text="معك من الملف إلى المطار" className="h2 mb-4" />
            <p className="lead mb-8">نحن Algeria2Malaysia، وكالة دراسية ترافق الطلبة الجزائريين إلى ماليزيا. نختار معك الجامعة حسب معدلك وميزانيتك، ونكمل الباقي.</p>
            <PageLink to="apply" className="btn btn-lg btn-green">ابدأ التسجيل <ArrowLeft size={18} className="go" /></PageLink>
          </div>
          <IconList items={SERVICES} />
        </div>
      </section>

      {/* ── English course ── */}
      <section id="institutes" className="section on-night">
        <div className="wrap grid lg:grid-cols-[.85fr_1fr] gap-10 lg:gap-20 items-center">
          <div>
            <TextReveal text="كورس إنجليزية في كوالالمبور" className="h2 mb-4" />
            <p className="lead mb-8">مع <bdi>Cambright International Language Centre</bdi>. الأسعار لشهر واحد، شاملة الكتب والضريبة.</p>
            <PageLink to="cambright-institute" className="btn btn-lg btn-lime">كل الباقات والمواعيد <ArrowLeft size={18} className="go" /></PageLink>
          </div>
          <ul className="divide-y divide-white/15 border-y border-white/15">
            {COURSES.map((c) => (
              <li key={c.name} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-6">
                <span className="text-lg">{c.name}</span>
                <span><bdi className="num font-heading text-2xl font-bold text-[var(--lime)]">{rm(c.price)}</bdi> <span className="text-sm text-[#b9cdbf]">≈ <bdi className="num">{eur(c.price)}</bdi></span></span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── Costs + FAQ ── */}
      <section id="guide" className="section">
        <div className="wrap grid lg:grid-cols-[.85fr_1fr] gap-12 lg:gap-20 items-start">
          <div>
            <TextReveal text="كم تحتاج من المال؟" className="h2 mb-8" />
            <table className="price-table panel">
              <tbody>
                <tr><td>رسوم البكالوريوس، السنة الأولى</td><td className="font-semibold"><bdi>{eur(FROM)}</bdi> إلى <bdi>{eur(TO)}</bdi> (الطب)</td></tr>
                <tr><td>السكن في الشهر</td><td className="font-semibold"><bdi>150 €</bdi> إلى <bdi>300 €</bdi></td></tr>
                <tr><td>المعيشة في الشهر</td><td className="font-semibold"><bdi>100 €</bdi> إلى <bdi>200 €</bdi></td></tr>
              </tbody>
            </table>
            <p className="text-sm text-[var(--soft)] mt-3">السكن والمعيشة تقديرية وتختلف حسب المدينة ونمط حياتك.</p>
            <PageLink to="blog" className="link inline-block py-3 mt-2">اقرأ المقالات المفصلة</PageLink>
          </div>
          <div id="faq">
            <h2 className="h2 mb-4">أسئلة شائعة</h2>
            {FAQ.map((f) => (
              <details key={f.q} className="faq">
                <summary>{f.q}<ChevronDown size={20} /></summary>
                <p className="text-[var(--soft)] leading-loose pb-5">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ── Contact ── */}
      <section id="contact" className="section on-night">
        <div className="wrap text-center">
          <img src="/logo-round.webp" width={360} height={360} loading="lazy" alt="شعار Algeria2Malaysia" className="w-36 sm:w-44 h-auto mx-auto mb-8" />
          <TextReveal text="ابدأ برسالة واحدة" className="h2 mb-4" />
          <p className="lead mx-auto mb-8">أخبرنا بمعدلك والتخصص الذي تفكر فيه، ونرد عليك خلال 24 ساعة. الاستشارة مجانية.</p>
          <WhatsAppButton size="lg">راسلنا على واتساب</WhatsAppButton>
        </div>
      </section>
    </div>
  );
}
