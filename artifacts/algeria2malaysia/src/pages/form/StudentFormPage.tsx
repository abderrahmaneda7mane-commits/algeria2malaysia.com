import { useEffect, useMemo, useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import { Award, BookOpen, CheckCircle2, FileCheck2, GraduationCap, Info, Loader2, MessageCircle, Paperclip, ShieldCheck, UserSquare2, X } from "lucide-react";
import { useSEO } from "@/hooks/useSEO";
import { setNavForceScrolled } from "@/hooks/useNavigate";
import { supabase } from "@/lib/supabase";
import { GuidePanel, HINT, type GuideKey } from "./UploadGuide";
import { DOC_BUCKET, DOC_MIME, MAX_DOC_BYTES, type DocKind } from "../../../api/_lib/docs";

/**
 * /form — the short file the WhatsApp bot sends to serious customers (Lead A) at the end of the chat:
 * "إذا أمكن عمّر هذه الاستمارة، فريقنا يتواصل معك".
 *
 * The questions are the same as the columns of the WhatsApp AI export, so both land in the same
 * CRM lead (matched by phone, api/student-form.ts → api/_lib/leadMerge.ts): nothing is duplicated,
 * empty fields are completed.
 *
 * Prefill from the link: /form?phone=213555123456&program=APU%20Cyber
 */

const WA_NUMBER = "601112200603";

const LEVELS = [
  "عندي الباك",
  "أحضّر الباك 2027",
  "ليسانس",
  "ماستر",
  "دكتوراه",
  "ثانوي / متوسط",
];
const DURATIONS = ["شهر واحد", "3 أشهر", "6 أشهر", "سنة", "بكالوريوس 3 سنوات", "ماستر سنة إلى سنتين", "ما عرفتش بعد"];
const DOC_STATUS = ["جاهز", "قيد التحضير", "ما عنديش"] as const;
const IELTS = ["نعم عندي", "لا", "راني نحضّر"];
const CHANNELS = ["Instagram", "TikTok", "Facebook", "صديق", "أخرى"];
const ENGLISH = ["مبتدئ", "A2", "B1", "B2", "C1", "ما نعرفش"];
const DOCS = [
  { key: "passport", label: "جواز السفر", multiple: false, icon: BookOpen },
  { key: "photo", label: "صورة بخلفية بيضاء", multiple: false, icon: UserSquare2 },
  { key: "certificates", label: "الشهادات", multiple: true, icon: GraduationCap },
  { key: "transcripts", label: "كشف النقاط", multiple: true, icon: FileCheck2 },
] as const;

type DocKey = (typeof DOCS)[number]["key"];
type Files = Record<DocKind, File[]>;
const NO_FILES = (): Files => ({ passport: [], photo: [], certificates: [], transcripts: [], ielts: [], other: [] });
const ACCEPT = ".pdf,.jpg,.jpeg,.png,.webp,.heic,.heif,application/pdf,image/*";
const MAX_FILES = 12;

/** Some phones give HEIC photos an empty type: fall back on the extension. */
function mimeOf(file: File): string {
  if (file.type) return file.type.toLowerCase();
  const ext = file.name.split(".").pop()?.toLowerCase();
  return ext === "heic" ? "image/heic" : ext === "heif" ? "image/heif" : ext === "pdf" ? "application/pdf" : "";
}

/** Ask our server for a one-time slot, then send the file straight to the private storage. */
async function uploadOne(phone: string, kind: DocKind, file: File): Promise<string> {
  if (!supabase) throw new Error("storage");
  const type = mimeOf(file);
  const r = await fetch("/api/student-upload", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ phone, kind, name: file.name, type, size: file.size }),
  });
  if (!r.ok) throw new Error(`slot ${r.status}`);
  const { path, token } = (await r.json()) as { path: string; token: string };
  const { error } = await supabase.storage.from(DOC_BUCKET).uploadToSignedUrl(path, token, file, { contentType: type });
  if (error) throw error;
  return path;
}

