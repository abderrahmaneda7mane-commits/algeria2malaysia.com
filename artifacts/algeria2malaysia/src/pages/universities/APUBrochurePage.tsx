import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  AnimatePresence, animate, motion, useInView, useMotionValue, useReducedMotion, useSpring, useTransform,
} from "framer-motion";
import {
  ShieldCheck, BrainCircuit, Coins, CalendarDays, Clock, Languages, BadgePercent, MessageCircle,
  FileText, Plane, CheckCircle2, AlertTriangle, Wallet, Sparkles, Award, Briefcase, GraduationCap,
} from "lucide-react";
import { useSEO } from "@/hooks/useSEO";
import { setNavForceScrolled } from "@/hooks/useNavigate";

/**
 * /apu — brochure the WhatsApp bot sends to undecided leads.
 * Mobile first (opened from WhatsApp), animated, no outbound links: every call to action opens our WhatsApp.
 * Prices checked on the partner catalogue and intakes on apu.edu.my (Dec 2026). Same fees for the three programmes.
 */

import { WHATSAPP_NUMBER as WA_NUMBER } from "@/lib/whatsapp";
const EUR_RATE = 5;
const eur = (rm: number) => Math.round(rm / EUR_RATE).toLocaleString("en-US");
const fmt = (n: number) => n.toLocaleString("en-US");
const wa = (text: string) => `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`;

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
const FIRST_YEAR = TUITION[0].rm + ONE_TIME.reduce((s, f) => s + f.rm, 0);
const TOTAL_TUITION = TUITION.reduce((s, t) => s + t.rm, 0);

type Program = {
  key: string;
  wa: string;
  icon: typeof ShieldCheck;
  title: string;
  ar: string;
  full: string;
  pitch: string;
  learn: string[];
  careers: string[];
  ielts: string;
  badge?: string;
  from: string;
  to: string;
  glow: string;
};

const PROGRAMS: Program[] = [
  {
    key: "cyber", wa: "APU Cyber", icon: ShieldCheck,
    title: "Cybersecurity", ar: "الأمن السيبراني",
    full: "Bachelor of Science (Hons) in Computer Science (Cyber Security)",
    pitch: "تتعلّم كيفاش تحمي الأنظمة والشبكات والبيانات من الهجمات، في واحد من أكثر المجالات طلباً في العالم.",
    learn: ["أمن الشبكات والأنظمة", "Ethical Hacking واختبار الاختراق", "التشفير وحماية البيانات", "التحقيق الرقمي والاستجابة للحوادث"],
    careers: ["Cybersecurity Analyst", "Penetration Tester", "Security Engineer", "SOC Analyst"],
    ielts: "IELTS 5.0", from: "#0ea5e9", to: "#1e3a8a", glow: "rgba(14,165,233,.45)",
  },
  {
    key: "ai", wa: "APU AI", icon: BrainCircuit,
    title: "Artificial Intelligence", ar: "الذكاء الاصطناعي",
    full: "Bachelor of Computer Science (Hons) Artificial Intelligence",
    pitch: "تبني أنظمة ذكية تتعلّم وتقرّر، مع أساس قوي في البرمجة وعلوم الحاسوب.",
    learn: ["Machine Learning و Deep Learning", "البرمجة بـ Python", "معالجة الصور واللغة", "تحليل البيانات"],
    careers: ["AI Engineer", "Machine Learning Engineer", "Data Scientist", "AI Developer"],
    ielts: "IELTS 5.0", from: "#8b5cf6", to: "#312e81", glow: "rgba(139,92,246,.45)",
  },
  {
    key: "fintech", wa: "APU FinTech", icon: Coins,
    title: "Financial Technology", ar: "التكنولوجيا المالية",
    full: "Bachelor of Financial Technology (Honours)",
    pitch: "تجمع بين المالية والتكنولوجيا: البنوك الرقمية، الدفع الإلكتروني، والبلوكتشين.",
    learn: ["أساسيات المالية والبنوك", "الدفع الرقمي والبنوك الرقمية", "Blockchain والعملات الرقمية", "تحليل البيانات المالية"],
    careers: ["FinTech Analyst", "Digital Banking Specialist", "Blockchain Analyst", "Financial Data Analyst"],
    ielts: "IELTS 6.0", badge: "شهادة مزدوجة APU + DMU",
    from: "#10b981", to: "#064e3b", glow: "rgba(16,185,129,.45)",
  },
];

