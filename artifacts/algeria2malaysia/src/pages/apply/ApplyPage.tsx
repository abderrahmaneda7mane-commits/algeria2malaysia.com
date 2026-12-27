import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, BookOpen, Check, GraduationCap, Loader2, Lock, Plane } from "lucide-react";
import { PROGRAMS, type CambrightProgram } from "@/data/cambright";
import { rm, UNIVERSITIES, universityByDbId } from "@/data/universities";
import { navigate, type PageState } from "@/hooks/useNavigate";
import { useSEO } from "@/hooks/useSEO";
import PageHero from "@/components/shared/PageHero";
import { WhatsAppIcon } from "@/components/shared/WhatsApp";
import { waLink } from "@/lib/whatsapp";
import { fileProblem, MAX_FILES, uploadOne } from "@/lib/studentDocs";
import type { DocKind } from "../../../api/_lib/docs";
import {
  amountsOf, asMessage, BUDGETS, CHANNELS, clearDraft, CURRENT_LEVELS, ENGLISH, initialForm, openTerms, packageOf, personSummary, phoneKey,
  problems, saveDraft, STARTS, STEPS, studySummary, STUDY_LEVELS, toPayload, UNDECIDED, type ApplyForm, type Errors, type StepId, type Track,
} from "./applyForm";
import { Choice, CourseField, DocField, TextField } from "./fields";

const TRACKS: { id: Track; icon: typeof BookOpen; title: string; text: string }[] = [
  { id: "university", icon: GraduationCap, title: "القبول الجامعي", text: "من Foundation إلى الدكتوراه" },
  { id: "institute", icon: BookOpen, title: "كورس الإنجليزية", text: "عامة، IELTS، دروس خاصة" },
];
const DOCS: { kind: DocKind; label: string; hint: string; multiple: boolean; only?: Track; example?: { href: string; label: string } }[] = [
  { kind: "passport", label: "جواز السفر", hint: "كل الصفحات في ملف PDF واحد.", multiple: false, example: { href: "/form/passport-scan-example.pdf", label: "شاهد مثالاً" } },
  { kind: "photo", label: "صورة شخصية", hint: "خلفية بيضاء، مقاس 35 × 50 ملم.", multiple: false, example: { href: "/form/photo-guide.jpg", label: "شاهد الشروط" } },
  { kind: "certificates", label: "الشهادات", hint: "البكالوريا وآخر شهادة جامعية.", multiple: true, only: "university" },
  { kind: "transcripts", label: "كشوف النقاط", hint: "كشف البكالوريا والجامعة.", multiple: true, only: "university" },
  { kind: "ielts", label: "شهادة الإنجليزية", hint: "IELTS أو TOEFL، إن وُجدت.", multiple: false, only: "university" },
];
const TITLES: Record<StepId, string> = {
  study: "ماذا تريد أن تدرس؟", person: "معلومات الطالب", docs: "الوثائق المتوفرة لديك", review: "راجع طلبك ثم أرسله",
};
const text = (l: readonly string[]) => l.map((v) => ({ value: v, label: v }));
type Files = Partial<Record<DocKind, File[]>>;