interface FormState {
  full_name: string;
  phone: string;
  wilaya: string;
  program: string;
  level: string;
  average: string;
  duration: string;
  start: string;
  goal: string;
  budget: string;
  ielts: string;
  english: string;
  notes: string;
  channel: string;
  docs: Record<DocKey, string>;
  website: string; // honeypot, stays empty for humans
}

function initial(): FormState {
  const q = typeof window === "undefined" ? new URLSearchParams() : new URLSearchParams(window.location.search);
  return {
    full_name: q.get("name") ?? "",
    phone: q.get("phone") ?? "",
    wilaya: "",
    program: q.get("program") ?? "",
    level: "",
    average: "",
    duration: "",
    start: "",
    goal: "",
    budget: "",
    ielts: "",
    english: "",
    notes: "",
    channel: q.get("src") ?? "",
    docs: { passport: "", photo: "", certificates: "", transcripts: "" },
    website: "",
  };
}

/** "نعم — مستوى B2" : one line, same column as the WhatsApp file's IELTS answer */
function ieltsText(f: FormState): string {
  const has = f.ielts === "نعم عندي" ? "نعم" : f.ielts === "لا" ? "لا يوجد" : f.ielts;
  return [has, f.english && `مستوى الإنجليزية ${f.english}`].filter(Boolean).join(" — ");
}

function phoneOk(p: string): boolean {
  const d = p.replace(/\D/g, "");
  return d.length >= 9 && d.length <= 15;
}