const INTAKES = [
  { d: "25", m: "مارس", next: true },
  { d: "06", m: "جويلية", next: false },
  { d: "28", m: "سبتمبر", next: false },
];

const STEPS = [
  { icon: MessageCircle, title: "تواصل معنا على واتساب", text: "نجاوبو على كل أسئلتك ونختارو معاك التخصص، مجاناً." },
  { icon: FileText, title: "حضّر الوثائق", text: "جواز سفر صالح + شهادة الباك (ضرورية للتخفيض)." },
  { icon: CheckCircle2, title: "نقدّمو الملف للجامعة", text: "نتابعو الملف خطوة بخطوة حتى يوصل عرض القبول." },
  { icon: Plane, title: "الفيزا والسفر", text: "نرافقوك في إجراءات الفيزا حتى توصل لماليزيا." },
];

/* ───────────────────────── small animated building blocks ───────────────────────── */

function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 28, filter: "blur(6px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

function CountUp({ to, prefix = "", className }: { to: number; prefix?: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const [val, setVal] = useState(reduce ? to : 0);
  useEffect(() => {
    if (!inView || reduce) return;
    const c = animate(0, to, { duration: 1.6, ease: "easeOut", onUpdate: (v) => setVal(Math.round(v)) });
    return () => c.stop();
  }, [inView, reduce, to]);
  return <span ref={ref} className={className}>{prefix}{fmt(val)}</span>;
}

/** Card that tilts in 3D under the finger / mouse */
function Tilt({ children, className, glow }: { children: ReactNode; className?: string; glow?: string }) {
  const reduce = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rx = useSpring(useTransform(y, [-0.5, 0.5], [10, -10]), { stiffness: 180, damping: 18 });
  const ry = useSpring(useTransform(x, [-0.5, 0.5], [-12, 12]), { stiffness: 180, damping: 18 });
  function move(e: React.PointerEvent<HTMLDivElement>) {
    if (reduce) return;
    const r = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - r.left) / r.width - 0.5);
    y.set((e.clientY - r.top) / r.height - 0.5);
  }
  return (
    <div style={{ perspective: 1000 }} className={className}>
      <motion.div
        onPointerMove={move}
        onPointerLeave={() => { x.set(0); y.set(0); }}
        style={{ rotateX: rx, rotateY: ry, transformStyle: "preserve-3d", boxShadow: glow ? `0 25px 60px -20px ${glow}` : undefined }}
        className="h-full rounded-3xl"
      >
        {children}
      </motion.div>
    </div>
  );
}

/** Three glass 3D cubes, one per programme, floating and turning in the hero */
function HeroCubes() {
  const reduce = useReducedMotion();
  const cubes = [
    { p: PROGRAMS[0], size: 92, x: "8%", y: "8%", delay: 0 },
    { p: PROGRAMS[1], size: 118, x: "40%", y: "34%", delay: 0.8 },
    { p: PROGRAMS[2], size: 84, x: "70%", y: "2%", delay: 1.6 },
  ];
  return (
    <div className="relative h-64 w-full select-none sm:h-72" aria-hidden style={{ perspective: 900 }}>
      {cubes.map(({ p, size, x, y, delay }) => (
        <motion.div
          key={p.key}
          className="absolute"
          style={{ left: x, top: y, width: size, height: size }}
          animate={reduce ? undefined : { y: [0, -16, 0] }}
          transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay }}
        >
          <Cube p={p} size={size} delay={delay} still={!!reduce} />
        </motion.div>
      ))}
    </div>
  );
}

