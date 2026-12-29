import { useEffect } from "react";
import { ArrowLeft, CheckCircle, GraduationCap, MapPin, BookOpen, BarChart2, ExternalLink, Calendar } from "lucide-react";
import { useNavigate, getNavState } from "@/hooks/useNavigate";
import { useSEO } from "@/hooks/useSEO";
import { useReveal } from "@/hooks/useReveal";
import { enquiryLink } from "@/lib/whatsapp";
import { eur, priceRows, UNIVERSITIES } from "@/data/universities";
import PriceDisclaimer from "@/components/shared/PriceDisclaimer";
import EstimatedTag from "@/components/shared/EstimatedTag";

type AccentKey = "blue"|"purple"|"teal"|"orange"|"green"|"yellow"|"emerald"|"pink"|"indigo"|"sky"|"rose"|"crimson";
const ACCENT: Record<AccentKey, { border: string; badge: string; badgeText: string; text: string; bg: string; ring: string; dot: string }> = {
  blue:    { border:"border-blue-200",   badge:"bg-blue-600",   badgeText:"text-white", text:"text-blue-700",    bg:"bg-blue-50",    ring:"ring-blue-200",    dot:"bg-blue-500"   },
  purple:  { border:"border-purple-200", badge:"bg-purple-600", badgeText:"text-white", text:"text-purple-700",  bg:"bg-purple-50",  ring:"ring-purple-200",  dot:"bg-purple-500" },
  teal:    { border:"border-teal-200",   badge:"bg-teal-600",   badgeText:"text-white", text:"text-teal-700",    bg:"bg-teal-50",    ring:"ring-teal-200",    dot:"bg-teal-500"   },
  orange:  { border:"border-orange-200", badge:"bg-orange-600", badgeText:"text-white", text:"text-orange-700",  bg:"bg-orange-50",  ring:"ring-orange-200",  dot:"bg-orange-500" },
  green:   { border:"border-green-200",  badge:"bg-green-600",  badgeText:"text-white", text:"text-green-700",   bg:"bg-green-50",   ring:"ring-green-200",   dot:"bg-green-500"  },
  yellow:  { border:"border-yellow-200", badge:"bg-yellow-500", badgeText:"text-white", text:"text-yellow-700",  bg:"bg-yellow-50",  ring:"ring-yellow-200",  dot:"bg-yellow-500" },
  emerald: { border:"border-emerald-200",badge:"bg-emerald-600",badgeText:"text-white", text:"text-emerald-700", bg:"bg-emerald-50", ring:"ring-emerald-200", dot:"bg-emerald-500"},
  pink:    { border:"border-pink-200",   badge:"bg-pink-600",   badgeText:"text-white", text:"text-pink-700",    bg:"bg-pink-50",    ring:"ring-pink-200",    dot:"bg-pink-500"   },
  indigo:  { border:"border-indigo-200", badge:"bg-indigo-600", badgeText:"text-white", text:"text-indigo-700",  bg:"bg-indigo-50",  ring:"ring-indigo-200",  dot:"bg-indigo-500" },
  sky:     { border:"border-sky-200",    badge:"bg-sky-600",    badgeText:"text-white", text:"text-sky-700",     bg:"bg-sky-50",     ring:"ring-sky-200",     dot:"bg-sky-500"    },
  rose:    { border:"border-rose-200",   badge:"bg-rose-600",   badgeText:"text-white", text:"text-rose-700",    bg:"bg-rose-50",    ring:"ring-rose-200",    dot:"bg-rose-500"   },
  crimson: { border:"border-red-200",    badge:"bg-red-600",    badgeText:"text-white", text:"text-red-700",     bg:"bg-red-50",     ring:"ring-red-200",     dot:"bg-red-500"    },
};

const UNI_ACCENT: Record<string, AccentKey> = { apu: "blue", taylors: "purple", mmu: "teal", unikl: "orange", lincoln: "green", utp: "yellow", upm: "emerald", utm: "sky", utem: "rose", ucsi: "pink", sunway: "indigo", cityu: "crimson" };