export default function StudentFormPage() {
  useSEO({
    title: "استمارة الطالب — Algeria2Malaysia",
    description: "عمّر معلوماتك وفريق Algeria2Malaysia يتواصل معك.",
    canonicalPath: "/form",
    noindex: true,
  });

  useEffect(() => {
    setNavForceScrolled(true);
    window.scrollTo({ top: 0 });
    return () => setNavForceScrolled(false);
  }, []);

  const [f, setF] = useState<FormState>(initial);
  const [cameFrom] = useState(f.channel); // known from the link (?src=instagram): no need to ask
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [touched, setTouched] = useState(false);
  const [files, setFiles] = useState<Files>(NO_FILES);
  const [fileError, setFileError] = useState("");
  const [progress, setProgress] = useState("");
  const [failed, setFailed] = useState<string[]>([]);
  const fileCount = Object.values(files).reduce((n, l) => n + l.length, 0);

  function addFiles(kind: DocKind, list: FileList | null, multiple: boolean) {
    if (!list?.length) return;
    setFileError("");
    const ok: File[] = [];
    for (const file of Array.from(list)) {
      if (!DOC_MIME[mimeOf(file)]) { setFileError(`«${file.name}»: صيغة ماشي مقبولة. ابعث PDF ولا صورة (JPG / PNG).`); continue; }
      if (file.size > MAX_DOC_BYTES) { setFileError(`«${file.name}» كبير بزاف (أكثر من 10 ميغا).`); continue; }
      ok.push(file);
    }
    if (!ok.length) return;
    setFiles((cur) => {
      const room = MAX_FILES - Object.values(cur).reduce((n, l) => n + l.length, 0);
      if (room <= 0) { setFileError(`${MAX_FILES} ملفات كحد أقصى.`); return cur; }
      const next = multiple ? [...cur[kind], ...ok].slice(0, cur[kind].length + room) : ok.slice(0, 1);
      return { ...cur, [kind]: next };
    });
    if (kind !== "ielts" && kind !== "other") setF((s) => ({ ...s, docs: { ...s.docs, [kind]: "جاهز" } }));
  }
  const removeFile = (kind: DocKind, i: number) => setFiles((cur) => ({ ...cur, [kind]: cur[kind].filter((_, j) => j !== i) }));
  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setF((s) => ({ ...s, [k]: v }));
  const setDoc = (k: DocKey, v: string) => setF((s) => ({ ...s, docs: { ...s.docs, [k]: s.docs[k] === v ? "" : v } }));

  const errors = useMemo(() => ({
    phone: !phoneOk(f.phone) ? "اكتب رقم الواتساب كامل (مثال: 0555 12 34 56)" : "",
    program: !f.program.trim() ? "واش حاب تقرا؟" : "",
  }), [f.phone, f.program]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (errors.phone || errors.program) return;
    setState("sending");
    try {
      // 1. Documents first, straight to the private storage (one failure doesn't block the rest)
      const documents: { kind: DocKind; path: string }[] = [];
      const lost: string[] = [];
      const queue = (Object.entries(files) as [DocKind, File[]][]).flatMap(([kind, l]) => l.map((file) => ({ kind, file })));
      for (let i = 0; i < queue.length; i++) {
        setProgress(`نرفع الوثائق ${i + 1} / ${queue.length}…`);
        try {
          documents.push({ kind: queue[i].kind, path: await uploadOne(f.phone, queue[i].kind, queue[i].file) });
        } catch {
          lost.push(queue[i].file.name);
        }
      }
      setFailed(lost);
      setProgress("نبعثو المعلومات…");

      const level = [f.level, f.average && `المعدل ${f.average}`].filter(Boolean).join(" — ");
      const res = await fetch("/api/student-form", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: f.full_name, phone: f.phone, wilaya: f.wilaya, program: f.program, level,
          duration: f.duration, start: f.start, goal: f.goal, budget: f.budget, ielts: ieltsText(f), notes: f.notes, channel: f.channel,
          ...f.docs, documents, website: f.website,
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
      setState("done");
      setProgress("");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setState("error");
      setProgress("");
    }
  }

  if (state === "done") {
    return (
      <Shell>
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="py-10 text-center">
          <CheckCircle2 className="mx-auto mb-4 size-16 text-brand-600" />
          <h1 className="mb-2 text-2xl font-extrabold text-neutral-900">وصلتنا معلوماتك، شكرا!</h1>
          <p className="mb-8 text-neutral-600">مستشارنا يدرس ملفك ويتواصل معك في أقرب وقت على الواتساب.</p>
          {failed.length > 0 && (
            <p className="mx-auto mb-6 max-w-sm rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
              ما ترفعوش: {failed.join("، ")}. ابعثهم لنا على الواتساب.
            </p>
          )}
          <a
            href={`https://wa.me/${WA_NUMBER}`}
            className="inline-flex items-center gap-2 rounded-xl bg-[#25D366] px-5 py-3 font-bold text-white hover:bg-[#1ebe5a]"
          >
            <MessageCircle className="size-5" /> رجوع للواتساب
          </a>
        </motion.div>
      </Shell>
    );
  }

  return (
    <Shell>
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-extrabold text-neutral-900 sm:text-3xl">ملفك للدراسة في ماليزيا</h1>
        <p className="mt-2 text-sm text-neutral-600">دقيقتين برك. كل ما تعمّر أكثر، كل ما نوجهوك أحسن ونربحو الوقت.</p>
      </div>

      <form onSubmit={submit} noValidate className="space-y-5">
        <Section title="معلوماتك">
          <Input label="الاسم واللقب" value={f.full_name} onChange={(v) => set("full_name", v)} autoComplete="name" />
          <Input
            label="رقم الواتساب *"
            value={f.phone}
            onChange={(v) => set("phone", v)}
            inputMode="tel"
            dir="ltr"
            placeholder="0555 12 34 56"
            autoComplete="tel"
            error={touched ? errors.phone : ""}
          />
          <Input label="الولاية" value={f.wilaya} onChange={(v) => set("wilaya", v)} />
        </Section>

        <Section title="الدراسة">
          <Input
            label="التخصص ولا البرنامج اللي حاب تقراه *"
            value={f.program}
            onChange={(v) => set("program", v)}
            placeholder="مثال: APU Cybersecurity، إنجليزية، ماستر إدارة أعمال"
            error={touched ? errors.program : ""}
          />
          <Chips label="المستوى الدراسي" options={LEVELS} value={f.level} onChange={(v) => set("level", v)} />
          <Input label="المعدل (الباك ولا آخر شهادة)" value={f.average} onChange={(v) => set("average", v)} inputMode="decimal" placeholder="مثال: 13.5" />
          <Chips label="مدة الدراسة" options={DURATIONS} value={f.duration} onChange={(v) => set("duration", v)} />
          <Input label="وقتاش حاب تبدا؟" value={f.start} onChange={(v) => set("start", v)} placeholder="مثال: مارس 2027" />
          <Input label="الهدف من الدراسة" value={f.goal} onChange={(v) => set("goal", v)} placeholder="مثال: ماستر ثم العمل في ماليزيا" />
          <Input label="الميزانية التقريبية للعام" value={f.budget} onChange={(v) => set("budget", v)} placeholder="بالأورو ولا بالدينار" />
        </Section>

        <Section title="شهادة IELTS">
          <Chips label="عندك شهادة IELTS؟" options={IELTS} value={f.ielts} onChange={(v) => set("ielts", v)} />
          {f.ielts === "نعم عندي" && (
            <DocRow kind="ielts" label="شهادة IELTS (اختياري)" icon={<Award className="size-[18px]" />}
              files={files.ielts} multiple={false}
              onAdd={(l) => addFiles("ielts", l, false)} onRemove={(i) => removeFile("ielts", i)} />
          )}
          <Chips label="مستواك في الإنجليزية" options={ENGLISH} value={f.english} onChange={(v) => set("english", v)} />
        </Section>

        <Section title="الوثائق">
          <p className="-mt-1 text-xs leading-relaxed text-neutral-500">
            ارفع اللي واجد عندك: PDF مسكاني واضح، 10 ميغا كحد أقصى. اضغط <Info className="inline size-3.5 align-[-2px]" /> باش تشوف الشروط والمثال.
          </p>
          <div className="space-y-2.5">
            {DOCS.map((d) => (
              <DocRow key={d.key} kind={d.key} label={d.label} icon={<d.icon className="size-[18px]" />}
                status={f.docs[d.key]} onStatus={(v) => setDoc(d.key, v)}
                files={files[d.key]} multiple={d.multiple}
                onAdd={(l) => addFiles(d.key, l, d.multiple)} onRemove={(i) => removeFile(d.key, i)} />
            ))}
          </div>
          {fileError && <p className="text-xs font-semibold text-red-700">{fileError}</p>}
        </Section>

        <Section title="حاجة أخرى؟">
          {!cameFrom && <Chips label="وين لقيتنا؟" options={CHANNELS} value={f.channel} onChange={(v) => set("channel", v)} />}
          <textarea
            value={f.notes}
            onChange={(e) => set("notes", e.target.value)}
            rows={3}
            maxLength={600}
            className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
            placeholder="سؤال، ملاحظة، أحسن وقت نتواصلو معاك…"
          />
        </Section>

        {/* Honeypot: hidden from people, bots fill it */}
        <input
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={f.website}
          onChange={(e) => set("website", e.target.value)}
          className="absolute -left-[9999px] h-0 w-0 opacity-0"
          aria-hidden="true"
        />

        {state === "error" && (
          <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
            ما وصلناش الإرسال. عاود جرّب، ولا ابعثلنا معلوماتك مباشرة على الواتساب.
          </p>
        )}

        <button
          type="submit"
          disabled={state === "sending"}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-700 py-3.5 text-base font-bold text-white shadow-lg shadow-brand-700/20 hover:bg-brand-800 disabled:opacity-60"
        >
          {state === "sending" && <Loader2 className="size-5 animate-spin" />}
          {state === "sending" && progress ? progress : fileCount ? `إرسال (${fileCount} ملف)` : "إرسال"}
        </button>
        <p className="flex items-center justify-center gap-1.5 text-xs text-neutral-500">
          <ShieldCheck className="size-4" /> معلوماتك تبقى عند فريق Algeria2Malaysia برك.
        </p>
      </form>
    </Shell>
  );
}

function Shell({ children }: { children: ReactNode }) {
  return (
    <div dir="rtl" className="min-h-screen bg-gradient-to-b from-brand-50 to-white px-4 pb-16 pt-24">
      <div className="mx-auto max-w-xl">{children}</div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm sm:p-5">
      <legend className="px-1 text-sm font-extrabold text-brand-800">{title}</legend>
      {children}
    </fieldset>
  );
}

function Input({
  label, value, onChange, error, ...rest
}: {
  label: string; value: string; onChange: (v: string) => void; error?: string;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange">) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-neutral-800">{label}</span>
      <input
        {...rest}
        value={value}
        maxLength={200}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!error}
        className={`w-full rounded-xl border bg-white px-3 py-2.5 text-sm outline-none focus:ring-2 ${
          error ? "border-red-400 focus:ring-red-100" : "border-neutral-200 focus:border-brand-500 focus:ring-brand-100"
        }`}
      />
      {error && <span className="mt-1 block text-xs text-red-700">{error}</span>}
    </label>
  );
}

