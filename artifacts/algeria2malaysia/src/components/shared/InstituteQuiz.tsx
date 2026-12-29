import { useState } from "react";
import { ArrowLeft, RotateCcw, CheckCircle, ChevronLeft, Sparkles, Info } from "lucide-react";
import { useNavigate } from "@/hooks/useNavigate";
import { enquiryLink } from "@/lib/whatsapp";
import { eur, rm } from "@/data/universities";
import { monthsLabel, PRIVATE_TUITION, PROGRAMS, VISA, type CambrightProgram } from "@/data/cambright";

/** Three questions → the Cambright programme that fits, with its real 2027 price (data/cambright.ts). */
type Goal = "general" | "ielts" | "private" | "kids";
type Key = "goal" | "hours" | "amount";

interface Option { value: string; label: string; icon: string; desc: string }
interface Step { key: Key; q: string; sub: string; options: Option[] }

const GOAL: Step = {
  key: "goal", q: "ما هدفك الأساسي من الدراسة؟", sub: "اختر ما يصف هدفك بدقة",
  options: [
    { value: "general", label: "تحسين الإنجليزية العامة", icon: "💬", desc: "المحادثة، القواعد، القراءة والكتابة" },
    { value: "ielts", label: "التحضير لاختبار IELTS", icon: "🎯", desc: "للجامعة أو الهجرة، مع اختبار تجريبي كل أسبوع" },
    { value: "private", label: "دروس خاصة", icon: "👤", desc: "مدرّس لك وحدك، 20 أو 40 ساعة" },
    { value: "kids", label: "مخيم صيفي للأطفال", icon: "☀️", desc: "من 7 إلى 15 سنة" },
  ],
};
const HOURS: Step = {
  key: "hours", q: "كم ساعة تريد أن تدرس يومياً؟", sub: "من الاثنين إلى الجمعة",
  options: [
    { value: "4", label: "4 ساعات يومياً", icon: "📚", desc: "وقت كافٍ للمراجعة بعد الدرس" },
    { value: "6", label: "6 ساعات يومياً", icon: "⚡", desc: "الأسرع لمن وقته قصير" },
  ],
};
const VISA_NOTE = "4 أشهر فأكثر تستلزم تأشيرة طالب";
function amountStep(goal: Goal): Step {
  if (goal === "private") {
    return { key: "amount", q: "كم ساعة تحتاج؟", sub: "دروس فردية", options: PRIVATE_TUITION.map((p) => ({ value: String(p.hours), label: `${p.hours} ساعة`, icon: "🕒", desc: `${rm(p.perHour)} للساعة` })) };
  }
  const months = goal === "ielts" ? [1, 2, 3, 6] : [1, 3, 6, 12];
  return { key: "amount", q: "كم مدة الدراسة المتوقعة؟", sub: VISA_NOTE, options: months.map((m) => ({ value: String(m), label: monthsLabel(m), icon: m < 4 ? "📅" : "🗓️", desc: m < 4 ? "لا تحتاج تأشيرة طالب" : "تأشيرة طالب ضرورية، ونتولى إجراءاتها" })) };
}

