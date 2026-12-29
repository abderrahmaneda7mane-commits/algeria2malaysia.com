import { useState } from "react";
import { ArrowLeft, MapPin, Clock, CheckCircle, Calendar, Globe, Users, BookOpen, Mic, Star } from "lucide-react";
import { getNavState, useNavigate } from "@/hooks/useNavigate";
import { enquiryLink } from "@/lib/whatsapp";
import { formatDay, monthsLabel, nextTermIndex, PRIVATE_TUITION, PROGRAMS, TERMS_2027, VISA, type CambrightProgram } from "@/data/cambright";
import { useSEO } from "@/hooks/useSEO";
import { useReveal } from "@/hooks/useReveal";

const EUR = (rm: number) => Math.round(rm / 5).toLocaleString();
const RM  = (rm: number) => rm.toLocaleString();

const PRICE_TABS: { id: CambrightProgram; label: string; on: string; note: string; head: string; text: string }[] = [
  { id: "general4", label: "📚 عامة — 4 ساعات", on: "bg-blue-600 border-blue-600", note: "bg-blue-50 border-blue-100 text-blue-800", head: "bg-blue-700", text: "text-blue-700" },
  { id: "general6", label: "⚡ عامة — 6 ساعات", on: "bg-red-600 border-red-600", note: "bg-red-50 border-red-100 text-red-800", head: "bg-red-700", text: "text-red-700" },
  { id: "ielts", label: "🎯 تحضير IELTS", on: "bg-purple-600 border-purple-600", note: "bg-purple-50 border-purple-100 text-purple-800", head: "bg-purple-700", text: "text-purple-700" },
  { id: "private", label: "👤 دروس خاصة", on: "bg-amber-700 border-amber-700", note: "bg-amber-50 border-amber-100 text-amber-900", head: "bg-amber-700", text: "text-amber-800" },
];
const NOTES: Record<CambrightProgram, string> = {
  general4: "4 ساعات يومياً، من الاثنين إلى الجمعة: القواعد والكتابة والقراءة والاستماع والمحادثة.",
  general6: "6 ساعات يومياً، من الاثنين إلى الجمعة. الأنسب لمن يريد التقدم في وقت أقصر.",
  ielts: "يشمل اختباراً تجريبياً كاملاً كل أسبوع مع تقييم مفصل. من ينتقل من مستوى Intermediate إلى Advanced خلال الدورة يدفع فرق المواد: 150 RM.",
  private: "حصص فردية مع مدرّس لك وحدك، بباقة 20 أو 40 ساعة.",
};

const TABS = ["📚 الأسعار", "📅 مواعيد 2027", "☀️ مخيم الأطفال", "🏛️ عن المعهد"];

