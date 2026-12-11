import { useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown, Download, X, ZoomIn } from "lucide-react";

/**
 * How to scan and upload each document, with real examples (public/form/*).
 * Shown inside /form: one general box ("قبل ما ترفع") + one "شوف كيفاش" panel per document.
 * Photo rules follow the EMGS passport-photo guidelines (white background, 35 x 50 mm).
 */

type GuideKey = "passport" | "photo" | "certificates" | "transcripts" | "ielts";

interface Guide {
  title: string;
  do: string[];
  avoid: string[];
  examples?: { src: string; caption: string }[];
  download?: { href: string; label: string };
}

const GUIDES: Record<GuideKey, Guide> = {
  passport: {
    title: "كيفاش تمسح جواز السفر",
    do: [
      "امسح الجواز كامل: من الغلاف القدامي حتى الغلاف اللور، حتى الصفحات الفارغة تاع الفيزا.",
      "كل الصفحات في ملف PDF واحد، بالترتيب.",
      "الجواز محلول ومسطّح فوق سطح أبيض، والصفحتين باينين مع بعض.",
      "الصفحة اللي فيها الصورة والمعلومات لازم تكون واضحة، والسطور اللي لتحت (MRZ) مقروءة.",
      "استعمل سكانير، ولا تطبيق مسح كيما Adobe Scan ولا CamScanner.",
    ],
    avoid: [
      "صور بالتيليفون من الجنب ولا بالميلان.",
      "ظل اليد، ضو الفلاش، ولا حواف مقطوعة.",
      "صفحة وحدة برك، ولا كل صفحة في ملف وحدها.",
      "سكرين شوت من الواتساب (الجودة تطيح).",
    ],
    examples: [
      { src: "/form/passport-cover.jpg", caption: "الغلاف القدامي واللور" },
      { src: "/form/passport-details.jpg", caption: "صفحة المعلومات (مخبية في المثال)" },
      { src: "/form/passport-visa-pages.jpg", caption: "صفحات الفيزا حتى ولو فارغة" },
    ],
    download: { href: "/form/passport-scan-example.pdf", label: "حمّل مثال كامل (PDF)" },
  },
  photo: {
    title: "الصورة بخلفية بيضاء",
    do: [
      "خلفية بيضاء، المقاس 35 × 50 ملم.",
      "صورة عند مصوّر محترف (ستوديو). وري للمصوّر الصفحة اللي في المثال.",
      "الوجه كامل من القدام، العينين محلولين، بلا ابتسامة كبيرة.",
      "الوجه ياخذ من 30 حتى 35 ملم من طول الصورة.",
      "ارفعها JPG بجودة عالية، ماشي صورة للصورة.",
    ],
    avoid: [
      "سيلفي، فلتر، ولا تعديل.",
      "النظارات.",
      "غطاء الراس (إلا لسبب ديني).",
      "إطار، ظل في الخلفية، صورة مضبّبة ولا مايلة.",
      "الوجه بعيد بزاف ولا صغير بزاف.",
    ],
    examples: [{ src: "/form/photo-guide.jpg", caption: "شروط الصورة (EMGS ماليزيا)" }],
  },
  certificates: {
    title: "الشهادات",
    do: [
      "الشهادة الأصلية + الترجمة للإنجليزية، الزوج.",
      "مسح بالألوان، الختم والإمضاء باينين.",
      "كل شهادة في ملف PDF، ولا كل شي في ملف واحد بالترتيب.",
    ],
    avoid: [
      "الترجمة بلا الأصل، ولا الأصل بلا الترجمة.",
      "صورة بالتيليفون فيها ظل ولا الحواف مقطوعة.",
    ],
  },
  transcripts: {
    title: "كشف النقاط",
    do: [
      "كشف نقاط الباك، وكشوف كل السنوات الجامعية إذا كنت جامعي.",
      "الأصل + الترجمة للإنجليزية.",
      "كل الصفحات، والمعدل باين.",
    ],
    avoid: [
      "كشف ناقص (سنة وحدة برك).",
      "صفحات مقطوعة ولا ما تتقراش.",
    ],
  },
  ielts: {
    title: "شهادة IELTS",
    do: ["ارفع شهادة النتيجة (Test Report Form) كاملة، والرقم تاعها باين."],
    avoid: ["سكرين شوت من الموقع بلا اسمك."],
  },
};

