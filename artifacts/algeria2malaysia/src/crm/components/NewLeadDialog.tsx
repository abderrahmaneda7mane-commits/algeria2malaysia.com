import { useState } from "react";
import { useLocation } from "wouter";
import { Sparkles } from "lucide-react";
import { toast } from "sonner";
import { findLeadByPhone, useCreateLead, usePartners } from "../lib/api";
import { matchPartner, parseLeadSummary, videoOf } from "../lib/parseLeadSummary";
import type { Lead, LeadInput } from "../lib/types";
import LeadFields from "./LeadFields";
import { Btn, ErrorBox, Field, Modal, TextArea, displayName } from "./ui";

const EMPTY: LeadInput = { source: "whatsapp", stage: "new", university: "APU", intake: "March 2027", program_type: "university" };

export default function NewLeadDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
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
  }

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
