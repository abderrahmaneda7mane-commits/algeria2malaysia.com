import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, Plane, Search } from "lucide-react";
import { navigate } from "@/hooks/useNavigate";
import FlightCanvas, { canRender3D } from "@/components/three/FlightCanvas";
import PageLink from "@/components/shared/PageLink";
import TextReveal from "@/components/effects/TextReveal";
import { WhatsAppButton } from "@/components/shared/WhatsApp";

/* The student's path, told by the flight: Discover → Compare → Choose → Apply → Contact */
const STEPS: { name: string; title: string; text: string; action: ReactNode }[] = [
  { name: "اكتشف", title: "اكتشف 12 جامعة ماليزية", text: "حكومية وخاصة، من Foundation إلى الدكتوراه، مع سعر السنة الأولى والمدة ومواعيد الدخول.",
    action: <PageLink to="universities" className="btn btn-lg btn-lime">تصفح الجامعات <ArrowLeft size={18} className="go" /></PageLink> },
  { name: "قارن", title: "ضع ثلاث جامعات جنباً إلى جنب", text: "نفس الجدول: السعر، المدة، الموقع ونقاط القوة. الفرق واضح من النظرة الأولى.",
    action: <PageLink to="compare" className="btn btn-lg btn-lime">ابدأ المقارنة <ArrowLeft size={18} className="go" /></PageLink> },
  { name: "اختر", title: "اختر التخصص الذي يناسبك", text: "اكتب اسم التخصص بالإنجليزية ونرتب لك الجامعات من الأرخص إلى الأغلى.",
    action: <PageLink to="search" className="btn btn-lg btn-lime">ابحث عن تخصص <ArrowLeft size={18} className="go" /></PageLink> },
  { name: "سجّل", title: "سجّل وأرسل وثائقك", text: "نموذج واحد قصير. نراجع ملفك ونطلب خطاب القبول من الجامعة باسمك.",
    action: <PageLink to="apply" className="btn btn-lg btn-lime">ابدأ التسجيل <ArrowLeft size={18} className="go" /></PageLink> },
  { name: "تواصل", title: "وصلت. بقيت رسالة واتساب واحدة", text: "اسأل عن أي جامعة أو تخصص أو باقة، ونكمل معك القبول والتأشيرة والسكن والاستقبال.",
    action: <WhatsAppButton size="lg">تواصل معنا الآن</WhatsAppButton> },
];

const HERO_END = 0.09;
/** 0 = hero, 1..5 = steps */
const layerAt = (p: number) => (p < HERO_END ? 0 : Math.min(STEPS.length, 1 + Math.floor(((p - HERO_END) / (1 - HERO_END)) * STEPS.length)));

function HeroText() {
  const [q, setQ] = useState("");
  return (
    <div className="wrap w-full">
      <div className="max-w-[33rem]">
        <TextReveal as="h1" text="مستقبلك الدراسي، من الجزائر إلى ماليزيا" className="journey-title" />
        <p className="text-[#cfe0d3] text-base sm:text-lg leading-relaxed mt-4 mb-7">
          نساعدك على اختيار الجامعة، ونتكفل بالقبول والتأشيرة حتى تصل إلى كوالالمبور.
        </p>
        <form role="search" className="journey-search" onSubmit={(e) => { e.preventDefault(); navigate("search", { query: q.trim() }); }}>
          <input value={q} onChange={(e) => setQ(e.target.value)} type="search" enterKeyHint="search" aria-label="اسم التخصص بالإنجليزية" placeholder="مثال: Computer Science" />
          <button className="btn btn-md btn-green" aria-label="ابحث"><Search size={18} /><span className="hidden sm:inline">ابحث</span></button>
        </form>
        <div className="flex flex-wrap gap-3 mt-4">
          <WhatsAppButton size="lg">استشارة مجانية على واتساب</WhatsAppButton>
        </div>
      </div>
    </div>
  );
}

export default function Journey() {
  const section = useRef<HTMLElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const [layer, setLayer] = useState(0);
  const [animated] = useState(canRender3D);

  useEffect(() => {
    if (!animated) return;
    const update = () => {
      const el = section.current;
      if (!el) return;
      const p = Math.min(1, Math.max(0, -el.getBoundingClientRect().top / (el.offsetHeight - window.innerHeight)));
      progress.current = p;
      rail.current?.style.setProperty("--p", String(p));
      setLayer(layerAt(p));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => { window.removeEventListener("scroll", update); window.removeEventListener("resize", update); };
  }, [animated]);

  function goTo(step: number) {
    const el = section.current;
    if (!el) return;
    const p = HERO_END + ((step + 0.5) / STEPS.length) * (1 - HERO_END);
    window.scrollTo({ top: el.offsetTop + p * (el.offsetHeight - window.innerHeight), behavior: "smooth" });
  }

  // Reduced motion or no WebGL: same content, laid out normally.
  if (!animated) {
    return (
      <section id="hero" className="journey journey-static">
        <div className="journey-stage">
          <div className="journey-sky" />
          <div className="wrap relative grid lg:grid-cols-[1.2fr_1fr] gap-10 items-center">
            <div className="-mx-5"><HeroText /></div>
            <img src="/logo-round.webp" width={360} height={360} alt="شعار Algeria2Malaysia" className="w-56 lg:w-80 h-auto mx-auto" />
          </div>
          <ol className="wrap relative grid sm:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-10 mt-16">
            {STEPS.map((s) => (
              <li key={s.name}><h2 className="text-xl font-semibold mb-2">{s.title}</h2><p className="text-[#b9cdbf] leading-relaxed mb-4">{s.text}</p>{s.action}</li>
            ))}
          </ol>
        </div>
      </section>
    );
  }

  return (
    <section id="hero" ref={section} className="journey">
      <div className="journey-stage">
        <div className="journey-sky" />
        <FlightCanvas section={section} progress={progress} />
        <div className="journey-shade" />

        <div className="journey-layer" data-on={layer === 0} data-past={layer > 0} inert={layer !== 0}><HeroText /></div>
        {STEPS.map((s, i) => (
          <div key={s.name} className="journey-layer" data-on={layer === i + 1} data-past={layer > i + 1} inert={layer !== i + 1}>
            <div className="wrap w-full"><div className="max-w-[31rem]">
              <h2 className="journey-step">{s.title}</h2>
              <p className="text-[#cfe0d3] text-base sm:text-lg leading-relaxed mt-4 mb-7">{s.text}</p>
              {s.action}
            </div></div>
          </div>
        ))}

        <div ref={rail} className="journey-rail" data-on={layer > 0} inert={layer === 0}>
          <div className="wrap">
            <div className="flex justify-between mb-3 text-[.8rem] sm:text-sm">
              {STEPS.map((s, i) => (
                <button key={s.name} onClick={() => goTo(i)} aria-current={layer === i + 1 ? "step" : undefined}
                  className={`min-h-10 px-1 sm:px-3 font-semibold ${layer === i + 1 ? "text-[var(--lime)]" : layer > i + 1 ? "text-white" : "text-white/65"}`}>{s.name}</button>
              ))}
            </div>
            <div className="flex items-center gap-3 text-xs font-semibold text-white/80">
              <span>الجزائر</span>
              <div className="rail-line"><div className="rail-fill" /><Plane className="rail-plane -scale-x-100 rotate-45" fill="currentColor" strokeWidth={0} /></div>
              <span>كوالالمبور</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