export default function ApplyPage({ start }: { start: PageState }) {
  useSEO({
    title: "التسجيل والقبول في الجامعات الماليزية 2027 — Algeria2Malaysia",
    description: "سجّل للدراسة في ماليزيا من الموقع مباشرة: اختر الجامعة أو كورس الإنجليزية، أرسل وثائقك، ويتواصل معك فريقنا على واتساب. التسجيل معنا مجاني.",
    canonicalPath: "/apply",
    keywords: "تسجيل جامعة ماليزيا، قبول ماليزيا، التقديم للدراسة في ماليزيا",
  });
  const [f, setF] = useState<ApplyForm>(() => initialForm(start));
  const [at, setAt] = useState(0);
  const [errors, setErrors] = useState<Errors>({});
  const [files, setFiles] = useState<Files>({});
  const [docErrors, setDocErrors] = useState<Partial<Record<DocKind, string>>>({});
  const [sending, setSending] = useState("");
  const [failed, setFailed] = useState(false);
  const busy = useRef(false);
  const form = useRef<HTMLFormElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  /** files already stored, so a second try does not send them again */
  const stored = useRef(new Map<File, { phone: string; path: string }>());

  const step = STEPS[at].id;
  const docs = DOCS.filter((d) => !d.only || d.only === f.track);
  const chosen = docs.flatMap((d) => (files[d.kind] ?? []).map((file) => ({ kind: d.kind, file })));
  const pack = packageOf(f);
  const uni = UNIVERSITIES.find((u) => u.name === f.university);

  useEffect(() => saveDraft(f), [f]);

  const set = <K extends keyof ApplyForm>(k: K, v: ApplyForm[K]) => {
    setF((s) => ({ ...s, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };
  function goTo(i: number) {
    setAt(i);
    setErrors({});
    setFailed(false);
    requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true });
      form.current?.scrollIntoView({ block: "start", behavior: "smooth" });
    });
  }
  function showErrors(e: Errors) {
    setErrors(e);
    requestAnimationFrame(() => {
      const first = form.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
      first?.focus({ preventScroll: true });
      (first?.closest("fieldset") ?? first)?.scrollIntoView({ block: "center", behavior: "smooth" });
    });
  }

  function addFiles(kind: DocKind, list: File[], multiple: boolean) {
    const problem: string[] = [];
    const ok = list.filter((file) => {
      const p = fileProblem(file);
      if (p === "type") problem.push(`«${file.name}»: الصيغة غير مقبولة. أرسل PDF أو صورة JPG أو PNG.`);
      if (p === "size") problem.push(`«${file.name}»: الحجم يجب أن يكون أقل من 10 MB.`);
      return !p;
    });
    const room = MAX_FILES - chosen.length + (multiple ? 0 : files[kind]?.length ?? 0);
    if (ok.length > room) problem.push(`الحد الأقصى ${MAX_FILES} ملفاً.`);
    const add = ok.slice(0, Math.max(0, room));
    if (add.length) setFiles((c) => ({ ...c, [kind]: multiple ? [...(c[kind] ?? []), ...add] : add.slice(0, 1) }));
    setDocErrors((c) => ({ ...c, [kind]: problem.join(" ") }));
  }

  async function next(ev: FormEvent) {
    ev.preventDefault();
    if (busy.current) return;
    if (step !== "review") {
      const e = problems(f, step);
      return Object.keys(e).length ? showErrors(e) : goTo(at + 1);
    }
    // A draft restored from an older visit may miss an answer: go back to it
    for (let i = 0; i < at; i++) {
      const e = problems(f, STEPS[i].id);
      if (Object.keys(e).length) { goTo(i); return showErrors(e); }
    }
    await send();
  }

  async function send() {
    busy.current = true;
    setFailed(false);
    const phone = phoneKey(f.phone);
    const documents: { kind: DocKind; path: string }[] = [];
    const lost: string[] = [];
    try {
      for (const [i, { kind, file }] of chosen.entries()) {
        setSending(`نرفع الوثائق ${i + 1} من ${chosen.length}`);
        const done = stored.current.get(file);
        try {
          const path = done?.phone === phone ? done.path : await uploadOne(phone, kind, file);
          stored.current.set(file, { phone, path });
          documents.push({ kind, path });
        } catch {
          lost.push(file.name); // the request still goes through; the visitor is told which file is missing
        }
      }
      setSending("نرسل الطلب");
      const r = await fetch("/api/student-form", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(toPayload(f, documents)),
        signal: AbortSignal.timeout(30_000),
      });
      // Only a real "ok" from our server counts as received
      if (!r.ok || !(await r.json()).ok) throw new Error(String(r.status));
      clearDraft();
      navigate("thank-you", { failedFiles: lost });
    } catch {
      setFailed(true);
      setSending("");
    } finally {
      busy.current = false;
    }
  }

  return (
    <div dir="rtl" className="min-h-screen on-mist">
      <PageHero title="سجّل للدراسة في ماليزيا" lead="أربع خطوات قصيرة، ثم يراجع فريقنا طلبك ويتواصل معك على واتساب. التسجيل معنا مجاني وبدون التزام." />
      <div className="wrap py-8 sm:py-12 pb-24 grid lg:grid-cols-[minmax(0,1fr)_20rem] gap-8 items-start">
        <form ref={form} onSubmit={next} noValidate className="panel p-5 sm:p-9 scroll-mt-24">
          <ol className="steps" style={{ "--p": at / (STEPS.length - 1) } as React.CSSProperties}>
            {STEPS.map((s, i) => (
              <li key={s.id} aria-current={i === at ? "step" : undefined} data-done={i < at}>
                <button type="button" disabled={i >= at || !!sending} onClick={() => goTo(i)}>
                  <span className="step-dot">{i < at ? <Check size={15} /> : i === at ? <Plane size={15} className="-rotate-[135deg]" /> : i + 1}</span>{s.label}
                </button>
              </li>
            ))}
          </ol>

          <h2 ref={heading} tabIndex={-1} className="text-2xl font-semibold mt-9 mb-6 outline-none">{TITLES[step]}</h2>

          <div key={step} className="form-step space-y-7">
            {step === "study" && (
              <>
                <fieldset>
                  <legend className="sr-only">نوع الدراسة</legend>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {TRACKS.map(({ id, icon: Icon, title, text: t }) => (
                      <label key={id} className="track">
                        <input type="radio" name="track" checked={f.track === id} onChange={() => set("track", id)} />
                        <span><Icon size={24} className="flex-shrink-0" /><span><b>{title}</b><small>{t}</small></span></span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                {f.track === "university" ? (
                  <>
                    <Choice label="المستوى الذي تريد دراسته" options={STUDY_LEVELS.map((l) => ({ value: l.key, label: l.label }))} value={f.studyLevel} onChange={(v) => set("studyLevel", v)} error={errors.studyLevel} />
                    <div>
                      <label htmlFor="uni" className="form-label">الجامعة</label>
                      <select id="uni" className="field" value={f.university} onChange={(e) => setF((s) => ({ ...s, university: e.target.value, course: "" }))}>
                        <option value="">لم أقرر بعد، ساعدوني في الاختيار</option>
                        {UNIVERSITIES.map((u) => <option key={u.id} value={u.name}>{u.nameAr}{u.nameAr.includes(u.name) ? "" : ` — ${u.name}`}</option>)}
                      </select>
                    </div>
                    <CourseField value={f.course} uniId={uni?.dbId} level={f.studyLevel} onText={(v) => set("course", v)}
                      onPick={(c) => setF((s) => ({ ...s, course: c.name, studyLevel: c.level, university: universityByDbId(c.uniId)?.name ?? s.university }))} />
                    <Choice label="متى تريد أن تبدأ؟" optional options={text(STARTS)} value={f.start} onChange={(v) => set("start", v)} />
                  </>
                ) : (
                  <>
                    <Choice label="البرنامج في معهد Cambright" grid="sm:grid-cols-2" options={(Object.keys(PROGRAMS) as CambrightProgram[]).map((k) => ({ value: k, label: PROGRAMS[k].name }))}
                      value={f.program} onChange={(v) => set("program", v)} />
                    <Choice label={f.program === "private" ? "عدد الساعات" : "المدة"} grid="grid-cols-3 sm:grid-cols-4" options={amountsOf(f.program)} value={pack.value} onChange={(v) => set("amount", v)} />
                    <p className="flex flex-wrap items-baseline gap-x-3 rounded-2xl bg-[#f1f8ee] px-5 py-4" aria-live="polite">
                      <span className="num font-heading text-2xl font-bold text-[var(--leaf)]"><bdi>{rm(pack.total)}</bdi></span>
                      <span className="text-sm text-[var(--soft)]">يشمل الدراسة والتسجيل والضريبة{f.program !== "private" && " والكتب"}</span>
                    </p>
                    <div>
                      <label htmlFor="term" className="form-label">بداية الدورة</label>
                      <select id="term" className="field" value={f.term} onChange={(e) => set("term", e.target.value)}>
                        <option value="">{UNDECIDED}</option>
                        {openTerms().map((t) => <option key={t}>{t}</option>)}
                      </select>
                    </div>
                  </>
                )}
              </>
            )}

            {step === "person" && (
              <>
                <Choice label="من يملأ هذا الطلب؟" options={[{ value: "student", label: "الطالب" }, { value: "parent", label: "ولي الأمر" }]} value={f.who} onChange={(v) => set("who", v)} />
                <div className="grid sm:grid-cols-2 gap-x-5 gap-y-6">
                  <TextField label="اسم الطالب ولقبه" value={f.fullName} onChange={(v) => set("fullName", v)} autoComplete={f.who === "student" ? "name" : "off"} error={errors.fullName} />
                  <TextField label="رقم واتساب" type="tel" inputMode="tel" dir="ltr" className="text-right" placeholder="0555 12 34 56" value={f.phone} onChange={(v) => set("phone", v)} autoComplete="tel" error={errors.phone} hint="نتواصل معك على هذا الرقم." />
                  <TextField label="البريد الإلكتروني" optional type="email" inputMode="email" dir="ltr" value={f.email} onChange={(v) => set("email", v)} autoComplete="email" error={errors.email} />
                  <TextField label="الولاية" optional value={f.wilaya} onChange={(v) => set("wilaya", v)} autoComplete="address-level1" />
                </div>
                <Choice label="المستوى الدراسي الحالي" options={text(CURRENT_LEVELS)} value={f.currentLevel} onChange={(v) => set("currentLevel", v)} error={errors.currentLevel} />
                <div className="grid sm:grid-cols-2 gap-x-5 gap-y-6">
                  <TextField label="المعدل" optional inputMode="decimal" maxLength={12} placeholder="مثال: 13.5" value={f.average} onChange={(v) => set("average", v)} hint="معدل البكالوريا أو آخر شهادة." />
                </div>
                <Choice label="مستواك في الإنجليزية" optional options={text(ENGLISH)} value={f.english} onChange={(v) => set("english", v)} />
                {f.track === "university" && <Choice label="ميزانية الدراسة للسنة" optional options={BUDGETS.map((b) => ({ value: b, label: <bdi>{b}</bdi> }))} value={f.budget} onChange={(v) => set("budget", v)} />}
                <details className="more" open={f.who === "parent" || !!f.parentName || undefined}>
                  <summary>معلومات ولي الأمر (اختياري)</summary>
                  <div className="grid sm:grid-cols-2 gap-x-5 gap-y-6 pt-4">
                    <TextField label="اسم ولي الأمر" value={f.parentName} onChange={(v) => set("parentName", v)} />
                    <TextField label="هاتف ولي الأمر" type="tel" inputMode="tel" dir="ltr" value={f.parentPhone} onChange={(v) => set("parentPhone", v)} />
                  </div>
                </details>
              </>
            )}

            {step === "docs" && (
              <>
                <p className="lead !-mt-3">أرسل ما هو جاهز الآن، والباقي لاحقاً. يمكنك تخطي هذه الخطوة. <bdi>PDF</bdi> أو صورة، حتى <bdi>10 MB</bdi> للملف.</p>
                <div className="space-y-3">
                  {docs.map((d) => (
                    <DocField key={d.kind} label={d.label} hint={d.hint} example={d.example} multiple={d.multiple} files={files[d.kind] ?? []} error={docErrors[d.kind]}
                      onAdd={(l) => addFiles(d.kind, l, d.multiple)} onRemove={(i) => setFiles((c) => ({ ...c, [d.kind]: c[d.kind]?.filter((_, j) => j !== i) }))} />
                  ))}
                </div>
                <p className="flex gap-2 text-sm text-[var(--soft)]"><Lock size={16} className="mt-1 flex-shrink-0" />تُحفظ وثائقك في مكان خاص لا يفتحه إلا فريق Algeria2Malaysia.</p>
              </>
            )}

            {step === "review" && (
              <>
                <Summary title="الدراسة" rows={studySummary(f)} onEdit={() => goTo(0)} />
                <Summary title="معلومات الطالب" rows={personSummary(f)} onEdit={() => goTo(1)} />
                <Summary title="الوثائق" onEdit={() => goTo(2)}
                  rows={chosen.length ? docs.filter((d) => files[d.kind]?.length).map((d) => [d.label, files[d.kind]!.length > 1 ? `${files[d.kind]!.length} ملفات` : files[d.kind]![0].name]) : [["الملفات", "لا شيء بعد، نطلبها منك لاحقاً"]]} />
                <Choice label="كيف عرفتنا؟" optional options={text(CHANNELS)} value={f.channel} onChange={(v) => set("channel", v)} />
                <div>
                  <label htmlFor="notes" className="form-label">سؤال أو ملاحظة <span>(اختياري)</span></label>
                  <textarea id="notes" rows={3} maxLength={600} className="field" value={f.notes} onChange={(e) => set("notes", e.target.value)} />
                </div>
              </>
            )}
          </div>

          <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.website} onChange={(e) => set("website", e.target.value)} className="absolute w-0 h-0 opacity-0 pointer-events-none" />

          {failed && (
            <div role="alert" className="mt-7 rounded-2xl bg-red-50 text-red-900 p-5">
              <p className="font-semibold">لم يصلنا طلبك.</p>
              <p className="mt-1 mb-4">تأكد من الإنترنت وأعد الإرسال، أو أرسله لنا على واتساب. إجاباتك محفوظة هنا.</p>
              <a href={waLink(asMessage(f))} target="_blank" rel="noopener noreferrer" className="btn btn-md btn-wa-solid"><WhatsAppIcon />أرسل الطلب على واتساب</a>
            </div>
          )}

          <div className="flex gap-3 mt-9 pt-6 border-t border-[var(--line)]">
            {at > 0 && <button type="button" disabled={!!sending} onClick={() => goTo(at - 1)} className="btn btn-lg btn-line"><ArrowRight size={18} />السابق</button>}
            <button type="submit" disabled={!!sending} className="btn btn-lg btn-green flex-1 sm:flex-none sm:min-w-52 sm:ms-auto">
              {sending ? <><Loader2 size={18} className="animate-spin" /><span aria-live="polite">{sending}</span></>
                : step === "review" ? "أرسل الطلب"
                : <>{step === "docs" && !chosen.length ? "تخطَّ الآن" : "التالي"}<ArrowLeft size={18} className="go" /></>}
            </button>
          </div>
          {step === "review" && <p className="text-sm text-[var(--soft)] mt-4">بإرسال الطلب توافق على أن يستعمل فريقنا معلوماتك للتواصل معك وتجهيز ملف التسجيل.</p>}
        </form>

        <aside className="hidden lg:block sticky top-28 space-y-7">
          <div>
            <h2 className="font-semibold text-lg mb-3">طلبك</h2>
            <Rows rows={studySummary(f)} />
          </div>
          <div>
            <h2 className="font-semibold text-lg mb-2">بعد الإرسال</h2>
            <p className="text-[var(--soft)] leading-relaxed">نراجع ملفك، ثم نراسلك على واتساب بالخيارات المناسبة والوثائق الناقصة.</p>
          </div>
          <a href={waLink("السلام عليكم، عندي سؤال قبل ملء طلب التسجيل.")} target="_blank" rel="noopener noreferrer" className="btn btn-md btn-wa-soft"><WhatsAppIcon />عندي سؤال أولاً</a>
        </aside>
      </div>
    </div>
  );
}

function Rows({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="divide-y divide-[var(--line)]">
      {rows.filter(([, v]) => v).map(([k, v]) => (
        <div key={k} className="flex justify-between gap-5 py-2.5"><dt className="text-[var(--soft)] flex-shrink-0">{k}</dt><dd className="font-medium text-left min-w-0 break-words"><bdi dir={/[\u0600-\u06ff]/.test(v) ? "rtl" : "ltr"}>{v}</bdi></dd></div>
      ))}
    </dl>
  );
}

function Summary({ title, rows, onEdit }: { title: string; rows: [string, string][]; onEdit: () => void }) {
  return (
    <section>
      <div className="flex items-center justify-between"><h3 className="font-semibold text-lg">{title}</h3><button type="button" onClick={onEdit} className="link min-h-10 px-1">تعديل<span className="sr-only"> {title}</span></button></div>
      <Rows rows={rows} />
    </section>
  );
}