export default function UniversitiesPage() {
  useSEO({
    title: "أفضل الجامعات الماليزية للجزائريين 2027 — Algeria2Malaysia",
    description: "دليل 12 جامعة ماليزية معتمدة: APU، تايلورز، MMU، UniKL، UPM وأكثر. تخصصات هندسة وأعمال وطب بأسعار مناسبة. قبول سريع بدون IELTS.",
    canonicalPath: "/universities",
    keywords: "جامعات ماليزيا، الدراسة في ماليزيا، APU ماليزيا، تايلورز ماليزيا، جامعات للجزائريين",
  });
  const { go } = useNavigate();
  const reveal = useReveal();

  useEffect(() => {
    const { state } = getNavState();
    if (state.scrollTo) {
      const id = state.scrollTo;
      setTimeout(() => { document.getElementById(id)?.scrollIntoView({ behavior: "smooth" }); }, 80);
    }
  }, []);

  return (
    <div className="min-h-screen bg-[#fafafa]" dir="rtl">

      {/* ── Hero ── */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#0a2e14] via-[#0f4d22] to-[#166534] pt-24 pb-20 px-4 text-center">
        {/* BG decorations */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-green-400/8 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4" />
          <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-emerald-300/8 rounded-full blur-3xl translate-y-1/2 -translate-x-1/4" />
          <div className="absolute inset-0 opacity-[0.025]"
            style={{ backgroundImage: "radial-gradient(circle, rgba(255,255,255,.8) 1px, transparent 1px)", backgroundSize: "32px 32px" }} />
        </div>
        <div className="relative z-10 max-w-3xl mx-auto">
          <button
            onClick={() => go("home")}
            className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/18 border border-white/20 text-white/85 hover:text-white text-sm font-medium px-4 py-2 rounded-full mb-8 transition-all"
          >
            <ArrowLeft size={14} className="rotate-180" />
            الصفحة الرئيسية
          </button>
          <div className="inline-flex items-center gap-2 bg-white/12 border border-white/20 rounded-full px-4 py-1.5 text-sm font-semibold text-green-200 mb-5">
            <GraduationCap size={15} />
            جامعاتنا الشريكة
          </div>
          <h1 className="text-4xl md:text-5xl font-black text-white mb-4 leading-tight">
            12 جامعة ماليزية<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-l from-green-200 to-emerald-100">معتمدة ومعترف بها دولياً</span>
          </h1>
          <p className="text-green-100/80 text-lg max-w-xl mx-auto mb-8 leading-relaxed">
            نساعدك على الالتحاق بأفضل الجامعات — استشارة مجانية ونتولى كل الإجراءات من الملف حتى الوصول
          </p>
          <div className="flex flex-wrap gap-3 justify-center">
            <button
              onClick={() => go("compare")}
              className="inline-flex items-center gap-2 bg-white text-green-800 hover:bg-green-50 px-6 py-3 rounded-full font-bold text-sm shadow-lg hover:-translate-y-0.5 transition-all"
            >
              <BarChart2 size={16} />
              قارن بين الجامعات
            </button>
          </div>
        </div>
      </div>

      {/* ── Quick Nav ── */}
      <div className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-gray-100 shadow-[0_2px_8px_-2px_rgba(0,0,0,.06)]">
        <div className="overflow-x-auto py-3 px-4">
          <div className="flex gap-2 min-w-max mx-auto w-fit">
            {UNIVERSITIES.map((u) => (
              <a
                key={u.id}
                href={`#${u.id}`}
                className="px-4 py-1.5 rounded-full text-xs font-bold bg-gray-100 hover:bg-green-600 hover:text-white text-gray-600 transition-all duration-200 whitespace-nowrap"
              >
                {u.name}
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* ── University Sections ── */}
      <div className="max-w-6xl mx-auto px-4 py-12 space-y-10">
        <PriceDisclaimer />

        {UNIVERSITIES.map((uni) => {
          const a = ACCENT[UNI_ACCENT[uni.id]] ?? ACCENT.green;
          return (
            <section ref={reveal} key={uni.id} id={uni.id} className="section-reveal scroll-mt-16">
              <div className={`bg-white rounded-3xl border ${a.border} shadow-[0_4px_24px_-4px_rgba(0,0,0,.08)] overflow-hidden hover:shadow-[0_8px_36px_-6px_rgba(0,0,0,.12)] transition-shadow duration-300`}>

                {/* ── Card Header ── */}
                <div className={`relative px-6 py-5 ${a.bg} border-b ${a.border}`}>
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                    {/* Logo */}
                    <div className={`w-20 h-14 bg-white rounded-xl shadow-sm flex items-center justify-center p-2.5 border ${a.border} flex-shrink-0`}>
                      <img src={uni.logoImg} alt={`${uni.name} logo`} className="max-w-full max-h-full object-contain" loading="lazy" />
                    </div>
                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${a.badge} ${a.badgeText}`}>{uni.badge}</span>
                        <span className="text-xs text-gray-400 bg-white/80 px-2 py-0.5 rounded-full border border-gray-100 flex items-center gap-1">
                          <Calendar size={10} />
                          تأسست {uni.established}
                        </span>
                      </div>
                      <h2 className={`text-xl font-black ${a.text} leading-tight`}>{uni.nameAr}</h2>
                      <p className="text-gray-500 text-xs mt-0.5">{uni.nameFull}</p>
                    </div>
                    {/* Location */}
                    <div className="flex items-center gap-1.5 text-gray-500 text-xs bg-white/80 px-3 py-1.5 rounded-full border border-gray-100 flex-shrink-0">
                      <MapPin size={11} />
                      <span>{uni.location}</span>
                    </div>
                  </div>
                </div>

                {/* ── Card Body ── */}
                <div className="p-6">
                  <div className="grid lg:grid-cols-5 gap-6">

                    {/* Left: Desc + Strengths (2 cols) */}
                    <div className="lg:col-span-2 space-y-5">
                      <p className="text-gray-600 text-[14px] leading-relaxed">{uni.desc}</p>
                      <div>
                        <h4 className="font-bold text-gray-800 text-sm mb-2.5 flex items-center gap-1.5">
                          <div className={`w-4 h-4 rounded-full ${a.badge} flex items-center justify-center`}>
                            <CheckCircle size={10} className="text-white" />
                          </div>
                          مميزات الجامعة
                        </h4>
                        <ul className="space-y-1.5">
                          {uni.strengths.map((s) => (
                            <li key={s} className="flex items-start gap-2 text-[13px] text-gray-700">
                              <div className={`w-1.5 h-1.5 rounded-full ${a.dot} flex-shrink-0 mt-1.5`} />
                              {s}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* Middle: Programs (2 cols) */}
                    <div className="lg:col-span-2">
                      <h4 className="font-bold text-gray-800 text-sm mb-3 flex items-center gap-1.5">
                        <BookOpen size={14} className={a.text} />
                        البرامج المتاحة
                      </h4>
                      <div className="space-y-2">
                        {uni.programs.map((prog) => (
                          <div key={prog.level} className={`${a.bg} rounded-xl p-3 border ${a.border}`}>
                            <div className="flex items-center justify-between mb-1.5">
                              <span className={`font-bold text-[12px] ${a.text}`}>{prog.level}</span>
                              <span className="text-[11px] text-gray-500 bg-white px-2 py-0.5 rounded-full">{prog.duration}</span>
                            </div>
                            <div className="flex flex-wrap gap-1">
                              {prog.specialties.map((sp) => (
                                <span key={sp} className="text-[11px] bg-white text-gray-600 px-2 py-0.5 rounded-lg border border-white/80 shadow-[0_1px_2px_rgba(0,0,0,.04)]">
                                  {sp}
                                </span>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Right: Pricing (1 col) */}
                    <div className="lg:col-span-1">
                      <h4 className="font-bold text-gray-800 text-sm mb-3 flex items-center gap-1">
                        <span className="text-base">💰</span>
                        الرسوم
                      </h4>
                      <div className="rounded-xl overflow-hidden border border-gray-200">
                        <div className="bg-gray-50 px-3 py-2 text-[10px] font-bold text-gray-500 border-b border-gray-200 grid grid-cols-2 gap-2">
                          <span>RM</span>
                          <span>€</span>
                        </div>
                        {priceRows(uni.dbId).map(({ key, label, price }) => (
                          <div key={key} className="px-3 py-2 border-b border-gray-100 last:border-0 hover:bg-gray-50 transition-colors">
                            <div className="text-[10px] font-bold text-gray-600 mb-1 flex flex-wrap items-center gap-1">{label}
                              {price.estimated && <EstimatedTag mixed={price.min !== price.max} />}
                            </div>
                            {price.min == null || price.max == null ? (
                              <span className="text-[11px] text-gray-500">السعر عند الطلب</span>
                            ) : (
                              <div className="grid grid-cols-2 gap-1">
                                <span className="text-[11px] font-bold text-green-700">{[...new Set([price.min, price.max])].map((n) => n.toLocaleString("en-US")).join(" – ")}</span>
                                <span className="text-[11px] font-bold text-blue-600">{[...new Set([price.min, price.max])].map((n) => eur(n).replace(" €", "")).join(" – ")}</span>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                      <p className="text-[10px] text-gray-400 mt-1.5 text-center">رسوم السنة الأولى حسب التخصص</p>
                    </div>
                  </div>

                  {/* ── CTA row ── */}
                  <div className="mt-5 pt-5 border-t border-gray-100 flex flex-wrap gap-2">
                    {uni.coursePage && (
                      <button
                        onClick={() => go(uni.coursePage)}
                        className={`flex items-center gap-1.5 ${a.badge} ${a.badgeText} hover:opacity-90 px-4 py-2 rounded-full text-xs font-bold transition-all shadow-sm hover:-translate-y-0.5`}
                      >
                        <BookOpen size={12} />
                        استعرض التخصصات والأسعار
                      </button>
                    )}
                    <button
                      onClick={() => go("apply", { type: "university", university: uni.name })}
                      className="flex items-center gap-1.5 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-full text-xs font-bold transition-all shadow-sm hover:-translate-y-0.5"
                    >
                      <ExternalLink size={12} />
                      طلب Offer Letter من {uni.name}
                    </button>
                    <a
                      href={enquiryLink({ university: uni.name })}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2 rounded-full text-xs font-bold transition-all"
                    >
                      تواصل عبر واتساب
                    </a>
                  </div>
                </div>
              </div>
            </section>
          );
        })}
      </div>

      {/* ── Bottom CTA ── */}
      <div className="bg-gradient-to-br from-[#0a2e14] via-[#0f4d22] to-[#166534] text-white py-20 px-4 text-center">
        <GraduationCap size={44} className="mx-auto mb-4 text-green-300 opacity-80" />
        <h2 className="text-3xl font-black mb-3">لم تجد ما تبحث عنه؟</h2>
        <p className="text-green-100/80 mb-8 max-w-xl mx-auto text-lg leading-relaxed">
          تواصل معنا مجاناً وسنجد لك أفضل جامعة تناسب وضعك ومستواك وميزانيتك
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            onClick={() => go("apply", { type: "university" })}
            className="inline-flex items-center justify-center gap-2 bg-white text-green-800 hover:bg-green-50 px-8 py-4 rounded-full font-bold text-base shadow-xl hover:-translate-y-0.5 transition-all"
          >
            <span>📄</span>
            اطلب Offer Letter الآن
          </button>
          <a
            href={enquiryLink()}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 border-2 border-white/30 hover:border-white/60 text-white hover:bg-white/10 px-8 py-4 rounded-full font-semibold text-base transition-all"
          >
            تواصل عبر واتساب
          </a>
        </div>
      </div>
    </div>
  );
}