function Chips({ label, options, value, onChange }: { label: string; options: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <div className="mb-1.5 text-sm font-semibold text-neutral-800">{label}</div>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <Chip key={o} active={value === o} onClick={() => onChange(value === o ? "" : o)}>{o}</Chip>
        ))}
      </div>
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors ${
        active ? "bg-brand-700 text-white" : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200"
      }`}
    >
      {children}
    </button>
  );
}

function DocRow({ kind, label, icon, status, onStatus, files, multiple, onAdd, onRemove }: {
  kind: GuideKey; label: string; icon: ReactNode;
  status?: string; onStatus?: (v: string) => void;
  files: File[]; multiple: boolean; onAdd: (l: FileList | null) => void; onRemove: (i: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const uploaded = files.length > 0;
  return (
    <div className={`rounded-xl border p-3 transition-colors ${uploaded ? "border-brand-200 bg-brand-50/40" : "border-neutral-200 bg-white"}`}>
      <div className="flex items-center gap-3">
        <div className={`grid size-9 shrink-0 place-items-center rounded-lg ${uploaded ? "bg-brand-600 text-white" : "bg-neutral-100 text-neutral-600"}`}>
          {uploaded ? <CheckCircle2 className="size-[18px]" /> : icon}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1">
            <span className="text-sm font-bold text-neutral-900">{label}</span>
            <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label={`شروط ${label}`}
              className={`rounded-full p-0.5 transition-colors ${open ? "text-brand-700" : "text-neutral-400 hover:text-brand-700"}`}>
              <Info className="size-4" />
            </button>
          </div>
          <p className="truncate text-xs text-neutral-500">{HINT[kind]}</p>
        </div>
        {(multiple || !uploaded) && (
          <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-brand-700 px-3 py-2 text-xs font-bold text-white hover:bg-brand-800">
            <Paperclip className="size-3.5" /> {uploaded ? "زيد" : "ارفع"}
            <input type="file" accept={ACCEPT} multiple={multiple} className="sr-only"
              onChange={(e) => { onAdd(e.target.files); e.target.value = ""; }} />
          </label>
        )}
      </div>

      {uploaded ? (
        <ul className="mt-2.5 space-y-1">
          {files.map((file, i) => (
            <li key={`${file.name}-${i}`} className="flex items-center gap-2 rounded-md bg-white px-2.5 py-1.5 text-xs text-neutral-700 ring-1 ring-brand-100">
              <Paperclip className="size-3.5 shrink-0 text-brand-600" />
              <span className="min-w-0 flex-1 truncate" dir="auto">{file.name}</span>
              <span className="shrink-0 tabular-nums text-neutral-400">{(file.size / 1024 / 1024).toFixed(1)} MB</span>
              <button type="button" onClick={() => onRemove(i)} className="rounded p-0.5 text-neutral-400 hover:bg-neutral-100 hover:text-red-600" aria-label={`نحّي ${file.name}`}>
                <X className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      ) : onStatus ? (
        <div className="mt-2.5 flex items-center gap-2 ps-12">
          <span className="text-[11px] text-neutral-400">ولا قلنا:</span>
          <div className="inline-flex rounded-lg bg-neutral-100 p-0.5" role="radiogroup" aria-label={`حالة ${label}`}>
            {DOC_STATUS.map((s) => (
              <button key={s} type="button" role="radio" aria-checked={status === s} onClick={() => onStatus(s)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  status === s ? "bg-white text-brand-800 shadow-sm" : "text-neutral-500 hover:text-neutral-800"}`}>
                {s}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <GuidePanel kind={kind} open={open} />
    </div>
  );
}