export default function CambrightPage() {
  const { go } = useNavigate();
  const reveal = useReveal();
  const [tab, setTab] = useState(0);
  const [activeProgram, setActiveProgram] = useState<CambrightProgram>(() => getNavState().state.program ?? "general4");

  useSEO({
    title: "معهد Cambright كوالالمبور — أسعار ومواعيد 2027 | Algeria2Malaysia",
    description: "أسعار Cambright International Language Centre لسنة 2027: إنجليزية عامة 4 و6 ساعات من شهر إلى 12 شهراً، تحضير IELTS، دروس خاصة، رسوم التأشيرة ومواعيد الدورات.",
    canonicalPath: "/english-course-cambright-klcc",
    keywords: "Cambright Language Center، معهد لغة كوالالمبور، IELTS ماليزيا، سامر كامب أطفال، كورس انجليزي KLCC",
  });

  const look = PRICE_TABS.find((p) => p.id === activeProgram)!;
  const priceData = PROGRAMS[activeProgram].rows?.map((r) => ({ key: r.months, label: monthsLabel(r.months), total: r.total }))
    ?? PRIVATE_TUITION.map((p) => ({ key: p.hours, label: `${p.hours} ساعة`, total: p.total }));
  const next = nextTermIndex();

  return (
    <div ref={reveal} className="section-reveal min-h-screen bg-[#f8fafc]" dir="rtl">

      {/* ── Hero ── */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#1a2a6c] via-[#1e3a8a] to-[#b21f1f] text-white pt-20 pb-10 px-4">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 right-0 w-96 h-96 bg-white/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4" />
          <div className="absolute bottom-0 left-0 w-80 h-80 bg-white/5 rounded-full blur-3xl translate-y-1/2 -translate-x-1/4" />
          <div className="absolute inset-0 opacity-[0.025]" style={{ backgroundImage: "radial-gradient(circle, rgba(255,255,255,.8) 1px, transparent 1px)", backgroundSize: "24px 24px" }} />
        </div>
        <div className="relative max-w-4xl mx-auto">
          <button
            onClick={() => go("home", { scrollTo: "institutes" })}
            className="flex items-center gap-2 bg-white/15 hover:bg-white/25 text-white font-semibold text-sm px-4 py-2 rounded-xl transition-all mb-8 group border border-white/25"
          >
            <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
            <span>العودة للرئيسية</span>
          </button>

          <div className="flex items-center gap-5 mb-6">
            <div className="w-20 h-20 bg-white rounded-2xl flex items-center justify-center flex-shrink-0 p-2 shadow-xl">
              <img src="/cambright-logo.webp" alt="Cambright" className="max-w-full max-h-full object-contain" />
            </div>
            <div>
              <div className="flex flex-wrap gap-2 mb-2">
                <span className="bg-white/20 text-white text-xs font-bold px-3 py-1 rounded-full">CILC</span>
                <span className="bg-yellow-400 text-yellow-900 text-xs font-bold px-3 py-1 rounded-full">Wisma MCA — KLCC</span>
                <span className="bg-green-400 text-green-900 text-xs font-bold px-3 py-1 rounded-full">دولي 🌍</span>
              </div>
              <h1 className="text-2xl md:text-3xl font-black leading-tight">Cambright International Language Centre</h1>
              <p className="text-white/70 text-sm mt-1">معهد لغة إنجليزية دولي — بيئة متعددة الجنسيات بأقل نسبة عربية</p>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
            {[
              { icon: <Clock size={14} />, text: "4 برامج متاحة" },
              { icon: <Calendar size={14} />, text: "13 دورة في 2027" },
              { icon: <MapPin size={14} />, text: "Wisma MCA، KLCC" },
              { icon: <Globe size={14} />, text: "بيئة دولية 🌍" },
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-2 bg-white/10 border border-white/15 rounded-xl px-3 py-2 text-sm backdrop-blur-sm">
                <span className="text-white/70">{item.icon}</span>
                <span className="text-white/90 font-medium">{item.text}</span>
              </div>
            ))}
          </div>

          {/* Tabs */}
          <div className="flex gap-1 overflow-x-auto -mb-10 pb-0">
            {TABS.map((t, i) => (
              <button
                key={t}
                onClick={() => setTab(i)}
                className={`whitespace-nowrap text-xs sm:text-sm font-bold px-4 py-2.5 rounded-t-xl transition-all flex-shrink-0 ${
                  tab === i
                    ? "bg-white text-[#1a2a6c]"
                    : "text-white/70 hover:text-white hover:bg-white/10"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-6">

        {/* ── Tab 0: Prices ── */}
        {tab === 0 && (
          <div className="space-y-6">
            {/* Program selector */}
            <div className="bg-white rounded-2xl border border-gray-200 p-5">
              <h2 className="font-black text-gray-900 text-lg mb-4">اختر البرنامج لعرض الأسعار</h2>
              <div className="grid grid-cols-2 gap-3 mb-5">
                {PRICE_TABS.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setActiveProgram(p.id)}
                    className={`rounded-xl p-3 border-2 text-sm font-bold transition-all ${activeProgram === p.id ? `${p.on} text-white` : "bg-white text-gray-700 border-gray-200 hover:border-gray-300"}`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              <div className={`rounded-xl p-3 mb-4 text-sm border ${look.note}`}>
                <strong>{PROGRAMS[activeProgram].name}:</strong> {NOTES[activeProgram]}
              </div>

              {/* Price table */}
              <div className="overflow-x-auto rounded-xl border border-gray-200">
                <table className="w-full text-sm">
                  <thead>
                    <tr className={`${look.head} text-white`}>
                      <th className="px-4 py-3 text-right font-bold">المدة</th>
                      <th className="px-4 py-3 text-center font-bold">الإجمالي (شامل SST)</th>
                      <th className="px-4 py-3 text-center font-bold">بالأورو</th>
                    </tr>
                  </thead>
                  <tbody>
                    {priceData.map((row, i) => (
                      <tr key={row.key} className={i % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                        <td className="px-4 py-3 font-bold text-gray-900">
                          {row.label}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className={`font-black text-base ${look.text}`}>
                            {RM(row.total)} RM
                          </span>
                        </td>
                        <td className="px-2 sm:px-4 py-3 text-center text-gray-500 whitespace-nowrap">≈ {EUR(row.total)} €</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-gray-400 text-xs mt-2">* أسعار 2027 بالرينغيت الماليزي (RM). الإجمالي يشمل التسجيل (150 RM){activeProgram === "private" ? "" : " والكتب"} وضريبة SST 6%.</p>
            </div>

            {/* Visa */}
            <div className="bg-white rounded-2xl border border-gray-200 p-5">
              <h2 className="font-black text-gray-900 text-lg mb-4 flex items-center gap-2">
                <Calendar size={20} className="text-[#1a2a6c]" />
                رسوم التأشيرة الدراسية
              </h2>
              <p className="text-gray-500 text-sm mb-4">تحتاجها إذا كانت دراستك 4 أشهر أو أكثر.</p>
              <div className="grid sm:grid-cols-2 gap-3">
                {VISA.map((v) => (
                  <div key={v.months} className="bg-[#1a2a6c]/5 border border-[#1a2a6c]/20 rounded-xl p-4 flex items-center justify-between">
                    <div>
                      <div className="font-bold text-[#1a2a6c]">{monthsLabel(v.months)}</div>
                      <div className="text-gray-500 text-xs mt-0.5">منفصلة عن الكورس، بلا ضريبة</div>
                    </div>
                    <div className="text-right">
                      <div className="font-black text-[#b21f1f] text-xl">{RM(v.total)} RM</div>
                      <div className="text-gray-400 text-xs">≈ {EUR(v.total)} €</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── Tab 1: 2027 terms ── */}
        {tab === 1 && (
          <div className="bg-white rounded-2xl border border-gray-200 p-5">
            <h2 className="font-black text-gray-900 text-lg mb-1">13 دورة في 2027</h2>
            <p className="text-gray-500 text-sm mb-5">من الاثنين إلى الجمعة. يمكنك الالتحاق مع بداية أي دورة حسب توفر الأماكن.</p>
            <ol className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {TERMS_2027.map(([start, end], i) => (
                <li key={start} className={`rounded-xl p-3 border ${i === next ? "bg-[#1a2a6c] border-[#1a2a6c] text-white" : "bg-blue-50 border-blue-100 text-gray-900"} ${next !== null && i < next ? "opacity-50" : ""}`}>
                  <div className="font-black text-sm">{formatDay(start)}</div>
                  <div className={`text-xs mt-0.5 ${i === next ? "text-white/80" : "text-gray-500"}`}>إلى {formatDay(end, end.startsWith("2028"))}</div>
                  {i === next && <div className="text-xs font-bold mt-1.5">الدورة القادمة</div>}
                </li>
              ))}
            </ol>
          </div>
        )}

        {/* ── Tab 2: Summer Camp ── */}
        {tab === 2 && (
          <div className="space-y-6">
            <div className="bg-gradient-to-br from-orange-50 to-yellow-50 border border-orange-200 rounded-2xl p-5">
              <div className="flex items-center gap-3 mb-4">
                <span className="text-4xl">☀️</span>
                <div>
                  <h2 className="font-black text-gray-900 text-xl">المخيم الصيفي للأطفال في Cambright</h2>
                  <p className="text-orange-700 text-sm font-semibold">للأعمار من 7 إلى 15 سنة — بيئة دولية متعددة الجنسيات</p>
                </div>
              </div>

              <p className="text-gray-700 text-sm leading-relaxed mb-4">أسعار ومواعيد 2027 لم يعلنها المعهد بعد. راسلنا ونبلّغك بها فور صدورها.</p>
              <a href={enquiryLink({ package: "Cambright — المخيم الصيفي للأطفال 2027" })} target="_blank" rel="noopener noreferrer"
                className="inline-block bg-orange-700 hover:bg-orange-800 text-white text-sm font-bold rounded-xl px-5 py-3 transition-colors">
                بلّغوني بأسعار المخيم
              </a>
            </div>

            {/* Daily schedule */}
            <div className="bg-white rounded-2xl border border-gray-200 p-5">
              <h3 className="font-black text-gray-900 text-lg mb-4">البرنامج اليومي</h3>
              <div className="space-y-2">
                {[
                  { time: "09:30 – 10:00", activity: "تمارين خفيفة وألعاب صباحية", color: "bg-green-50 border-green-200" },
                  { time: "10:00 – 11:30", activity: "مراجعة الواجبات ودراسة الدروس", color: "bg-blue-50 border-blue-200" },
                  { time: "11:30 – 11:45", activity: "استراحة خفيفة (سناك)", color: "bg-yellow-50 border-yellow-200" },
                  { time: "11:45 – 13:00", activity: "أنشطة إنجليزية ممتعة (تمثيل أدوار، قصص، ألعاب)", color: "bg-purple-50 border-purple-200" },
                  { time: "13:00 – 13:45", activity: "استراحة الغداء", color: "bg-orange-50 border-orange-200" },
                  { time: "13:45 – 15:00", activity: "أنشطة يدوية وإبداعية + عروض تفاعلية", color: "bg-pink-50 border-pink-200" },
                  { time: "15:00 – 15:30", activity: "تقييم اليوم واسترخاء", color: "bg-teal-50 border-teal-200" },
                ].map((s) => (
                  <div key={s.time} className={`flex items-center gap-3 rounded-xl p-3 border ${s.color}`}>
                    <div className="text-xs font-bold text-gray-600 w-28 flex-shrink-0 font-mono">{s.time}</div>
                    <div className="text-sm text-gray-800">{s.activity}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* What's included */}
            <div className="bg-white rounded-2xl border border-gray-200 p-5">
              <h3 className="font-black text-gray-900 text-lg mb-4">ما يشمله المخيم</h3>
              <div className="grid sm:grid-cols-2 gap-2">
                {[
                  "دروس اللغة الإنجليزية طوال البرنامج",
                  "وجبة غداء يومية",
                  "كتب تعليمية",
                  "قميص خاص بالبرنامج (T-shirt)",
                  "حقيبة قماشية (Tote Bag)",
                  "شهادة إتمام البرنامج",
                  "اختبار تحديد المستوى (Placement Test)",
                  "دفتر للدراسة (Notebook)",
                  "صلصال للأنشطة الإبداعية (Play Doh)",
                  "أقلام تلوين ورق وخشب",
                  "ممحاة ومبراة",
                ].map((item) => (
                  <div key={item} className="flex items-center gap-2 text-sm text-gray-700">
                    <CheckCircle size={14} className="text-green-500 flex-shrink-0" />
                    {item}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── Tab 3: About ── */}
        {tab === 3 && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-gray-200 p-5">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-16 h-16 bg-[#1a2a6c]/5 rounded-2xl flex items-center justify-center overflow-hidden">
                  <img src="/cambright-logo.webp" alt="Cambright" className="max-w-full max-h-full object-contain p-1" />
                </div>
                <div>
                  <h2 className="font-black text-gray-900 text-xl">Cambright International Language Centre</h2>
                  <p className="text-gray-500 text-sm">C.I.L.C — Cambright International Language Centre</p>
                </div>
              </div>

              <p className="text-gray-700 text-sm leading-relaxed mb-4">
                Cambright هو معهد لغة إنجليزية دولي يقع في قلب كوالالمبور (Wisma MCA – منطقة KLCC)، يتميز ببيئة متعددة الجنسيات حيث يدرس طلاب من دول مختلفة حول العالم. هذا يجعله الخيار الأمثل لمن يريد تحسين الإنجليزية بشكل طبيعي وسريع بعيداً عن الجو العربي.
              </p>

              <div className="grid sm:grid-cols-2 gap-4 mb-5">
                {[
                  { icon: <Globe size={18} />,     title: "بيئة دولية حقيقية",       desc: "طلاب من جنسيات مختلفة — الإنجليزية لغة التواصل الوحيدة" },
                  { icon: <Mic size={18} />,        title: "تركيز على المحادثة",       desc: "منهج متخصص في تطوير مهارات الكلام والتواصل اليومي" },
                  { icon: <BookOpen size={18} />,   title: "IELTS", desc: "شريك إحالة رسمي لـ IDP IELTS، فتسجّل للاختبار الرسمي عن طريقه" },
                  { icon: <MapPin size={18} />,     title: "موقع استراتيجي",           desc: "Wisma MCA — منطقة KLCC في قلب كوالالمبور" },
                ].map((f) => (
                  <div key={f.title} className="flex gap-3 p-3 bg-[#1a2a6c]/5 rounded-xl">
                    <div className="w-8 h-8 bg-[#1a2a6c]/10 rounded-lg flex items-center justify-center flex-shrink-0 text-[#1a2a6c]">
                      {f.icon}
                    </div>
                    <div>
                      <div className="font-bold text-gray-900 text-sm">{f.title}</div>
                      <div className="text-gray-500 text-xs mt-0.5">{f.desc}</div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-2 text-sm text-gray-600 bg-gray-50 rounded-xl p-3">
                <MapPin size={16} className="text-[#b21f1f] flex-shrink-0" />
                <span>Level 21, Wisma MCA, 163 Jalan Ampang, 50450 Kuala Lumpur</span>
              </div>
            </div>

            {/* Why Cambright */}
            <div className="bg-gradient-to-br from-[#1a2a6c] to-[#b21f1f] rounded-2xl p-5 text-white">
              <h3 className="font-black text-xl mb-4">لماذا Cambright للجزائريين؟</h3>
              <div className="space-y-3">
                {[
                  { icon: "🌍", text: "بيئة دولية حقيقية — لن تجد نفسك محاطاً بالعرب فقط، مما يجبرك على التحدث بالإنجليزية دائماً" },
                  { icon: "⚡", text: "تطور سريع في المحادثة — التحدث مع جنسيات مختلفة يطور نطقك وثقتك بشكل لا يقارن" },
                  { icon: "📍", text: "موقع مميز في KLCC — في قلب كوالالمبور مع سهولة التنقل والحياة اليومية" },
                  { icon: "👨‍👩‍👧", text: "مخيم صيفي للأطفال من 7 إلى 15 سنة، يجمع الدروس والأنشطة" },
                  { icon: "📚", text: "تحضير IELTS باختبار تجريبي كامل كل أسبوع" },
                ].map((r) => (
                  <div key={r.text} className="flex gap-3 items-start">
                    <span className="text-xl flex-shrink-0">{r.icon}</span>
                    <p className="text-white/90 text-sm leading-relaxed">{r.text}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* CTA */}
        <div className="mt-8 bg-gradient-to-br from-[#1a2a6c] to-[#0f1d52] rounded-2xl p-5 text-white">
          <h3 className="font-black text-xl mb-2">جاهز للتسجيل في Cambright؟</h3>
          <p className="text-white/75 text-sm mb-4">فريقنا يساعدك في التسجيل وإجراءات التأشيرة — مجاناً وبدون أي التزام.</p>
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={() => go("apply", { type: "institute", program: activeProgram })}
              className="flex-1 bg-white text-[#1a2a6c] font-black rounded-xl py-3 text-center transition-all hover:bg-blue-50 shadow-lg"
            >
              📝 عبّئ الفورم — مجاناً
            </button>
            <button
              onClick={() => go("universities")}
              className="flex-1 bg-white/15 hover:bg-white/25 border border-white/30 text-white font-bold rounded-xl py-3 text-center transition-all"
            >
              🎓 استكشف الجامعات
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
