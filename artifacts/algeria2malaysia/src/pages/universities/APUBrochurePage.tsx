import { useEffect } from "react";
import {
  ShieldCheck, BrainCircuit, CalendarDays, Clock, Languages, BadgePercent,
  MessageCircle, FileText, Plane, CheckCircle2, AlertTriangle, ExternalLink, Wallet,
} from "lucide-react";
import { useSEO } from "@/hooks/useSEO";
import { setNavForceScrolled } from "@/hooks/useNavigate";

/**
 * /apu — one-page brochure the WhatsApp bot sends to undecided leads (grade B).
 * Mobile first (opened from WhatsApp). Prices checked on Unibexs and intakes on apu.edu.my, Dec 2026.
 */

const WA_NUMBER = "601112200603";
const EUR_RATE = 5;
const eur = (rm: number) => Math.round(rm / EUR_RATE).toLocaleString("en-US");
const rm = (n: number) => n.toLocaleString("en-US");

const TUITION = [
  { year: "السنة الأولى", rm: 34900 },
  { year: "السنة الثانية", rm: 36100 },
  { year: "السنة الثالثة", rm: 37500 },
];
const ONE_TIME = [
  { label: "الرسوم الإدارية للجامعة", rm: 7000 },
  { label: "الفيزا والتأمين", rm: 3600 },
  { label: "ضمان المكتبة (يُسترجع)", rm: 1500 },
];
const FIRST_YEAR_TOTAL = TUITION[0].rm + ONE_TIME.reduce((s, f) => s + f.rm, 0);
const TOTAL_TUITION = TUITION.reduce((s, t) => s + t.rm, 0);

const PROGRAMS = [
  {
    key: "Cyber",
    icon: ShieldCheck,
    title: "Cybersecurity",
    full: "Bachelor of Science (Hons) in Computer Science (Cyber Security)",
    text: "تخصص في حماية الأنظمة والشبكات والبيانات، من أكثر المجالات طلباً في سوق العمل.",
    url: "https://www.apu.edu.my/course/bsc-hons-in-computer-science-cyber-security",
    color: "from-sky-600 to-blue-800",
  },
  {
    key: "AI",
    icon: BrainCircuit,
    title: "Artificial Intelligence",
    full: "Bachelor of Computer Science (Hons) Artificial Intelligence",
    text: "تخصص في الذكاء الاصطناعي وتعلّم الآلة وتحليل البيانات، مع أساس قوي في علوم الحاسوب.",
    url: "https://www.apu.edu.my/course/bsc-hons-in-computer-science-ai",
    color: "from-violet-600 to-indigo-800",
  },
];

const FACTS = [
  { icon: Clock, label: "المدة", value: "3 سنوات" },
  { icon: CalendarDays, label: "أقرب دخول", value: "25 مارس 2027" },
  { icon: Languages, label: "الإنجليزية", value: "IELTS 5.0" },
  { icon: BadgePercent, label: "تخفيض", value: "حتى 30%" },
];

const STEPS = [
  { icon: MessageCircle, title: "تواصل معنا على واتساب", text: "نسمعو لك ونجاوبو على كل أسئلتك، مجاناً." },
  { icon: FileText, title: "حضّر الوثائق", text: "جواز سفر صالح + شهادة الباك (ضرورية للتخفيض)." },
  { icon: CheckCircle2, title: "نقدّمو الملف للجامعة", text: "نتابعو معاك الملف حتى يوصل عرض القبول." },
  { icon: Plane, title: "الفيزا والسفر", text: "نرافقوك في إجراءات الفيزا حتى الوصول لماليزيا." },
];

function waLink(text: string) {
  return `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`;
}

