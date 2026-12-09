import type { LeadInput } from "../lib/types";
import {
  BUDGET_LABEL, GRADE_LABEL, LEVEL_LABEL, PROGRAM_TYPE_LABEL, SOURCE_LABEL, STAGE_LABEL, VIDEO_LABEL, WHO_LABEL, YESNO_LABEL,
} from "../lib/types";
import { usePartners } from "../lib/api";
import { Field, SelectInput, TextInput, optionsOf } from "./ui";

/** The editable lead fields, shared by "new lead" and the lead page. */
export default function LeadFields({
  value, onChange, compact = false,
}: {
  value: LeadInput;
  onChange: (patch: LeadInput) => void;
  compact?: boolean;
}) {
  const v = value;
  const { data: partners } = usePartners();
  return (
    <div className="space-y-5">
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="رقم الهاتف / واتساب">
          <TextInput dir="ltr" inputMode="tel" placeholder="0555 12 34 56" value={v.phone ?? ""} onChange={(e) => onChange({ phone: e.target.value })} />
        </Field>
        <Field label="الاسم">
          <TextInput value={v.full_name ?? ""} onChange={(e) => onChange({ full_name: e.target.value })} />
        </Field>
        <Field label="التصنيف">
          <SelectInput value={v.grade} onChange={(grade) => onChange({ grade })} options={optionsOf(GRADE_LABEL)} placeholder="غير مصنّف" />
        </Field>
        <Field label="المرحلة">
          <SelectInput value={v.stage} onChange={(stage) => onChange({ stage: stage ?? "new" })} options={optionsOf(STAGE_LABEL)} />
        </Field>
        <Field label="جا من فيديو">
          <SelectInput value={v.ad_video} onChange={(ad_video) => onChange({ ad_video })} options={optionsOf(VIDEO_LABEL)} placeholder="غير معروف" />
        </Field>
        <Field label="المصدر">
          <SelectInput value={v.source} onChange={(source) => onChange({ source: source ?? "whatsapp" })} options={optionsOf(SOURCE_LABEL)} />
        </Field>
      </section>

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="شكون حاب يقرا">
          <SelectInput value={v.who} onChange={(who) => onChange({ who })} options={optionsOf(WHO_LABEL)} />
        </Field>
        <Field label="المستوى">
          <SelectInput value={v.level} onChange={(level) => onChange({ level })} options={optionsOf(LEVEL_LABEL)} />
        </Field>
        <Field label="الميزانية">
          <SelectInput value={v.budget} onChange={(budget) => onChange({ budget })} options={optionsOf(BUDGET_LABEL)} />
        </Field>
        <Field label="جواز سفر صالح">
          <SelectInput value={v.passport} onChange={(passport) => onChange({ passport })} options={optionsOf(YESNO_LABEL)} />
        </Field>
        <Field label="التخصص">
          <TextInput placeholder="Cybersecurity / AI / FinTech…" value={v.program ?? ""} onChange={(e) => onChange({ program: e.target.value })} />
        </Field>
        <Field label="الولاية">
          <TextInput value={v.wilaya ?? ""} onChange={(e) => onChange({ wilaya: e.target.value })} />
        </Field>
        <Field label="الوقت المناسب للاتصال">
          <TextInput placeholder="مثلاً: مساءً بعد 6" value={v.best_call_time ?? ""} onChange={(e) => onChange({ best_call_time: e.target.value })} />
        </Field>
        <Field label="المتابعة القادمة">
          <TextInput type="date" value={v.next_follow_up ?? ""} onChange={(e) => onChange({ next_follow_up: e.target.value || null })} />
        </Field>
      </section>

      <section className="rounded-xl border border-gold-200 bg-gold-50/40 p-3">
        <h3 className="mb-2 text-xs font-bold text-gold-800">الشريك والعمولة</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="جا من طرف (شريك)">
            <SelectInput
              value={v.partner_id}
              onChange={(partner_id) => onChange({ partner_id })}
              options={(partners ?? []).filter((p) => p.active || p.id === v.partner_id).map((p) => ({ value: p.id, label: `${p.name} — ${p.code}` }))}
              placeholder="بدون شريك"
            />
          </Field>
          <Field label="واش قال العميل (مرجع)">
            <TextInput placeholder="مثلاً: KARIM أو اسم الشخص" value={v.partner_ref ?? ""} onChange={(e) => onChange({ partner_ref: e.target.value })} />
          </Field>
          <Field label="نوع البرنامج">
            <SelectInput value={v.program_type} onChange={(program_type) => onChange({ program_type: program_type ?? "university" })} options={optionsOf(PROGRAM_TYPE_LABEL)} />
          </Field>
          <Field label="المدة بالأشهر (للمعاهد)">
            <TextInput
              type="number" min={1} max={96} inputMode="numeric" placeholder="مثلاً: 6"
              value={v.duration_months ?? ""}
              onChange={(e) => onChange({ duration_months: e.target.value ? Math.max(1, Math.min(96, Number(e.target.value))) : null })}
            />
          </Field>
        </div>
      </section>

      {!compact && (
        <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="البريد الإلكتروني">
            <TextInput dir="ltr" type="email" value={v.email ?? ""} onChange={(e) => onChange({ email: e.target.value })} />
          </Field>
          <Field label="الجامعة">
            <TextInput value={v.university ?? ""} onChange={(e) => onChange({ university: e.target.value })} />
          </Field>
          <Field label="الدخول (Intake)">
            <TextInput placeholder="March 2027" value={v.intake ?? ""} onChange={(e) => onChange({ intake: e.target.value })} />
          </Field>
          <Field label="المسؤول عنه">
            <TextInput dir="ltr" placeholder="email@…" value={v.assigned_to ?? ""} onChange={(e) => onChange({ assigned_to: e.target.value })} />
          </Field>
          {v.stage === "lost" && (
            <Field label="سبب الخسارة" className="sm:col-span-2">
              <TextInput value={v.lost_reason ?? ""} onChange={(e) => onChange({ lost_reason: e.target.value })} />
            </Field>
          )}
        </section>
      )}
    </div>
  );
}