function Cube({ p, size, delay, still }: { p: Program; size: number; delay: number; still: boolean }) {
  const half = size / 2;
  const faces = [
    `rotateY(0deg) translateZ(${half}px)`,
    `rotateY(90deg) translateZ(${half}px)`,
    `rotateY(180deg) translateZ(${half}px)`,
    `rotateY(-90deg) translateZ(${half}px)`,
    `rotateX(90deg) translateZ(${half}px)`,
    `rotateX(-90deg) translateZ(${half}px)`,
  ];
  const Icon = p.icon;
  return (
    <motion.div
      className="relative h-full w-full"
      style={{ transformStyle: "preserve-3d" }}
      initial={{ rotateX: -20, rotateY: 30 }}
      animate={still ? undefined : { rotateX: [-20, 20, -20], rotateY: [30, 390] }}
      transition={{ duration: 14, repeat: Infinity, ease: "linear", delay }}
    >
      {faces.map((t, i) => (
        <div
          key={i}
          className="absolute inset-0 grid place-items-center rounded-2xl border border-white/30 backdrop-blur-sm"
          style={{
            transform: t,
            background: `linear-gradient(135deg, ${p.from}cc, ${p.to}cc)`,
            boxShadow: `inset 0 0 25px rgba(255,255,255,.25), 0 0 40px ${p.glow}`,
            backfaceVisibility: "hidden",
          }}
        >
          <Icon className="text-white drop-shadow" style={{ width: size * 0.42, height: size * 0.42 }} />
        </div>
      ))}
    </motion.div>
  );
}

/* ───────────────────────── page ───────────────────────── */