export default function InstituteQuiz() {
  const { go } = useNavigate();
  const [answers, setAnswers] = useState<Partial<Record<Key, string>>>({});
  const [step, setStep] = useState(0);

  const goal = answers.goal as Goal | undefined;
  const steps = !goal || goal === "general" ? [GOAL, HOURS, amountStep("general")] : goal === "kids" ? [GOAL] : [GOAL, amountStep(goal)];
  const done = !!goal && step >= steps.length;

  function pick(value: string) {
    const key = steps[step].key;
    setAnswers(key === "goal" ? { goal: value } : { ...answers, [key]: value });
    setStep(step + 1);
  }
  function reset() { setAnswers({}); setStep(0); }

  if (done) {
    const picked = steps.map((s) => s.options.find((o) => o.value === answers[s.key])?.label).filter(Boolean);
    const program: CambrightProgram = goal === "general" ? (answers.hours === "6" ? "general6" : "general4") : goal === "ielts" ? "ielts" : "private";
    const amount = Number(answers.amount);
    const total = goal === "kids" ? null
      : program === "private" ? PRIVATE_TUITION.find((p) => p.hours === amount)!.total
      : PROGRAMS[program].rows!.find((r) => r.months === amount)!.total;
    const visa = program !== "private" && amount >= 4 ? VISA.find((v) => v.months >= amount) : undefined;
    const name = goal === "kids" ? "المخيم الصيفي للأطفال" : PROGRAMS[program].name;
    const span = goal === "kids" ? "7 إلى 15 سنة" : program === "private" ? `${amount} ساعة` : monthsLabel(amount);
    return (
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Sparkles size={16} className="text-green-600" />
              <h3 className="font-extrabold text-gray-900 text-lg">البرنامج الأنسب لك</h3>
            </div>
            <div className="flex flex-wrap gap-1.5 mt-1">
              {picked.map((p) => <span key={p} className="bg-green-100 text-green-800 text-xs font-semibold px-2.5 py-0.5 rounded-full">{p}</span>)}
            </div>
          </div>
          <button onClick={reset} className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-700 border border-gray-200 rounded-lg px-3 py-1.5 transition-all hover:border-gray-300 flex-shrink-0">
            <RotateCcw size={12} /> تغيير
          </button>
        </div>

        <div className="rounded-2xl border-2 border-blue-300 overflow-hidden">
          <div className="bg-[#1a2a6c]/5 px-4 py-3 flex items-center gap-3">
            <div className="w-12 h-12 bg-white rounded-xl border border-white/60 shadow-sm flex-shrink-0 overflow-hidden flex items-center justify-center p-1">
              <img src="/cambright-logo.webp" alt="Cambright" className="max-w-full max-h-full object-contain" />
            </div>
            <div className="min-w-0">
              <div className="font-extrabold text-gray-900 text-sm leading-tight">{name}</div>
              <div className="text-gray-500 text-xs mt-0.5">{span} في معهد Cambright، كوالالمبور</div>
            </div>
          </div>
          <div className="px-4 py-4 bg-white">
            {total ? (
              <>
                <div className="flex items-baseline gap-2 mb-1">
                  <span className="text-2xl font-black text-green-700"><bdi>{rm(total)}</bdi></span>
                  <span className="text-gray-500 text-sm">≈ <bdi>{eur(total)}</bdi></span>
                </div>
                <div className="flex gap-2 mb-4">
                  <Info size={14} className="text-gray-400 flex-shrink-0 mt-0.5" />
                  <p className="text-gray-600 text-xs leading-relaxed">
                    سعر 2027، يشمل التسجيل{program === "private" ? "" : " والكتب"} وضريبة SST 6%.
                    {visa && <> تأشيرة الطالب منفصلة: <bdi>{rm(visa.total)}</bdi> ({monthsLabel(visa.months)}).</>}
                  </p>
                </div>
              </>
            ) : (
              <p className="text-gray-600 text-sm leading-relaxed mb-4">لم يعلن المعهد بعد أسعار ومواعيد 2027. راسلنا ونبلّغك بها فور صدورها.</p>
            )}
            <div className="flex flex-wrap gap-2">
              {total != null && (
                <button onClick={() => go("apply", { type: "institute", program, amount })}
                  className="flex-1 min-w-36 bg-green-600 hover:bg-green-700 text-white text-xs font-bold rounded-xl px-3 py-2.5 transition-all flex items-center gap-1 justify-center">
                  سجّل بهذا البرنامج <ChevronLeft size={13} />
                </button>
              )}
              <button onClick={() => go("cambright-institute")}
                className="flex-1 min-w-32 bg-[#1a2a6c] hover:bg-[#0f1d52] text-white text-xs font-bold rounded-xl px-3 py-2.5 transition-all flex items-center gap-1 justify-center">
                عرض التفاصيل <ChevronLeft size={13} />
              </button>
              <a href={enquiryLink({ package: `Cambright — ${name}، ${span}`, price: total, priceNote: "شامل الضريبة" })} target="_blank" rel="noopener noreferrer"
                className="bg-[#0f7a43] hover:bg-[#0b6236] text-white text-xs font-bold rounded-xl px-4 py-2.5 transition-all text-center flex-shrink-0">
                واتساب
              </a>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const current = steps[step];
  const left = steps.length - step - 1;
  return (
    <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
      <div className="h-1.5 bg-gray-100">
        <div className="h-full bg-green-500 transition-all duration-500" style={{ width: `${Math.round((step / steps.length) * 100)}%` }} />
      </div>
      <div className="p-5 sm:p-7">
        <div className="flex items-center gap-2 mb-5">
          {steps.map((s, i) => (
            <div key={s.key} className="flex items-center gap-2">
              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                i < step ? "bg-green-500 text-white" : i === step ? "bg-green-600 text-white ring-2 ring-green-100" : "bg-gray-100 text-gray-400"
              }`}>
                {i < step ? <CheckCircle size={12} /> : i + 1}
              </div>
              {i < steps.length - 1 && <div className={`h-0.5 w-6 rounded ${i < step ? "bg-green-400" : "bg-gray-200"}`} />}
            </div>
          ))}
          <span className="text-xs text-gray-500 mr-auto">{left === 0 ? "آخر سؤال" : left === 1 ? "بقي سؤال واحد" : `بقي ${left} أسئلة`}</span>
        </div>

        <h3 className="text-lg sm:text-xl font-extrabold text-gray-900 mb-0.5">{current.q}</h3>
        <p className="text-gray-500 text-xs sm:text-sm mb-4">{current.sub}</p>

        <div className="grid gap-2">
          {current.options.map((opt) => (
            <button key={opt.value} onClick={() => pick(opt.value)}
              className="flex items-center gap-3 text-right p-3 sm:p-4 rounded-xl sm:rounded-2xl border-2 border-gray-100 hover:border-green-400 hover:bg-green-50 active:bg-green-100 transition-all group w-full">
              <span className="text-lg sm:text-xl flex-shrink-0 w-8 text-center">{opt.icon}</span>
              <span className="flex-1 min-w-0 text-right">
                <span className="block font-bold text-gray-900 group-hover:text-green-700 transition-colors text-sm leading-snug">{opt.label}</span>
                <span className="block text-gray-500 text-xs mt-0.5 leading-snug">{opt.desc}</span>
              </span>
              <ArrowLeft size={14} className="text-gray-300 group-hover:text-green-500 group-hover:-translate-x-1 transition-all flex-shrink-0" />
            </button>
          ))}
        </div>

        {step > 0 && (
          <button onClick={() => setStep(step - 1)}
            className="mt-4 flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-green-700 border border-gray-200 hover:border-green-300 bg-white hover:bg-green-50 px-3 py-1.5 rounded-lg transition-all">
            <ArrowLeft size={13} className="rotate-180" /> السؤال السابق
          </button>
        )}
      </div>
    </div>
  );
}
