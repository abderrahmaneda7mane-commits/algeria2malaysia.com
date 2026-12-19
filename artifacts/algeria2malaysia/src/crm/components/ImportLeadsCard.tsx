import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { FileUp, CheckCircle2, RefreshCw, MinusCircle, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";
import { intakeKey, intakesFromCsv, planMerge, type Intake, type LeadRow, type MergePlan, triageOf } from "../../../api/_lib/leadMerge";
import { formatPhone } from "../lib/phone";
import { Btn, Card, GradeBadge } from "./ui";

/**
 * Dashboard drop zone: "اسحب ملف العملاء الجدد هنا".
 * Takes the CSV the WhatsApp AI agent sends ("Your customer info is ready"),
 * shows what will happen (new / updated / unchanged) and only writes after "أضف".
 * Same merge rule as the student form (api/_lib/leadMerge.ts): one customer per phone,
 * only empty fields are filled, the grade only goes up.
 */

type Row = { intake: Intake; plan: MergePlan };
type Preview = { file: string; rows: Row[]; skipped: number };

const LEAD_COLS =
  "id, phone, full_name, email, wilaya, program, level, passport, budget, intake, grade, bot_summary, program_type, duration_months, university, details, stage";

function db() {
  if (!supabase) throw new Error("Supabase غير مضبوط.");
  return supabase;
}

/** Existing leads by phone, and by "@handle" (stored as the name) for chats without a number. */
async function existingByKey(keys: string[]): Promise<Map<string, LeadRow>> {
  const out = new Map<string, LeadRow>();
  const lookups: [string, string[]][] = [
    ["phone", keys.filter((k) => !k.startsWith("@"))],
    ["full_name", keys.filter((k) => k.startsWith("@"))],
  ];
  for (const [col, list] of lookups) {
    for (let i = 0; i < list.length; i += 100) {
      const { data, error } = await db()
        .from("leads")
        .select(LEAD_COLS)
        .in(col, list.slice(i, i + 100))
        .order("created_at", { ascending: true });
      if (error) throw new Error(error.message);
      // Oldest first, so if there are already duplicates the newest one wins (same as the website forms)
      for (const l of (data ?? []) as LeadRow[]) {
        const k = col === "phone" ? l.phone : l.full_name;
        if (k) out.set(k, l);
      }
    }
  }
  return out;
}

async function readFile(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  const utf8 = new TextDecoder("utf-8").decode(buf);
  // Excel sometimes re-saves the CSV as UTF-16
  if (utf8.includes("\u0000")) return new TextDecoder("utf-16le").decode(buf);
  return utf8;
}

export default function ImportLeadsCard() {
  const qc = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<Preview | null>(null);

  async function load(files: FileList | File[]) {
    const list = Array.from(files).filter((f) => /\.csv$|text\/csv|excel/i.test(f.name + " " + f.type));
    if (!list.length) {
      toast.error("حط ملف CSV اللي يبعثو الواتساب (lead_gen_….csv).");
      return;
    }
    setBusy(true);
    try {
      const all: Intake[] = [];
      let skipped = 0;
      for (const f of list) {
        const r = intakesFromCsv(await readFile(f));
        all.push(...r.intakes);
        skipped += r.skipped;
      }
      // Same phone in two files → keep the first one, completed by the next
      const byPhone = new Map<string, Intake>();
      for (const i of all) {
        const prev = byPhone.get(intakeKey(i));
        if (!prev) byPhone.set(intakeKey(i), i);
        else {
          const p = prev as unknown as Record<string, unknown>;
          for (const [k, v] of Object.entries(i)) if (v && !p[k]) p[k] = v;
        }
      }
      const intakes = [...byPhone.values()];
      const existing = await existingByKey(intakes.map(intakeKey));
      const now = new Date().toISOString();
      const rows = intakes.map((intake) => ({ intake, plan: planMerge(existing.get(intakeKey(intake)) ?? null, intake, "whatsapp_ai", now) }));
      // Best customers first: grade, then priority
      rows.sort((a, b) => (a.plan.grade ?? "Z").localeCompare(b.plan.grade ?? "Z") || triageOf(b.intake).score - triageOf(a.intake).score);
      setPreview({ file: list.map((f) => f.name).join("، "), rows, skipped });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function apply() {
    if (!preview) return;
    setBusy(true);
    let added = 0, updated = 0, failed = 0;
    try {
      const inserts = preview.rows.map((r) => r.plan).filter((p) => p.kind === "insert");
      for (let i = 0; i < inserts.length; i += 50) {
        const chunk = inserts.slice(i, i + 50);
        const { data, error } = await db().from("leads").insert(chunk.map((p) => p.row)).select("id, phone, full_name");
        if (error) { failed += chunk.length; console.error(error); continue; }
        added += data?.length ?? 0;
        const byKey = new Map(chunk.map((p) => [p.phone, p.activity]));
        const acts = (data ?? []).map((l) => ({
          lead_id: l.id, kind: "system", author: "import",
          body: byKey.get(l.phone ?? "") ?? byKey.get(l.full_name ?? "") ?? "أضيف من ملف واتساب (AI)",
        }));
        if (acts.length) await db().from("lead_activities").insert(acts);
      }

      const updates = preview.rows.map((r) => r.plan).filter((p) => p.kind === "update");
      const acts: { lead_id: string; kind: string; body: string; author: string }[] = [];
      for (const p of updates) {
        const { error } = await db().from("leads").update(p.patch).eq("id", p.id);
        if (error) { failed++; console.error(error); continue; }
        updated++;
        acts.push({ lead_id: p.id, kind: "system", body: p.activity, author: "import" });
      }
      for (let i = 0; i < acts.length; i += 100) await db().from("lead_activities").insert(acts.slice(i, i + 100));

      const msg = `تمت الإضافة: ${added} جديد، ${updated} تحدّث${failed ? `، ${failed} ما تسجلش` : ""}`;
      if (failed) toast.warning(msg); else toast.success(msg);
      setPreview(null);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
      qc.invalidateQueries({ queryKey: ["leads"] });
      qc.invalidateQueries({ queryKey: ["activities"] });
    }
  }

  if (preview) {
    const n = { insert: 0, update: 0, same: 0 };
    for (const r of preview.rows) n[r.plan.kind]++;
    return (
      <Card>
        <div className="flex flex-wrap items-center gap-2 border-b border-neutral-100 px-4 py-3">
          <FileUp className="size-4 text-brand-700" />
          <h2 className="text-sm font-bold">معاينة قبل الإضافة</h2>
          <span className="truncate text-xs text-neutral-500" dir="ltr">{preview.file}</span>
        </div>
        <div className="grid grid-cols-3 gap-2 p-4 text-center text-sm">
          <Count icon={<UserPlus className="size-4" />} label="عملاء جدد" value={n.insert} tone="text-brand-800 bg-brand-50" />
          <Count icon={<RefreshCw className="size-4" />} label="يتحدّثو (معلومات ناقصة)" value={n.update} tone="text-amber-800 bg-amber-50" />
          <Count icon={<MinusCircle className="size-4" />} label="بلا تغيير" value={n.same} tone="text-neutral-600 bg-neutral-100" />
        </div>
        {preview.skipped > 0 && (
          <p className="px-4 pb-2 text-xs text-neutral-500">تخطّينا {preview.skipped} سطر بلا رقم أو بلا حتى معلومة.</p>
        )}
        <ul className="max-h-96 divide-y divide-neutral-100 overflow-y-auto border-t border-neutral-100">
          {preview.rows.map(({ intake, plan }) => (
            <li key={plan.phone} className="flex items-start gap-3 px-4 py-2.5 text-sm">
              <GradeBadge grade={plan.grade} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold" dir="ltr">{plan.phone.startsWith("@") ? plan.phone : formatPhone(plan.phone)}</span>
                  <span className="text-[11px] font-bold tabular-nums text-neutral-400">{triageOf(intake).score}/100</span>
                </div>
                <div className="line-clamp-2 text-xs text-neutral-600">
                  {intake.summary || [intake.program, intake.level, intake.duration].filter(Boolean).join(" · ") || "—"}
                </div>
                {plan.kind === "update" && (
                  <div className="mt-0.5 text-xs text-amber-700">يتزاد: {plan.filled.join("، ")}</div>
                )}
              </div>
              <span className={cn(
                "shrink-0 rounded-full px-2 py-0.5 text-xs font-bold",
                plan.kind === "insert" ? "bg-brand-50 text-brand-800" : plan.kind === "update" ? "bg-amber-50 text-amber-800" : "bg-neutral-100 text-neutral-500",
              )}>
                {plan.kind === "insert" ? "جديد" : plan.kind === "update" ? "تحديث" : "موجود"}
              </span>
            </li>
          ))}
        </ul>
        <div className="flex items-center justify-end gap-2 border-t border-neutral-100 px-4 py-3">
          <Btn variant="ghost" onClick={() => setPreview(null)} disabled={busy}>إلغاء</Btn>
          <Btn variant="primary" onClick={apply} loading={busy} disabled={n.insert + n.update === 0}>
            <CheckCircle2 className="size-4" /> أضف {n.insert + n.update} للـ CRM
          </Btn>
        </div>
      </Card>
    );
  }

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => input.current?.click()}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") input.current?.click(); }}
      onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => { e.preventDefault(); setDrag(false); load(e.dataTransfer.files); }}
      className={cn(
        "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors",
        drag ? "border-brand-600 bg-brand-50" : "border-neutral-300 bg-white hover:border-brand-400 hover:bg-brand-50/40",
      )}
    >
      <FileUp className={cn("size-7", drag ? "text-brand-700" : "text-neutral-400")} />
      <div className="text-sm font-bold text-neutral-800">{busy ? "نقرا الملف…" : "أضف العملاء الجدد"}</div>
      <div className="text-xs text-neutral-500">
        اسحب هنا ملف الواتساب <span dir="ltr">(lead_gen_….csv)</span> ولا اضغط باش تختارو. العميل الموجود ما يتعاودش، تتزاد غير المعلومات الناقصة.
      </div>
      <input
        ref={input}
        type="file"
        accept=".csv,text/csv"
        multiple
        hidden
        onChange={(e) => { if (e.target.files) load(e.target.files); e.target.value = ""; }}
      />
    </div>
  );
}

function Count({ icon, label, value, tone }: { icon: React.ReactNode; label: string; value: number; tone: string }) {
  return (
    <div className={cn("rounded-lg px-2 py-3", tone)}>
      <div className="flex items-center justify-center gap-1 text-2xl font-extrabold tabular-nums">{icon}{value}</div>
      <div className="mt-0.5 text-xs font-semibold">{label}</div>
    </div>
  );
}