export default function APUBrochurePage() {
  useSEO({
    title: "دليل APU 2027 — Cybersecurity و AI و FinTech | Algeria2Malaysia",
    description: "الدراسة في APU ماليزيا: Cybersecurity و Artificial Intelligence و FinTech. الأسعار، مواعيد الدخول 2027، تخفيض حتى 30%، وخطوات التسجيل مع Algeria2Malaysia.",
    canonicalPath: "/apu",
    keywords: "APU ماليزيا، Cybersecurity ماليزيا، الذكاء الاصطناعي ماليزيا، FinTech ماليزيا، الدراسة في ماليزيا 2027",
  });
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);
  const prog = PROGRAMS[active];

  useEffect(() => {
    setNavForceScrolled(true);
    window.scrollTo({ top: 0 });
    return () => setNavForceScrolled(false);
  }, []);

  return (
    <div dir="rtl" className="min-h-screen overflow-x-hidden bg-[#070b1f] pb-28 text-white">
      {/* ── animated background ── */}
      <div className="pointer-events-none fixed inset-0 -z-0" aria-hidden>
        <motion.div
          className="absolute -right-32 -top-32 size-[28rem] rounded-full bg-sky-500/25 blur-[90px]"
          animate={reduce ? undefined : { x: [0, -40, 0], y: [0, 30, 0] }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute -left-40 top-1/3 size-[30rem] rounded-full bg-violet-600/25 blur-[100px]"
          animate={reduce ? undefined : { x: [0, 50, 0], y: [0, -40, 0] }}
          transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute -bottom-40 right-0 size-[26rem] rounded-full bg-emerald-500/20 blur-[100px]"
          animate={reduce ? undefined : { x: [0, -30, 0], y: [0, -30, 0] }}
          transition={{ duration: 13, repeat: Infinity, ease: "easeInOut" }}
        />
        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.6) 1px, transparent 1px)", backgroundSize: "44px 44px", maskImage: "radial-gradient(ellipse at top, black 30%, transparent 75%)" }}
        />
      </div>

      <div className="relative z-10">
        {/* ── Hero ── */}
        <header className="mx-auto max-w-3xl px-5 pt-24">
          <Reveal>
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-sky-200 backdrop-blur">
              <Sparkles className="size-3.5" /> دليل APU 2027 · من Algeria2Malaysia
            </div>
          </Reveal>
          <Reveal delay={0.1}>
            <h1 className="text-[2.1rem] font-black leading-[1.15] sm:text-5xl">
              مستقبلك في{" "}
              <span className="bg-gradient-to-l from-sky-300 via-violet-300 to-emerald-300 bg-clip-text text-transparent">التكنولوجيا</span>
              <br />يبدا من <span className="text-sky-300">ماليزيا</span>
            </h1>
          </Reveal>
          <Reveal delay={0.2}>
            <p className="mt-4 max-w-xl text-base leading-7 text-slate-300">
              3 تخصصات مطلوبة في سوق العمل في جامعة <b className="text-white">APU</b> بكوالالمبور، ونرافقوك من الملف حتى توصل.
            </p>
          </Reveal>

          <HeroCubes />

          <Reveal delay={0.1}>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {[
                { icon: Clock, label: "المدة", value: "3 سنوات" },
                { icon: CalendarDays, label: "أقرب دخول", value: "25 مارس 2027" },
                { icon: BadgePercent, label: "تخفيض", value: "حتى 30%" },
                { icon: Wallet, label: "السنة الأولى", value: `≈ ${eur(FIRST_YEAR)} €` },
              ].map((f, i) => (
                <motion.div
                  key={f.label}
                  className="rounded-2xl border border-white/10 bg-white/[0.06] p-3 backdrop-blur-md"
                  initial={reduce ? false : { opacity: 0, scale: 0.9 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.08 * i, type: "spring", stiffness: 200, damping: 18 }}
                >
                  <f.icon className="mb-1.5 size-4 text-sky-300" />
                  <div className="text-[11px] text-slate-400">{f.label}</div>
                  <div className="text-sm font-extrabold">{f.value}</div>
                </motion.div>
              ))}
            </div>
          </Reveal>
        </header>

        <main className="mx-auto max-w-3xl space-y-14 px-5 pt-14">
          {/* ── Programmes ── */}
          <section>
            <Reveal>
              <h2 className="mb-1 text-2xl font-black">اختار تخصصك</h2>
              <p className="mb-5 text-sm text-slate-400">نفس الأسعار للتخصصات الثلاثة، والفرق في المحتوى والمستقبل المهني.</p>
            </Reveal>

            <Reveal>
              <div className="mb-4 grid grid-cols-3 gap-2 rounded-2xl border border-white/10 bg-white/5 p-1.5 backdrop-blur">
                {PROGRAMS.map((p, i) => (
                  <button
                    key={p.key}
                    onClick={() => setActive(i)}
                    className="relative rounded-xl px-2 py-2.5 text-xs font-bold sm:text-sm"
                  >
                    {active === i && (
                      <motion.span
                        layoutId="tab-pill"
                        className="absolute inset-0 rounded-xl"
                        style={{ background: `linear-gradient(135deg, ${p.from}, ${p.to})` }}
                        transition={{ type: "spring", stiffness: 350, damping: 30 }}
                      />
                    )}
                    <span className="relative flex flex-col items-center gap-1">
                      <p.icon className="size-5" />
                      <span dir="ltr">{p.key === "fintech" ? "FinTech" : p.key === "ai" ? "AI" : "Cyber"}</span>
                    </span>
                  </button>
                ))}
              </div>
            </Reveal>

            <AnimatePresence mode="wait">
              <motion.div
                key={prog.key}
                initial={reduce ? false : { opacity: 0, rotateY: -25, x: -30 }}
                animate={{ opacity: 1, rotateY: 0, x: 0 }}
                exit={reduce ? undefined : { opacity: 0, rotateY: 25, x: 30 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                style={{ transformPerspective: 1200 }}
              >
                <Tilt glow={prog.glow}>
                  <article className="overflow-hidden rounded-3xl border border-white/10 bg-[#0d1330]/80 backdrop-blur-xl">
                    <div className="relative p-5" style={{ background: `linear-gradient(135deg, ${prog.from}, ${prog.to})` }}>
                      <div className="absolute -left-6 -top-6 size-32 rounded-full bg-white/10 blur-2xl" />
                      <div className="relative flex items-center gap-3" style={{ transform: "translateZ(40px)" }}>
                        <div className="grid size-12 place-items-center rounded-2xl bg-white/15 ring-1 ring-white/30">
                          <prog.icon className="size-6" />
                        </div>
                        <div>
                          <h3 className="text-xl font-black" dir="ltr">{prog.title}</h3>
                          <div className="text-sm text-white/80">{prog.ar}</div>
                        </div>
                      </div>
                      <p className="relative mt-2 text-[11px] leading-4 text-white/70" dir="ltr">{prog.full}</p>
                    </div>

                    <div className="space-y-5 p-5">
                      <p className="text-[15px] leading-7 text-slate-200">{prog.pitch}</p>

                      <div className="flex flex-wrap gap-2 text-xs">
                        <Chip icon={<Clock className="size-3.5" />}>3 سنوات</Chip>
                        <Chip icon={<Languages className="size-3.5" />}>{prog.ielts}</Chip>
                        {prog.badge && <Chip icon={<Award className="size-3.5" />}>{prog.badge}</Chip>}
                      </div>

                      <div>
                        <h4 className="mb-2 flex items-center gap-1.5 text-sm font-bold text-slate-300">
                          <GraduationCap className="size-4" /> واش تقرا
                        </h4>
                        <ul className="grid gap-2 sm:grid-cols-2">
                          {prog.learn.map((l, i) => (
                            <motion.li
                              key={l}
                              initial={reduce ? false : { opacity: 0, x: 12 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: 0.15 + i * 0.07 }}
                              className="flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2 text-sm"
                            >
                              <CheckCircle2 className="size-4 shrink-0" style={{ color: prog.from }} /> {l}
                            </motion.li>
                          ))}
                        </ul>
                      </div>

                      <div>
                        <h4 className="mb-2 flex items-center gap-1.5 text-sm font-bold text-slate-300">
                          <Briefcase className="size-4" /> وين تخدم من بعد
                        </h4>
                        <div className="flex flex-wrap gap-2" dir="ltr">
                          {prog.careers.map((c) => (
                            <span key={c} className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs">{c}</span>
                          ))}
                        </div>
                      </div>

                      <a
                        href={wa(prog.wa)}
                        className="flex items-center justify-center gap-2 rounded-2xl py-3.5 text-base font-extrabold text-white shadow-lg transition-transform active:scale-[0.98]"
                        style={{ background: `linear-gradient(135deg, ${prog.from}, ${prog.to})` }}
                      >
                        <MessageCircle className="size-5" /> نحب نسجّل في <span dir="ltr">{prog.title}</span>
                      </a>
                    </div>
                  </article>
                </Tilt>
              </motion.div>
            </AnimatePresence>
          </section>

          {/* ── Costs ── */}
          <section>
            <Reveal>
              <h2 className="mb-1 flex items-center gap-2 text-2xl font-black"><Wallet className="size-6 text-sky-300" /> التكاليف</h2>
              <p className="mb-5 text-sm text-slate-400">نفس الأسعار للتخصصات الثلاثة. اليورو تقريبي (1 € = {EUR_RATE} RM).</p>
            </Reveal>

            <Reveal>
              <Tilt glow="rgba(56,189,248,.35)">
                <div className="relative overflow-hidden rounded-3xl border border-sky-400/30 bg-gradient-to-br from-sky-500/20 via-blue-600/10 to-violet-600/20 p-6 text-center backdrop-blur-xl">
                  <motion.div
                    className="absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-white/10 to-transparent"
                    animate={reduce ? undefined : { x: ["0%", "400%"] }}
                    transition={{ duration: 3.5, repeat: Infinity, repeatDelay: 2, ease: "easeInOut" }}
                  />
                  <div className="relative text-sm text-sky-100">مجموع السنة الأولى (الدراسة + رسوم البداية)</div>
                  <div className="relative mt-1 text-5xl font-black tracking-tight" style={{ transform: "translateZ(30px)" }}>
                    ≈ <CountUp to={Math.round(FIRST_YEAR / EUR_RATE)} /> €
                  </div>
                  <div className="relative mt-1 text-xs text-sky-200" dir="ltr">RM {fmt(FIRST_YEAR)}</div>
                </div>
              </Tilt>
            </Reveal>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Reveal>
                <Panel title="رسوم الدراسة">
                  {TUITION.map((t, i) => (
                    <Row key={t.year} label={t.year} rm={t.rm} delay={i * 0.1} />
                  ))}
                  <div className="mt-2 flex items-center justify-between rounded-xl bg-white/10 px-3 py-2 text-sm font-extrabold">
                    <span>المجموع (3 سنوات)</span>
                    <span dir="ltr">≈ {eur(TOTAL_TUITION)} €</span>
                  </div>
                </Panel>
              </Reveal>
              <Reveal delay={0.1}>
                <Panel title="رسوم تُدفع مرة وحدة">
                  {ONE_TIME.map((f, i) => (
                    <Row key={f.label} label={f.label} rm={f.rm} delay={i * 0.1} />
                  ))}
                </Panel>
              </Reveal>
            </div>

            <Reveal>
              <div className="mt-4 flex gap-3 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-4 text-sm leading-6 text-emerald-50">
                <motion.div
                  animate={reduce ? undefined : { rotate: [0, -12, 12, 0], scale: [1, 1.15, 1] }}
                  transition={{ duration: 2.2, repeat: Infinity, repeatDelay: 1.5 }}
                >
                  <BadgePercent className="size-6 shrink-0 text-emerald-300" />
                </motion.div>
                <p><b>تخفيض حتى 30%</b> على رسوم الدراسة للطلاب الدوليين، بشرط تقديم شهادة الباك الرسمية مع الملف. النسبة النهائية تحددها الجامعة.</p>
              </div>
            </Reveal>

            <Reveal>
              <div className="mt-3 flex gap-3 rounded-2xl border border-amber-400/40 bg-amber-500/10 p-4 text-sm leading-6 text-amber-50">
                <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-300" />
                <div>
                  <h3 className="mb-0.5 font-extrabold text-amber-200">ملاحظة على أسعار 2027</h3>
                  <p>الأسعار ممكن تتبدّل مع بداية 2027، والجامعة مازالت ما بعثتش الأسعار الجديدة (متوقعة خلال شهر تقريباً). اللي يبدا الإجراءات دركا عندو فرصة يلحق على الأسعار الحالية.</p>
                </div>
              </div>
            </Reveal>
          </section>

          {/* ── Intakes ── */}
          <section>
            <Reveal>
              <h2 className="mb-5 flex items-center gap-2 text-2xl font-black"><CalendarDays className="size-6 text-sky-300" /> مواعيد الدخول 2027</h2>
            </Reveal>
            <div className="relative">
              <motion.div
                className="absolute right-[16.6%] left-[16.6%] top-8 h-0.5 origin-right bg-gradient-to-l from-sky-400 via-violet-400 to-emerald-400"
                initial={reduce ? false : { scaleX: 0 }}
                whileInView={{ scaleX: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 1.2, ease: "easeInOut" }}
              />
              <div className="relative grid grid-cols-3 gap-3 text-center">
                {INTAKES.map((it, i) => (
                  <motion.div
                    key={it.m}
                    initial={reduce ? false : { opacity: 0, y: 20, rotateX: 60 }}
                    whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.3 + i * 0.2, type: "spring", stiffness: 160, damping: 16 }}
                    style={{ transformPerspective: 800 }}
                  >
                    <div className={`mx-auto grid size-16 place-items-center rounded-2xl text-2xl font-black ${it.next ? "bg-gradient-to-br from-sky-400 to-blue-700 shadow-[0_0_30px_rgba(56,189,248,.6)]" : "border border-white/15 bg-white/5"}`}>
                      {it.d}
                    </div>
                    <div className="mt-2 text-sm font-bold">{it.m} 2027</div>
                    {it.next && <div className="mt-0.5 text-[11px] text-sky-300">الأقرب · نبداو الملف هذا الشهر</div>}
                  </motion.div>
                ))}
              </div>
            </div>
          </section>

          {/* ── Steps ── */}
          <section>
            <Reveal>
              <h2 className="mb-5 text-2xl font-black">كيفاش تبدا؟</h2>
            </Reveal>
            <ol className="relative space-y-3 border-r-2 border-dashed border-white/10 pr-6">
              {STEPS.map((s, i) => (
                <Reveal key={s.title} delay={i * 0.08}>
                  <li className="relative rounded-2xl border border-white/10 bg-white/[0.05] p-4 backdrop-blur">
                    <span className="absolute -right-[2.35rem] top-4 grid size-8 place-items-center rounded-full bg-gradient-to-br from-sky-400 to-violet-500 text-sm font-black shadow-lg">{i + 1}</span>
                    <h3 className="flex items-center gap-2 font-bold"><s.icon className="size-4 text-sky-300" /> {s.title}</h3>
                    <p className="mt-1 text-sm text-slate-300">{s.text}</p>
                  </li>
                </Reveal>
              ))}
            </ol>
          </section>

          <p className="pb-4 text-center text-[11px] leading-5 text-slate-500">
            الأسعار حسب آخر تحديث من الجامعة (ديسمبر 2026)، والمواعيد حسب إعلان الجامعة لسنة 2027. سعر الصرف تقريبي، والمبالغ النهائية تحددها الجامعة.
            <br />Algeria2Malaysia مكتب مستقل لمرافقة الطلاب.
          </p>
        </main>
      </div>

      {/* ── Sticky WhatsApp ── */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#070b1f]/85 p-3 backdrop-blur-xl">
        <a href={wa("APU")} className="relative mx-auto flex max-w-3xl items-center justify-center gap-2 overflow-hidden rounded-2xl bg-gradient-to-l from-green-500 to-emerald-600 py-3.5 text-base font-extrabold text-white shadow-[0_10px_30px_-8px_rgba(16,185,129,.7)]">
          {!reduce && (
            <motion.span
              className="absolute inset-0 rounded-2xl ring-2 ring-emerald-300"
              animate={{ opacity: [0.6, 0], scale: [1, 1.08] }}
              transition={{ duration: 1.8, repeat: Infinity }}
            />
          )}
          <MessageCircle className="size-5" /> ابدا الملف على واتساب
        </a>
      </div>
    </div>
  );
}

function Chip({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1">
      {icon} {children}
    </span>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="h-full rounded-3xl border border-white/10 bg-white/[0.05] p-4 backdrop-blur-xl">
      <h3 className="mb-2 text-sm font-bold text-slate-300">{title}</h3>
      <div className="space-y-1.5">{children}</div>
    </div>
  );
}

function Row({ label, rm, delay }: { label: string; rm: number; delay: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className="flex items-center justify-between rounded-xl px-3 py-2 text-sm odd:bg-white/[0.04]"
      initial={reduce ? false : { opacity: 0, x: 16 }}
      whileInView={{ opacity: 1, x: 0 }}
      viewport={{ once: true }}
      transition={{ delay }}
    >
      <span>{label}</span>
      <span className="text-left" dir="ltr">
        <b>RM {fmt(rm)}</b> <span className="text-slate-400">≈ {eur(rm)} €</span>
      </span>
    </motion.div>
  );
}