export default function APUBrochurePage() {
  useSEO({
    title: "دليل APU 2027 — Cybersecurity و AI | Algeria2Malaysia",
    description: "الدراسة في APU ماليزيا: تخصص Cybersecurity و Artificial Intelligence. الأسعار، مواعيد الدخول 2027، التخفيض حتى 30%، وخطوات التسجيل للطلاب الجزائريين.",
    canonicalPath: "/apu",
    keywords: "APU ماليزيا، Cybersecurity ماليزيا، الذكاء الاصطناعي ماليزيا، الدراسة في ماليزيا 2027",
  });

  useEffect(() => {
    setNavForceScrolled(true);
    window.scrollTo({ top: 0 });
    return () => setNavForceScrolled(false);
  }, []);

  return (
    <div dir="rtl" className="min-h-screen bg-slate-50 pb-28 text-slate-900">
      {/* ── Hero ── */}
      <header className="relative overflow-hidden bg-gradient-to-br from-blue-950 via-blue-900 to-blue-700 px-5 pb-12 pt-24 text-white">
        <div className="pointer-events-none absolute -left-20 -top-20 size-72 rounded-full bg-sky-400/20 blur-3xl" />
        <div className="relative mx-auto max-w-3xl">
          <div className="mb-5 flex items-center gap-3">
            <div className="grid size-14 place-items-center rounded-2xl bg-white p-2 shadow-lg">
              <img src="/logos/apu.png" alt="APU" className="max-h-full max-w-full object-contain" />
            </div>
            <div className="text-sm text-blue-100">
              <div className="font-bold text-white">Asia Pacific University (APU)</div>
              <div>Technology Park Malaysia · كوالالمبور</div>
            </div>
          </div>
          <h1 className="text-3xl font-black leading-tight sm:text-4xl">
            ادرس <span className="text-sky-300">Cybersecurity</span> ولا <span className="text-violet-300">AI</span> في ماليزيا
          </h1>
          <p className="mt-3 text-base leading-7 text-blue-100">
            دليل مختصر من Algeria2Malaysia: التخصصات، الأسعار، مواعيد 2027، وكيفاش تبدا الملف.
          </p>
          <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {FACTS.map((f) => (
              <div key={f.label} className="rounded-xl border border-white/15 bg-white/10 p-3 backdrop-blur">
                <f.icon className="mb-1 size-4 text-sky-300" />
                <div className="text-[11px] text-blue-200">{f.label}</div>
                <div className="text-sm font-bold">{f.value}</div>
              </div>
            ))}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-8 px-5 py-8">
        {/* ── Programs ── */}
        <section>
          <h2 className="mb-3 text-xl font-extrabold">التخصصات</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {PROGRAMS.map((p) => (
              <article key={p.key} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className={`flex items-center gap-2 bg-gradient-to-l ${p.color} px-4 py-3 text-white`}>
                  <p.icon className="size-5" />
                  <h3 className="font-extrabold" dir="ltr">{p.title}</h3>
                </div>
                <div className="space-y-3 p-4">
                  <p className="text-xs leading-5 text-slate-500" dir="ltr">{p.full}</p>
                  <p className="text-sm leading-6 text-slate-700">{p.text}</p>
                  <div className="flex flex-wrap gap-2">
                    <a href={waLink(`APU ${p.key}`)} className="inline-flex items-center gap-1.5 rounded-lg bg-green-600 px-3 py-2 text-sm font-bold text-white">
                      <MessageCircle className="size-4" /> نحب نسجّل
                    </a>
                    <a href={p.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700">
                      صفحة الجامعة <ExternalLink className="size-3.5" />
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* ── Costs ── */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-1 flex items-center gap-2 text-xl font-extrabold">
            <Wallet className="size-5 text-blue-700" /> التكاليف
          </h2>
          <p className="mb-4 text-sm text-slate-500">نفس الأسعار للتخصصين. اليورو تقريبي (1 € = {EUR_RATE} RM).</p>

          <div className="mb-4 rounded-xl bg-blue-50 p-4 text-center">
            <div className="text-sm text-blue-800">مجموع السنة الأولى (دراسة + رسوم البداية)</div>
            <div className="text-3xl font-black text-blue-900">≈ {eur(FIRST_YEAR_TOTAL)} €</div>
            <div className="text-xs text-blue-700" dir="ltr">RM {rm(FIRST_YEAR_TOTAL)}</div>
          </div>

          <h3 className="mb-2 text-sm font-bold text-slate-700">رسوم الدراسة</h3>
          <table className="mb-4 w-full text-sm">
            <tbody>
              {TUITION.map((t) => (
                <tr key={t.year} className="border-b border-slate-100 last:border-0">
                  <td className="py-2">{t.year}</td>
                  <td className="py-2 text-left font-bold" dir="ltr">RM {rm(t.rm)}</td>
                  <td className="py-2 text-left text-slate-500" dir="ltr">≈ {eur(t.rm)} €</td>
                </tr>
              ))}
              <tr className="bg-slate-50 font-bold">
                <td className="py-2 ps-2">المجموع (3 سنوات)</td>
                <td className="py-2 text-left" dir="ltr">RM {rm(TOTAL_TUITION)}</td>
                <td className="py-2 pe-2 text-left" dir="ltr">≈ {eur(TOTAL_TUITION)} €</td>
              </tr>
            </tbody>
          </table>

          <h3 className="mb-2 text-sm font-bold text-slate-700">رسوم تُدفع مرة وحدة في البداية</h3>
          <table className="w-full text-sm">
            <tbody>
              {ONE_TIME.map((f) => (
                <tr key={f.label} className="border-b border-slate-100 last:border-0">
                  <td className="py-2">{f.label}</td>
                  <td className="py-2 text-left font-bold" dir="ltr">RM {rm(f.rm)}</td>
                  <td className="py-2 text-left text-slate-500" dir="ltr">≈ {eur(f.rm)} €</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-4 flex gap-3 rounded-xl border border-green-200 bg-green-50 p-3 text-sm leading-6 text-green-900">
            <BadgePercent className="mt-0.5 size-5 shrink-0" />
            <p>
              <b>تخفيض حتى 30%</b> على رسوم الدراسة للطلاب الدوليين، بشرط تقديم شهادة الباك الرسمية مع الملف.
              النسبة النهائية تحددها الجامعة.
            </p>
          </div>
        </section>

        {/* ── 2027 prices ── */}
        <section className="flex gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-600" />
          <div>
            <h2 className="mb-1 font-extrabold">ملاحظة على أسعار 2027</h2>
            <p>
              الأسعار ممكن تتبدّل مع بداية 2027، والجامعة مازالت ما بعثتش الأسعار الجديدة (متوقعة خلال شهر تقريباً).
              اللي يبدا الإجراءات دركا عندو فرصة يلحق على الأسعار الحالية.
            </p>
          </div>
        </section>

        {/* ── Intakes ── */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-3 flex items-center gap-2 text-xl font-extrabold">
            <CalendarDays className="size-5 text-blue-700" /> مواعيد الدخول 2027
          </h2>
          <div className="grid grid-cols-3 gap-2 text-center">
            {[["25", "مارس", true], ["06", "جويلية", false], ["28", "سبتمبر", false]].map(([d, m, next]) => (
              <div key={String(m)} className={`rounded-xl p-3 ${next ? "bg-blue-700 text-white" : "bg-slate-100 text-slate-800"}`}>
                <div className="text-2xl font-black">{d}</div>
                <div className="text-sm font-semibold">{m} 2027</div>
                {next && <div className="mt-1 text-[11px] text-blue-100">الأقرب</div>}
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-slate-500">باش تلحق دخول مارس، لازم نبداو الملف هذا الشهر.</p>
        </section>

        {/* ── Steps ── */}
        <section>
          <h2 className="mb-3 text-xl font-extrabold">كيفاش تبدا؟</h2>
          <ol className="space-y-2">
            {STEPS.map((s, i) => (
              <li key={s.title} className="flex gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="grid size-9 shrink-0 place-items-center rounded-full bg-blue-700 text-sm font-black text-white">{i + 1}</div>
                <div>
                  <h3 className="flex items-center gap-1.5 font-bold"><s.icon className="size-4 text-blue-700" /> {s.title}</h3>
                  <p className="text-sm text-slate-600">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <p className="text-center text-xs leading-5 text-slate-400">
          الأسعار حسب آخر تحديث من الجامعة (ديسمبر 2026)، والمواعيد من الموقع الرسمي لـ APU.
          سعر الصرف تقريبي، والمبالغ النهائية تحددها الجامعة.
          <br />Algeria2Malaysia هي مكتب مستقل لمرافقة الطلاب، ماشي الجامعة.
        </p>
      </main>

      {/* ── Sticky WhatsApp ── */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 p-3 backdrop-blur">
        <a
          href={waLink("APU")}
          className="mx-auto flex max-w-3xl items-center justify-center gap-2 rounded-xl bg-green-600 py-3.5 text-base font-extrabold text-white shadow-lg"
        >
          <MessageCircle className="size-5" /> ابدا الملف على واتساب
        </a>
      </div>
    </div>
  );
}