/** The general box at the top of the documents section. */
export function UploadRules() {
  return (
    <div className="rounded-xl border border-brand-100 bg-brand-50/60 p-3.5 text-sm">
      <div className="mb-2 font-extrabold text-brand-900">قبل ما ترفع</div>
      <ul className="space-y-1.5 text-neutral-700">
        <Li ok>ملف PDF مسكاني لكل وثيقة (صورة JPG مقبولة للصورة الشخصية).</Li>
        <Li ok>واضح، بالألوان، كامل الحواف، بلا ظل.</Li>
        <Li ok>10 ميغا كحد أقصى للملف. إذا كبير، صغّرو بـ "Compress PDF".</Li>
        <Li>ما تبعثش صور بالتيليفون مايلين ولا سكرين شوت من الواتساب.</Li>
        <Li>ما تخبيش حتى معلومة في الوثائق تاعك. الأمثلة هنا مخبية برك باش نحميو صحابها.</Li>
      </ul>
    </div>
  );
}

/** "شوف كيفاش" under one document. */
export function GuideToggle({ kind }: { kind: GuideKey }) {
  const [open, setOpen] = useState(false);
  const [zoom, setZoom] = useState<string | null>(null);
  const g = GUIDES[kind];
  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="inline-flex items-center gap-1 text-xs font-bold text-brand-700 hover:text-brand-900"
      >
        {open ? "خبّي الشرح" : "شوف كيفاش + مثال"}
        <ChevronDown className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="mt-2 space-y-3 rounded-xl bg-neutral-50 p-3 text-sm ring-1 ring-neutral-200">
              <div className="font-extrabold text-neutral-900">{g.title}</div>
              <ul className="space-y-1.5 text-neutral-700">{g.do.map((t) => <Li key={t} ok>{t}</Li>)}</ul>
              <div className="text-xs font-extrabold text-red-700">أخطاء تجنّبها</div>
              <ul className="space-y-1.5 text-neutral-700">{g.avoid.map((t) => <Li key={t}>{t}</Li>)}</ul>
              {g.examples && (
                <div className={`grid gap-2 ${g.examples.length > 1 ? "grid-cols-3" : "grid-cols-1"}`}>
                  {g.examples.map((ex) => (
                    <button
                      key={ex.src}
                      type="button"
                      onClick={() => setZoom(ex.src)}
                      className="group relative overflow-hidden rounded-lg bg-white text-start ring-1 ring-neutral-200"
                    >
                      <img src={ex.src} alt={ex.caption} loading="lazy" className={`w-full object-cover ${g.examples!.length > 1 ? "aspect-[4/3]" : "max-h-72 object-top"}`} />
                      <span className="absolute end-1.5 top-1.5 rounded-full bg-black/50 p-1 text-white opacity-80 group-hover:opacity-100">
                        <ZoomIn className="size-3.5" />
                      </span>
                      <span className="block px-1.5 py-1 text-[11px] leading-tight text-neutral-600">{ex.caption}</span>
                    </button>
                  ))}
                </div>
              )}
              {g.download && (
                <a href={g.download.href} target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-brand-800 ring-1 ring-brand-200 hover:bg-brand-50">
                  <Download className="size-3.5" /> {g.download.label}
                </a>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {zoom && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-4" onClick={() => setZoom(null)} role="dialog" aria-modal="true">
          <img src={zoom} alt="" className="max-h-full max-w-full rounded-lg bg-white" />
          <button type="button" className="absolute end-4 top-4 rounded-full bg-white/90 p-2" aria-label="إغلاق" onClick={() => setZoom(null)}>
            <X className="size-5" />
          </button>
        </div>
      )}
    </div>
  );
}

function Li({ ok, children }: { ok?: boolean; children: ReactNode }) {
  return (
    <li className="flex gap-2">
      {ok ? <Check className="mt-0.5 size-4 shrink-0 text-brand-600" /> : <X className="mt-0.5 size-4 shrink-0 text-red-600" />}
      <span>{children}</span>
    </li>
  );
}
