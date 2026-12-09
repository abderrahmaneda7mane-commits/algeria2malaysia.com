import { useEffect, type ReactNode } from "react";
import { formatDistanceToNowStrict, format } from "date-fns";
import { ar } from "date-fns/locale";
import { X, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatPhone } from "../lib/phone";
import type { Grade, Stage } from "../lib/types";
import { GRADE_LABEL, STAGE_LABEL } from "../lib/types";

/* ── Dates ─────────────────────────────────────────────── */

export function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function addDaysISO(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function timeAgo(iso: string): string {
  return formatDistanceToNowStrict(new Date(iso), { locale: ar, addSuffix: true });
}

export function shortDate(iso: string): string {
  return format(new Date(iso), "d MMM yyyy", { locale: ar });
}

export function shortDateTime(iso: string): string {
  return format(new Date(iso), "d MMM، HH:mm", { locale: ar });
}

/* ── Badges ────────────────────────────────────────────── */

const GRADE_STYLE: Record<Grade, string> = {
  A: "bg-brand-600 text-white",
  B: "bg-gold-100 text-gold-800 ring-1 ring-gold-300",
  C: "bg-neutral-100 text-neutral-600 ring-1 ring-neutral-300",
};

export function GradeBadge({ grade, long = false }: { grade: Grade | null; long?: boolean }) {
  if (!grade) {
    return <span className="inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold bg-white text-neutral-500 ring-1 ring-dashed ring-neutral-300">غير مصنّف</span>;
  }
  return (
    <span className={cn("inline-flex items-center rounded-md px-2 py-0.5 text-xs font-bold", GRADE_STYLE[grade])}>
      {long ? GRADE_LABEL[grade] : grade}
    </span>
  );
}

export function StageBadge({ stage }: { stage: Stage }) {
  const tone =
    stage === "lost" ? "bg-red-50 text-red-700 ring-red-200"
    : stage === "arrived" || stage === "deposit" || stage === "visa" ? "bg-brand-50 text-brand-800 ring-brand-200"
    : "bg-white text-neutral-700 ring-neutral-200";
  return <span className={cn("inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ring-1", tone)}>{STAGE_LABEL[stage]}</span>;
}

export function Chip({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn("inline-flex items-center rounded-md bg-neutral-100 px-1.5 py-0.5 text-[11px] font-medium text-neutral-600", className)}>{children}</span>;
}

/* ── Form controls ─────────────────────────────────────── */

export function Field({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn("block space-y-1", className)}>
      <span className="block text-xs font-semibold text-neutral-600">{label}</span>
      {children}
    </label>
  );
}

const control =
  "w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-brand-400 focus:border-transparent disabled:bg-neutral-50";

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cn(control, props.className)} />;
}

export function TextArea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={cn(control, "min-h-[80px] resize-y", props.className)} />;
}

export function SelectInput<T extends string>({
  value, onChange, options, placeholder = "—", className,
}: {
  value: T | null | undefined;
  // T is inferred from `options`; NoInfer keeps a useState setter from widening it to string
  onChange: (v: NoInfer<T> | null) => void;
  options: { value: T; label: string }[];
  placeholder?: string;
  className?: string;
}) {
  return (
    <select
      value={value ?? ""}
      onChange={(e) => onChange((e.target.value || null) as T | null)}
      className={cn(control, "pe-8", className)}
    >
      <option value="">{placeholder}</option>
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}

export function optionsOf<T extends string>(labels: Record<T, string>) {
  return (Object.keys(labels) as T[]).map((value) => ({ value, label: labels[value] }));
}

/* ── Buttons ───────────────────────────────────────────── */

type BtnVariant = "primary" | "secondary" | "ghost" | "danger" | "whatsapp";

const BTN: Record<BtnVariant, string> = {
  primary: "bg-brand-700 text-white hover:bg-brand-800",
  secondary: "bg-white text-neutral-800 ring-1 ring-neutral-200 hover:bg-neutral-50",
  ghost: "text-neutral-600 hover:bg-neutral-100",
  danger: "bg-white text-red-700 ring-1 ring-red-200 hover:bg-red-50",
  whatsapp: "bg-[#25D366] text-white hover:bg-[#1ebe5a]",
};

export function Btn({
  variant = "secondary", loading, className, children, ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; loading?: boolean }) {
  return (
    <button
      {...props}
      disabled={props.disabled || loading}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition-colors disabled:opacity-50 disabled:pointer-events-none",
        BTN[variant], className,
      )}
    >
      {loading && <Loader2 className="size-4 animate-spin" />}
      {children}
    </button>
  );
}

export function LinkBtn({
  variant = "secondary", className, children, ...props
}: React.AnchorHTMLAttributes<HTMLAnchorElement> & { variant?: BtnVariant }) {
  return (
    <a
      {...props}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition-colors",
        BTN[variant], className,
      )}
    >
      {children}
    </a>
  );
}

/* ── Layout bits ───────────────────────────────────────── */

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("rounded-xl border border-neutral-200 bg-white", className)}>{children}</div>;
}

export function Spinner({ label = "جاري التحميل…" }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-sm text-neutral-500">
      <Loader2 className="size-5 animate-spin" /> {label}
    </div>
  );
}

export function ErrorBox({ error }: { error: unknown }) {
  const msg = error instanceof Error ? error.message : String(error);
  return (
    <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
      <div className="font-bold mb-1">صار خطأ</div>
      <div dir="auto" className="break-words">{msg}</div>
    </div>
  );
}

export function Modal({
  open, onClose, title, children, wide,
}: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 sm:p-8" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn("w-full rounded-2xl bg-white shadow-xl", wide ? "max-w-2xl" : "max-w-lg")}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-neutral-100 px-5 py-4">
          <h2 className="text-base font-bold text-neutral-900">{title}</h2>
          <button onClick={onClose} className="rounded-md p-1 text-neutral-500 hover:bg-neutral-100" aria-label="إغلاق">
            <X className="size-5" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function displayName(lead: { full_name: string | null; phone: string | null }): string {
  if (lead.full_name) return lead.full_name;
  // U+2066…U+2069 isolate the number so "+213…" is not flipped inside Arabic text
  return lead.phone ? `⁦${formatPhone(lead.phone)}⁩` : "بدون اسم";
}
