import { useEffect, useState } from "react";
import { normalizePhone } from "../lib/phone";
import { useLocation } from "wouter";
import { Sparkles } from "lucide-react";
import { toast } from "sonner";
import { findLeadByPhone, useCreateLead, usePartners } from "../lib/api";
import { matchPartner, parseLeadSummary, videoOf } from "../lib/parseLeadSummary";
import type { Lead, LeadInput } from "../lib/types";
import LeadFields from "./LeadFields";
import { Btn, ErrorBox, Field, Modal, TextArea, displayName } from "./ui";

const EMPTY: LeadInput = { source: "whatsapp", stage: "new", university: "APU", intake: "March 2027", program_type: "university" };

/** A phone number written anywhere in shared text: +213 555 12 34 56, 0555123456, +60 11-1220 0603… */
function phoneIn(text: string): string | undefined {
  const m = text.match(/(?:\+|00)?\d[\d\s\-().]{7,18}\d/g) ?? [];
  for (const raw of m) {
    const d = normalizePhone(raw);
    if (d.length >= 10 && d.length <= 15) return d;
  }
  return undefined;
}

export default function NewLeadDialog({
  open, onClose, initialText, initialPhone,
}: {
  open: boolean;
  onClose: () => void;
  /** Text shared from WhatsApp (bot summary or a message), see /crm/new?text= */
  initialText?: string;
  initialPhone?: string;
}) {
  const [, navigate] = useLocation();
  const create = useCreateLead();
  const { data: partners } = usePartners();
  const [form, setForm] = useState<LeadInput>(EMPTY);
  const [summary, setSummary] = useState("");
  const [duplicate, setDuplicate] = useState<Lead | null>(null);
  const [checking, setChecking] = useState(false);

  function reset() {
    setForm(EMPTY);
    setSummary("");
    setDuplicate(null);
    create.reset();
  }

  function close() {
    reset();
    onClose();
  }

  function applySummary(text: string) {
    setSummary(text);
    const parsed = parseLeadSummary(text);
    // The first message ("APU Cyber") also tells us the video
    if (!parsed.ad_video) {
      const v = videoOf(text);
      if (v) parsed.ad_video = v;
      else if (/\bAPU\b/i.test(text)) parsed.ad_video = "general";
    }
    // "APU KARIM" or "مرجع: KARIM" → link the partner automatically
    const partner = matchPartner(partners ?? [], parsed.partner_ref, text);
    if (partner) {
      parsed.partner_id = partner.id;
      if (!parsed.partner_ref) parsed.partner_ref = partner.code;
    }
    if (Object.keys(parsed).length) setForm((f) => ({ ...f, ...parsed }));
    // A number pasted with the text fills the phone if it's still empty
    const phone = phoneIn(text);
    if (phone) setForm((f) => (f.phone ? f : { ...f, phone }));
  }

  // Shared from the phone: fill the form once the partner list is loaded (for "APU KARIM")
  useEffect(() => {
    if (!open || summary || form.phone || partners === undefined) return;
    if (!initialText && !initialPhone) return;
    if (initialText) applySummary(initialText);
    const phone = normalizePhone(initialPhone) || (initialText ? phoneIn(initialText) : undefined);
    if (phone) setForm((f) => ({ ...f, phone }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialText, initialPhone, partners]);

  async function save(force = false) {
    if (!form.phone && !form.full_name) {
      toast.error("لازم رقم الهاتف أو الاسم على الأقل");
      return;
    }
    if (!force && form.phone) {
      setChecking(true);
      try {
        const existing = await findLeadByPhone(form.phone);
        if (existing) { setDuplicate(existing); return; }
      } finally {
        setChecking(false);
      }
    }
    try {
      const lead = await create.mutateAsync({ ...form, bot_summary: summary || null });
      toast.success("تم إضافة العميل");
      close();
      navigate(`/leads/${lead.id}`);
    } catch {
      /* shown below via create.error */
    }
  }

  return (
    <Modal open={open} onClose={close} title="عميل جديد" wide>
      <div className="space-y-5">
        <Field label="الصق ملخص البوت أو المحادثة (اختياري) — يعمّر الخانات وحدو">
          <TextArea
            dir="auto"
            placeholder="[LEAD: A | من: ولي | تخصص: Cyber | مستوى: باك | ميزانية: نعم | جواز: نعم | ولاية: الجزائر | وقت الاتصال: مساء]"
            value={summary}
            onChange={(e) => applySummary(e.target.value)}
          />
        </Field>
        {summary && (
          <p className="-mt-3 flex items-center gap-1 text-xs text-brand-700">
            <Sparkles className="size-3.5" /> تم تعبئة الخانات من الملخص — راجعها قبل الحفظ.
          </p>
        )}

        <LeadFields value={form} onChange={(p) => setForm((f) => ({ ...f, ...p }))} compact />

        {duplicate && (
          <div className="rounded-xl border border-gold-300 bg-gold-50 p-4 text-sm">
            <div className="font-bold text-gold-900">هذا الرقم موجود من قبل: {displayName(duplicate)}</div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Btn variant="primary" onClick={() => { close(); navigate(`/leads/${duplicate.id}`); }}>افتح العميل الموجود</Btn>
              <Btn onClick={() => save(true)} loading={create.isPending}>أضفه مع ذلك</Btn>
            </div>
          </div>
        )}

        {create.error && <ErrorBox error={create.error} />}

        <div className="flex justify-end gap-2 border-t border-neutral-100 pt-4">
          <Btn variant="ghost" onClick={close}>إلغاء</Btn>
          <Btn variant="primary" onClick={() => save(false)} loading={create.isPending || checking}>حفظ العميل</Btn>
        </div>
      </div>
    </Modal>
  );
}
