import { ArrowLeft, Clock, MapPin, BookOpen, Users, DollarSign, GraduationCap } from "lucide-react";
import { useNavigate } from "@/hooks/useNavigate";
import { useSEO } from "@/hooks/useSEO";
import { formatDay, GENERAL_4H, IELTS, nextTermIndex, PRIVATE_TUITION, TERMS_2027 } from "@/data/cambright";
import { eur, rm } from "@/data/universities";


const PLACE = "Wisma MCA، كوالالمبور";
const PROGRAMS = [
  {
    id: "general4" as const, nameAr: "الإنجليزية العامة", name: "General English",
    color: "#16a34a", bg: "from-green-50 to-emerald-50", border: "border-green-200",
    badge: "4 أو 6 ساعات يومياً", badgeBg: "bg-green-600", tagBg: "bg-green-100 text-green-800",
    desc: "القواعد والقراءة والكتابة والاستماع والمحادثة، من الاثنين إلى الجمعة، مع طلاب من جنسيات مختلفة.",
    tags: ["Grammar", "Reading", "Writing", "Listening", "Speaking"],
    duration: "شهر — 12 شهراً", from: GENERAL_4H[0].total, perUnit: "الشهر الأول",
  },
  {
    id: "ielts" as const, nameAr: "تحضير IELTS", name: "IELTS Preparation",
    color: "#5a2a9a", bg: "from-purple-50 to-violet-50", border: "border-purple-200",
    badge: "اختبار تجريبي كل أسبوع", badgeBg: "bg-purple-600", tagBg: "bg-purple-100 text-purple-800",
    desc: "تحضير للمهارات الأربع مع اختبار تجريبي كامل كل أسبوع وتقييم مفصل. Cambright شريك إحالة رسمي لـ IDP IELTS.",
    tags: ["Listening", "Reading", "Writing", "Speaking"],
    duration: "شهر — 6 أشهر", from: IELTS[0].total, perUnit: "الشهر الأول",
  },
  {
    id: "private" as const, nameAr: "الدروس الخاصة", name: "Private Tuition",
    color: "#1a2a6c", bg: "from-blue-50 to-indigo-50", border: "border-blue-300",
    badge: "مدرّس لك وحدك", badgeBg: "bg-[#1a2a6c]", tagBg: "bg-blue-100 text-blue-900",
    desc: "حصص فردية حسب مستواك وهدفك، بباقة 20 أو 40 ساعة.",
    tags: ["20 ساعة", "40 ساعة"],
    duration: "20 أو 40 ساعة", from: PRIVATE_TUITION[0].total, perUnit: "20 ساعة",
  },
];

const WHY = [
  { icon: <DollarSign size={20} />, title: "سعر واضح", desc: "الإجمالي يشمل التسجيل والكتب وضريبة SST 6%" },
  { icon: <Users size={20} />, title: "بيئة دولية", desc: "تتحدث الإنجليزية يومياً مع طلاب من جنسيات مختلفة" },
  { icon: <GraduationCap size={20} />, title: "التأشيرة علينا", desc: "لا تحتاجها لأقل من 4 أشهر، وبعدها نتولى إجراءاتها" },
];

