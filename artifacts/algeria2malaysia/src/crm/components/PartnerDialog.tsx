import { useEffect, useState } from "react";
import { toast } from "sonner";
import { normalizeCode, useSavePartner } from "../lib/api";
import type { Partner, PartnerInput } from "../lib/types";
import { PARTNER_KIND_LABEL, partnerLink } from "../lib/types";
import { Btn, ErrorBox, Field, Modal, SelectInput, TextArea, TextInput, optionsOf } from "./ui";

const EMPTY: PartnerInput = { kind: "influencer", active: true };

export default function PartnerDialog({
  open, onClose, partner, onSaved,
}: { open: boolean; onClose: () => void; partner?: Partner | null; onSaved?: (p: Partner) => void }) {
  const save = useSavePartner();
  const [form, setForm] = useState<PartnerInput>(EMPTY);

  useEffect(() => {
    if (open) {
      setForm(partner ? { ...partner } : EMPTY);
      save.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, partner]);

  const set = (p: PartnerInput) => setForm((f) => ({ ...f, ...p }));
  const code = normalizeCode(form.code ?? "");

  function submit() {
    if (!form.name?.trim()) { toast.error("لازم الاسم"); return; }
    if (code.length < 2) { toast.error("لازم كود من حرفين على الأقل"); return; }
    const input: PartnerInput = {
      name: form.name, code, kind: form.kind, phone: form.phone, email: form.email,
      payout_method: form.payout_method, notes: form.notes, active: form.active,
    };
    save.mutate({ id: partner?.id, input }, {
      onSuccess: (p) => { toast.success(partner ? "تم حفظ الشريك" : "تم إضافة الشريك"); onSaved?.(p); onClose(); },
    });
  }

  return (
    <Modal open={open} onClose={onClose} title={partner ? `تعديل ${partner.name}` : "شريك جديد"}>
      <div className="space-y-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="الاسم">
            <TextInput value={form.name ?? ""} onChange={(e) => set({ name: e.target.value })} placeholder="مثلاً: Karim Vlogs" />
          </Field>
          <Field label="الكود (حروف لاتينية وأرقام)">
            <TextInput dir="ltr" value={form.code ?? ""} onChange={(e) => set({ code: normalizeCode(e.target.value) })} placeholder="KARIM" />
          </Field>
          <Field label="النوع">
            <SelectInput value={form.kind} onChange={(kind) => set({ kind: kind ?? "influencer" })} options={optionsOf(PARTNER_KIND_LABEL)} />
          </Field>
          <Field label="رقم الهاتف">
            <TextInput dir="ltr" inputMode="tel" value={form.phone ?? ""} onChange={(e) => set({ phone: e.target.value })} />
          </Field>
          <Field label="الإيميل">
            <TextInput dir="ltr" type="email" value={form.email ?? ""} onChange={(e) => set({ email: e.target.value })} />
          </Field>
          <Field label="طريقة الدفع">
            <TextInput value={form.payout_method ?? ""} onChange={(e) => set({ payout_method: e.target.value })} placeholder="BaridiMob / CCP / كاش…" />
          </Field>
        </div>
        <Field label="ملاحظات">
          <TextArea rows={2} value={form.notes ?? ""} onChange={(e) => set({ notes: e.target.value })} />
        </Field>
        <label className="flex items-center gap-2 text-sm font-semibold text-neutral-700">
          <input type="checkbox" className="accent-brand-700" checked={form.active ?? true} onChange={(e) => set({ active: e.target.checked })} />
          شريك نشط (الكود يخدم والصفحة تاعو مفتوحة)
        </label>
        {code.length >= 2 && (
          <p className="rounded-lg bg-neutral-50 px-3 py-2 text-xs text-neutral-600">
            الرابط تاعو: <span dir="ltr" className="font-mono font-semibold text-neutral-900">{partnerLink(code)}</span>
          </p>
        )}
        {save.error && <ErrorBox error={save.error} />}
        <div className="flex justify-end gap-2 border-t border-neutral-100 pt-4">
          <Btn variant="ghost" onClick={onClose}>إلغاء</Btn>
          <Btn variant="primary" onClick={submit} loading={save.isPending}>حفظ</Btn>
        </div>
      </div>
    </Modal>
  );
}
