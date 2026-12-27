import { useEffect, useId, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { Check, Paperclip, Plus, Upload, X } from "lucide-react";
import { searchCourses, loadUniversityCourses, type CatalogCourse } from "@/data/catalog";
import { levelLabel, universityByDbId, type LevelKey } from "@/data/universities";
import { ACCEPT } from "@/lib/studentDocs";

export function FieldError({ id, children }: { id: string; children?: string }) {
  return children ? <p id={id} className="form-error">{children}</p> : null;
}

export function TextField({ label, optional, hint, error, value, onChange, children, ...rest }: {
  label: string; optional?: boolean; hint?: ReactNode; error?: string; value: string; onChange: (v: string) => void; children?: ReactNode;
} & Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange">) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="form-label">{label}{optional && <span> (اختياري)</span>}</label>
      <input id={id} maxLength={160} {...rest} value={value} onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!error} aria-describedby={error ? `${id}-e` : hint ? `${id}-h` : undefined} className="field" />
      {children}
      {hint && !error && <p id={`${id}-h`} className="form-hint">{hint}</p>}
      <FieldError id={`${id}-e`}>{error}</FieldError>
    </div>
  );
}

/** One answer out of a few: real radio buttons, so keyboards and screen readers work. */
export function Choice<T extends string | number>({ label, optional, options, value, onChange, error, grid }: {
  label: string; optional?: boolean; options: { value: T; label: ReactNode }[]; value: T | ""; onChange: (v: T) => void; error?: string; grid?: string;
}) {
  const id = useId();
  return (
    <fieldset aria-describedby={error ? `${id}-e` : undefined}>
      <legend className="form-label">{label}{optional && <span> (اختياري)</span>}</legend>
      <div className={grid ? `grid gap-2 ${grid}` : "flex flex-wrap gap-2"}>
        {options.map((o) => (
          <label key={o.value} className="choice">
            <input type="radio" name={id} checked={value === o.value} onChange={() => onChange(o.value)} aria-invalid={!!error} />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
      <FieldError id={`${id}-e`}>{error}</FieldError>
    </fieldset>
  );
}

/** Free text with suggestions from the real course list (of the chosen university, or of all of them). */
export function CourseField({ value, uniId, level, onText, onPick }: {
  value: string; uniId?: number; level: LevelKey | ""; onText: (v: string) => void; onPick: (c: CatalogCourse) => void;
}) {
  const [open, setOpen] = useState(false);
  const [found, setFound] = useState<CatalogCourse[]>([]);

  useEffect(() => {
    if (!open) return;
    const words = value.toLowerCase().split(/\s+/).filter(Boolean);
    let live = true;
    const t = setTimeout(() => {
      const list = uniId
        ? loadUniversityCourses(uniId).then((all) => all.filter((c) => words.every((w) => c.name.toLowerCase().includes(w))))
        : value.trim().length > 1 ? searchCourses(value) : Promise.resolve([]);
      list.then((l) => live && setFound(l.filter((c) => !level || c.level === level).slice(0, 8)), () => live && setFound([]));
    }, 180);
    return () => { live = false; clearTimeout(t); };
  }, [open, value, uniId, level]);

  return (
    <div className="relative" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}
      onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}>
      <TextField label="التخصص" optional value={value} dir={value ? "auto" : "rtl"} autoComplete="off" placeholder="مثال: Computer Science"
        onChange={(v) => { onText(v); setOpen(true); }} onFocus={() => setOpen(true)}
        hint="اكتب بالإنجليزية لتظهر لك التخصصات المتوفرة، أو اتركه فارغاً ونقترح عليك.">
        {open && found.length > 0 && (
          <ul className="suggest" aria-label="تخصصات متوفرة">
            {found.map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => { onPick(c); setOpen(false); }}>
                  <bdi className="font-semibold">{c.name}</bdi>
                  <span>{levelLabel(c.level)}{!uniId && <>، <bdi>{universityByDbId(c.uniId)?.name}</bdi></>}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </TextField>
    </div>
  );
}

export function DocField({ label, hint, example, files, multiple, error, onAdd, onRemove }: {
  label: string; hint: string; example?: { href: string; label: string }; files: File[]; multiple: boolean; error?: string;
  onAdd: (l: File[]) => void; onRemove: (i: number) => void;
}) {
  const [over, setOver] = useState(false);
  const has = files.length > 0;
  return (
    <div className="doc-field" data-over={over} data-has={has}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); onAdd(Array.from(e.dataTransfer.files)); }}>
      <div className="flex items-center gap-3">
        <span className="doc-mark">{has ? <Check size={18} /> : <Paperclip size={18} />}</span>
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold">{label}</h3>
          <p className="text-sm text-[var(--soft)]">{hint}{example && <> <a href={example.href} target="_blank" rel="noopener" className="link whitespace-nowrap">{example.label}</a></>}</p>
        </div>
        {(multiple || !has) && (
          <label className="btn btn-sm btn-line doc-pick">
            {has ? <Plus size={16} /> : <Upload size={16} />}{has ? "أضف" : "ارفع"}<span className="sr-only"> {label}</span>
            <input type="file" accept={ACCEPT} multiple={multiple} className="sr-only" onChange={(e) => { onAdd(Array.from(e.target.files ?? [])); e.target.value = ""; }} />
          </label>
        )}
      </div>
      {has && (
        <ul className="mt-3 space-y-1.5">
          {files.map((f, i) => (
            <li key={`${f.name}-${i}`} className="flex items-center gap-2 text-sm bg-white rounded-xl ps-3 border border-[var(--line)]">
              <span className="min-w-0 flex-1 truncate" dir="auto">{f.name}</span>
              <span className="num text-[var(--soft)]" dir="ltr">{f.size < 1e6 ? `${Math.max(1, Math.round(f.size / 1024))} KB` : `${(f.size / 1048576).toFixed(1)} MB`}</span>
              <button type="button" onClick={() => onRemove(i)} aria-label={`احذف ${f.name}`} className="w-10 h-10 grid place-items-center text-[var(--soft)] hover:text-red-700"><X size={16} /></button>
            </li>
          ))}
        </ul>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  );
}