export default function InstituteListPage() {
  const { go } = useNavigate();
  const next = nextTermIndex();

  useSEO({
    title: "دراسة الإنجليزية في ماليزيا 2027 — معهد Cambright | Algeria2Malaysia",
    description: "تعلّم الإنجليزية في قلب كوالالمبور مع Cambright International Language Centre: إنجليزية عامة، تحضير IELTS ودروس خاصة، بأسعار ومواعيد 2027.",
    canonicalPath: "/institutes",
    keywords: "معهد لغة انجليزية ماليزيا، IELTS ماليزيا، كورس انجليزي كوالالمبور، Cambright",
  });

  return (
    <div className="min-h-screen bg-[#fafafa]" dir="rtl">

      {/* ── Hero ── */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#0a2e14] via-[#0f4d22] to-[#166534] text-white pt-24 pb-20 px-4">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-0 w-[400px] h-[400px] bg-green-400/8 rounded-full blur-3xl -translate-y-1/2" />
          <div className="absolute bottom-0 right-0 w-[350px] h-[350px] bg-emerald-300/8 rounded-full blur-3xl translate-y-1/2" />
          <div className="absolute inset-0 opacity-[0.025]" style={{ backgroundImage: "radial-gradient(circle, rgba(255,255,255,.8) 1px, transparent 1px)", backgroundSize: "28px 28px" }} />
        </div>
        <div className="relative z-10 max-w-3xl mx-auto text-center">
          <button onClick={() => go("home")} className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/18 border border-white/20 text-white/85 hover:text-white text-sm font-medium px-4 py-2 rounded-full mb-8 transition-all">
            <ArrowLeft size={14} className="rotate-180" />
            الصفحة الرئيسية
          </button>
          <div className="inline-flex items-center gap-2 bg-white/12 border border-white/20 rounded-full px-4 py-1.5 text-sm font-semibold text-green-200 mb-5">
            <BookOpen size={14} />
            Cambright International Language Centre
          </div>
          <h1 className="text-4xl md:text-5xl font-black mb-4 leading-tight">
            تعلّم اللغة الإنجليزية<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-l from-green-200 to-emerald-100">في كوالالمبور 2027</span>
          </h1>
          <p className="text-green-100/80 text-lg max-w-xl mx-auto mb-8 leading-relaxed">
            إنجليزية عامة، تحضير IELTS ودروس خاصة في معهد Cambright{next !== null && ` — الدورة القادمة يوم ${formatDay(TERMS_2027[next][0], true)}`}
          </p>
          <div className="flex flex-wrap gap-3 justify-center">
            <button
              onClick={() => go("home", { scrollTo: "institutes" })}
              className="inline-flex items-center gap-2 bg-white text-green-800 hover:bg-green-50 px-6 py-3 rounded-full font-bold text-sm shadow-lg hover:-translate-y-0.5 transition-all"
            >
              اختر برنامجك المناسب
            </button>
            <button onClick={() => go("apply", { type: "institute" })}
              className="inline-flex items-center gap-2 bg-white/15 hover:bg-white/25 border border-white/25 text-white px-6 py-3 rounded-full font-semibold text-sm transition-all">
              عبّئ فورم التسجيل
            </button>
          </div>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-4 py-12 space-y-6">

        {/* Why section */}
        <div className="grid md:grid-cols-3 gap-4 mb-8">
          {WHY.map((w) => (
            <div key={w.title} className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm hover:shadow-md hover:border-green-200 transition-all group">
              <div className="w-10 h-10 rounded-xl bg-green-50 text-green-600 flex items-center justify-center mb-3 group-hover:bg-green-600 group-hover:text-white transition-colors">
                {w.icon}
              </div>
              <div className="font-bold text-gray-900 text-sm mb-1">{w.title}</div>
              <div className="text-gray-500 text-xs leading-relaxed">{w.desc}</div>
            </div>
          ))}
        </div>

        {/* Section title */}
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-2xl font-black text-gray-900">برامج معهد Cambright</h2>
          <span className="text-sm text-gray-400">أسعار 2027</span>
        </div>

        {/* Institute cards */}
        <div className="space-y-5">
          {PROGRAMS.map((inst) => (
            <article
              key={inst.id}
              className={`bg-white rounded-3xl border ${inst.border} shadow-[0_4px_20px_-4px_rgba(0,0,0,.07)] overflow-hidden hover:shadow-[0_8px_32px_-6px_rgba(0,0,0,.12)] transition-shadow duration-300`}
            >
              {/* Card header */}
              <div className={`relative bg-gradient-to-l ${inst.bg} px-6 py-5 border-b ${inst.border}`}>
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                  <div className={`w-16 h-12 bg-white rounded-xl border ${inst.border} shadow-sm flex items-center justify-center overflow-hidden flex-shrink-0 p-1.5`}>
                    <img src="/cambright-logo.webp" alt="Cambright" className="max-w-full max-h-full object-contain" />
                  </div>
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <h3 className="font-black text-gray-900 text-lg">{inst.nameAr}</h3>
                      <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full text-white ${inst.badgeBg}`}>{inst.badge}</span>
                    </div>
                    <p className="text-gray-500 text-xs">{inst.name} — معهد Cambright</p>
                  </div>
                </div>
              </div>

              {/* Card body */}
              <div className="p-6">
                <p className="text-gray-600 text-sm mb-4 leading-relaxed">{inst.desc}</p>

                <div className="flex flex-wrap gap-1.5 mb-5">
                  {inst.tags.map((p) => (
                    <span key={p} className={`${inst.tagBg} text-xs font-semibold px-3 py-1 rounded-full`}>{p}</span>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex gap-5 text-sm text-gray-500">
                    <span className="flex items-center gap-1.5"><Clock size={13} />{inst.duration}</span>
                    <span className="flex items-center gap-1.5"><MapPin size={13} />{PLACE}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div className="text-[11px] text-gray-400 mb-0.5">يبدأ من</div>
                      <div className="font-black text-gray-900 text-lg leading-none"><bdi>{rm(inst.from)}</bdi></div>
                      <div className="text-[11px] text-gray-400">{inst.perUnit} · ≈ <bdi>{eur(inst.from)}</bdi></div>
                    </div>
                    <button
                      onClick={() => go("cambright-institute", { program: inst.id })}
                      style={{ backgroundColor: inst.color }}
                      className="flex items-center gap-1.5 text-white font-bold text-sm px-5 py-2.5 rounded-full hover:opacity-90 hover:-translate-y-0.5 transition-all shadow-md"
                    >
                      عرض التفاصيل
                      <ArrowLeft size={14} />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* Bottom CTA */}
        <div className="bg-gradient-to-br from-[#0a2e14] via-[#0f4d22] to-[#166534] rounded-3xl p-8 text-white text-center">
          <div className="text-2xl font-black mb-2">لا تعرف أي برنامج يناسبك؟</div>
          <p className="text-green-100/80 text-sm mb-6 max-w-sm mx-auto leading-relaxed">أجب على 3 أسئلة قصيرة ونحدد لك البرنامج وسعره بناءً على هدفك ومدة إقامتك</p>
          <div className="flex flex-col sm:flex-row justify-center gap-3">
            <button
              onClick={() => go("home", { scrollTo: "institutes" })}
              className="bg-white text-green-800 hover:bg-green-50 font-bold px-6 py-3 rounded-full text-sm hover:-translate-y-0.5 transition-all shadow-lg"
            >
              ابدأ الاختبار السريع
            </button>
            <button
              onClick={() => go("universities")}
              className="bg-white/15 hover:bg-white/25 border border-white/25 text-white font-bold px-6 py-3 rounded-full text-sm transition-all"
            >
              استكشف الجامعات
            </button>
          </div>
        </div>

        {/* Discover more */}
        <div className="grid sm:grid-cols-2 gap-4">
          <button onClick={() => go("universities")} className="bg-white border border-gray-100 rounded-2xl p-5 text-right hover:border-green-300 hover:bg-green-50 transition-all group shadow-sm">
            <div className="font-bold text-gray-900 mb-1 group-hover:text-green-700 flex items-center gap-2">
              <span>🎓</span> الجامعات الماليزية
            </div>
            <div className="text-gray-500 text-sm">12 جامعة شريكة — تخصصات هندسة، أعمال، طب وأكثر</div>
          </button>
          <button onClick={() => go("blog")} className="bg-white border border-gray-100 rounded-2xl p-5 text-right hover:border-green-300 hover:bg-green-50 transition-all group shadow-sm">
            <div className="font-bold text-gray-900 mb-1 group-hover:text-green-700 flex items-center gap-2">
              <span>📝</span> مقالات ونصائح
            </div>
            <div className="text-gray-500 text-sm">كل ما تحتاج معرفته عن الدراسة في ماليزيا</div>
          </button>
        </div>
      </div>
    </div>
  );
}
