import { useMemo, useState } from "react";
import { Link } from "wouter";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useCommissionRules, useCommissions, useLeads, usePartners, useUpdateCommission, useUpdateRule } from "../lib/api";
import type { Commission, CommissionStatus } from "../lib/types";
import { COMMISSION_STATUS_LABEL, PROGRAM_TYPE_LABEL, euro } from "../lib/types";
import { Btn, Card, ErrorBox, Field, Modal, SelectInput, Spinner, StageBadge, TextInput, displayName, shortDate, todayISO } from "../components/ui";

const STATUS_STYLE: Record<CommissionStatus, string> = {
  pending: "bg-neutral-100 text-neutral-700",
  earned: "bg-gold-100 text-gold-900",
  paid: "bg-brand-100 text-brand-800",
  cancelled: "bg-red-50 text-red-700",
};

export default function CommissionsPage() {
  const commissions = useCommissions();
  const leads = useLeads();
  const partners = usePartners();
  const update = useUpdateCommission();
  const [status, setStatus] = useState<CommissionStatus | "all">("earned");
  const [partnerId, setPartnerId] = useState<string | null>(null);
  const [paying, setPaying] = useState<Commission | null>(null);
  const [editing, setEditing] = useState<Commission | null>(null);

  const leadById = useMemo(() => new Map((leads.data ?? []).map((l) => [l.id, l])), [leads.data]);
  const partnerById = useMemo(() => new Map((partners.data ?? []).map((p) => [p.id, p])), [partners.data]);

  const all = commissions.data ?? [];
  const totals = useMemo(() => {
    const t: Record<CommissionStatus, number> = { pending: 0, earned: 0, paid: 0, cancelled: 0 };
    for (const c of all) if (!partnerId || c.partner_id === partnerId) t[c.status] += Number(c.amount_eur ?? 0);
    return t;
  }, [all, partnerId]);
  const rows = all.filter((c) => (status === "all" || c.status === status) && (!partnerId || c.partner_id === partnerId));

  if (commissions.isLoading || leads.isLoading || partners.isLoading) return <Spinner />;
  const error = commissions.error || leads.error || partners.error;
  if (error) return <ErrorBox error={error} />;

  function setStatusOf(c: Commission, next: CommissionStatus) {
    update.mutate({ id: c.id, patch: { status: next, ...(next !== "paid" ? { paid_at: null, paid_method: null } : {}) } }, {
      onSuccess: () => toast.success(`صارت «${COMMISSION_STATUS_LABEL[next]}»`),
      onError: (e) => toast.error(e instanceof Error ? e.message : "فشل"),
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="me-auto text-xl font-extrabold">العمولات</h1>
        <SelectInput
          value={partnerId}
          onChange={setPartnerId}
          options={(partners.data ?? []).map((p) => ({ value: p.id, label: p.name }))}
          placeholder="كل الشركاء"
          className="w-auto"
        />
        <Btn onClick={() => exportCsv(rows, leadById, partnerById)} disabled={rows.length === 0}><Download className="size-4" /> Excel</Btn>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4" role="tablist" aria-label="حالة العمولة">
        {(["earned", "pending", "paid", "cancelled"] as CommissionStatus[]).map((s) => (
          <button
            key={s}
            role="tab"
            aria-selected={status === s}
            onClick={() => setStatus(status === s ? "all" : s)}
            className={cn(
              "rounded-xl border bg-white p-4 text-start transition-shadow hover:shadow-sm",
              status === s ? "border-brand-500 ring-2 ring-brand-200" : "border-neutral-200",
            )}
          >
            <div className="text-xs font-semibold text-neutral-500">{COMMISSION_STATUS_LABEL[s]}{s === "earned" && " — عليك تخلّصها"}</div>
            <div className="mt-1 text-2xl font-extrabold tabular-nums">{euro(totals[s])}</div>
          </button>
        ))}
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-sm">
            <thead className="bg-neutral-50 text-xs text-neutral-500">
              <tr>
                <th className="px-3 py-2 text-start font-semibold">الشريك</th>
                <th className="px-3 py-2 text-start font-semibold">العميل</th>
                <th className="px-3 py-2 text-start font-semibold">البرنامج</th>
                <th className="px-3 py-2 text-start font-semibold">المبلغ</th>
                <th className="px-3 py-2 text-start font-semibold">الحالة</th>
                <th className="px-3 py-2 text-start font-semibold">التاريخ</th>
                <th className="px-3 py-2 text-start font-semibold"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {rows.map((c) => {
                const l = leadById.get(c.lead_id);
                const p = partnerById.get(c.partner_id);
                return (
                  <tr key={c.id}>
                    <td className="px-3 py-2.5">{p ? <Link href={`/partners/${p.id}`} className="font-semibold hover:text-brand-700">{p.name}</Link> : "—"}</td>
                    <td className="px-3 py-2.5">
                      {l ? <Link href={`/leads/${l.id}`} className="font-semibold hover:text-brand-700">{displayName(l)}</Link> : "—"}
                      {l && <div className="mt-0.5"><StageBadge stage={l.stage} /></div>}
                    </td>
                    <td className="px-3 py-2.5 text-xs">
                      {l ? <>{PROGRAM_TYPE_LABEL[l.program_type]}{l.duration_months ? ` · ${l.duration_months} شهر` : ""}</> : "—"}
                    </td>
                    <td className="px-3 py-2.5">
                      <button onClick={() => setEditing(c)} disabled={c.status === "paid"} className="font-bold tabular-nums hover:text-brand-700 disabled:hover:text-inherit" title="تعديل المبلغ">
                        {c.amount_eur === null ? <span className="text-red-700">حدد المدة</span> : euro(c.amount_eur)}
                      </button>
                      {c.manual_amount && <div className="text-[11px] text-neutral-400">يدوي</div>}
                    </td>
                    <td className="px-3 py-2.5">
                      <span className={cn("rounded-md px-2 py-0.5 text-xs font-bold", STATUS_STYLE[c.status])}>{COMMISSION_STATUS_LABEL[c.status]}</span>
                      {c.paid_method && <div className="mt-0.5 text-[11px] text-neutral-500">{c.paid_method}</div>}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-neutral-500">
                      {c.paid_at ? `دُفعت ${shortDate(c.paid_at)}` : c.earned_at ? `استحقت ${shortDate(c.earned_at)}` : shortDate(c.created_at)}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex justify-end gap-1.5">
                        {c.status === "earned" && <Btn variant="primary" className="px-2.5 py-1 text-xs" onClick={() => setPaying(c)}>تم الدفع</Btn>}
                        {c.status === "paid" && <Btn className="px-2.5 py-1 text-xs" onClick={() => setStatusOf(c, "earned")}>تراجع</Btn>}
                        {c.status === "cancelled" && <Btn className="px-2.5 py-1 text-xs" onClick={() => setStatusOf(c, "pending")}>إرجاع</Btn>}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {rows.length === 0 && (
                <tr><td colSpan={7} className="py-10 text-center text-neutral-500">
                  {all.length === 0
                    ? "مازال ما كاين حتى عمولة. العمولة تتعمل وحدها كي عميل جا من شريك يدفع العربون."
                    : "ما كاين حتى عمولة بهذي الحالة. اضغط على بطاقة أخرى فوق."}
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <RulesCard />

      <PayDialog commission={paying} onClose={() => setPaying(null)} />
      <AmountDialog commission={editing} onClose={() => setEditing(null)} />
    </div>
  );
}

function PayDialog({ commission, onClose }: { commission: Commission | null; onClose: () => void }) {
  const update = useUpdateCommission();
  const [method, setMethod] = useState("");
  const [date, setDate] = useState(todayISO());
  return (
    <Modal open={!!commission} onClose={onClose} title={`تسجيل دفع ${euro(commission?.amount_eur)}`}>
      <div className="space-y-3">
        <Field label="طريقة الدفع"><TextInput value={method} onChange={(e) => setMethod(e.target.value)} placeholder="BaridiMob / CCP / كاش…" /></Field>
        <Field label="تاريخ الدفع"><TextInput type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
        <div className="flex justify-end gap-2 border-t border-neutral-100 pt-4">
          <Btn variant="ghost" onClick={onClose}>إلغاء</Btn>
          <Btn variant="primary" loading={update.isPending} onClick={() => commission && update.mutate(
            { id: commission.id, patch: { status: "paid", paid_method: method.trim() || null, paid_at: new Date(`${date}T12:00:00`).toISOString() } },
            { onSuccess: () => { toast.success("تم تسجيل الدفع"); setMethod(""); onClose(); }, onError: (e) => toast.error(e instanceof Error ? e.message : "فشل") },
          )}>تأكيد الدفع</Btn>
        </div>
      </div>
    </Modal>
  );
}

function AmountDialog({ commission, onClose }: { commission: Commission | null; onClose: () => void }) {
  const update = useUpdateCommission();
  const [amount, setAmount] = useState("");
  return (
    <Modal open={!!commission} onClose={() => { setAmount(""); onClose(); }} title="تعديل مبلغ العمولة">
      <div className="space-y-3">
        <p className="text-sm text-neutral-600">المبلغ الحالي: <b>{euro(commission?.amount_eur)}</b>. كي تبدلو يدوياً، النظام ما يعاودش يحسبو من الجدول.</p>
        <Field label="المبلغ الجديد (€)"><TextInput type="number" min={0} step="1" dir="ltr" value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
        <div className="flex justify-end gap-2 border-t border-neutral-100 pt-4">
          {commission?.manual_amount && (
            <Btn variant="ghost" onClick={() => update.mutate({ id: commission.id, patch: { manual_amount: false } }, {
              onSuccess: () => { toast.success("يرجع يتحسب من الجدول عند التحديث القادم"); onClose(); },
            })}>رجّعه أوتوماتيكي</Btn>
          )}
          <Btn variant="primary" loading={update.isPending} disabled={amount === "" || Number(amount) < 0} onClick={() => commission && update.mutate(
            { id: commission.id, patch: { amount_eur: Number(amount), manual_amount: true } },
            { onSuccess: () => { toast.success("تم"); setAmount(""); onClose(); }, onError: (e) => toast.error(e instanceof Error ? e.message : "فشل") },
          )}>حفظ</Btn>
        </div>
      </div>
    </Modal>
  );
}

function RulesCard() {
  const rules = useCommissionRules();
  const update = useUpdateRule();
  const [draft, setDraft] = useState<Record<string, string>>({});

  return (
    <Card className="p-4">
      <h2 className="text-sm font-bold">جدول العمولات</h2>
      <p className="mb-3 mt-1 text-xs text-neutral-500">يتطبق أوتوماتيكياً على العمولات اللي مازال ما تخلصتش. للمعهد لازم تحدد المدة بالأشهر في بطاقة العميل.</p>
      {rules.isLoading && <Spinner />}
      {rules.error && <ErrorBox error={rules.error} />}
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {rules.data?.map((r) => {
          const val = draft[r.id] ?? String(r.amount_eur);
          const changed = Number(val) !== Number(r.amount_eur);
          return (
            <div key={r.id} className="flex items-center gap-2 rounded-lg border border-neutral-200 p-2">
              <span className="min-w-0 flex-1 text-xs font-semibold">{r.label}</span>
              <TextInput type="number" min={0} dir="ltr" className="w-20 py-1" value={val} onChange={(e) => setDraft((d) => ({ ...d, [r.id]: e.target.value }))} aria-label={`مبلغ ${r.label}`} />
              <span className="text-xs text-neutral-500">€</span>
              {changed && (
                <Btn variant="primary" className="px-2 py-1 text-xs" loading={update.isPending}
                  onClick={() => update.mutate({ id: r.id, amount_eur: Number(val) }, {
                    onSuccess: () => { toast.success("تم تحديث الجدول"); setDraft((d) => { const n = { ...d }; delete n[r.id]; return n; }); },
                    onError: (e) => toast.error(e instanceof Error ? e.message : "فشل"),
                  })}>حفظ</Btn>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function exportCsv(
  rows: Commission[],
  leadById: Map<string, { full_name: string | null; phone: string | null; program: string | null }>,
  partnerById: Map<string, { name: string; code: string; payout_method: string | null }>,
) {
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const head = ["الشريك", "الكود", "طريقة الدفع", "العميل", "البرنامج", "المبلغ €", "الحالة", "تاريخ الاستحقاق", "تاريخ الدفع"];
  const lines = rows.map((c) => {
    const l = leadById.get(c.lead_id);
    const p = partnerById.get(c.partner_id);
    return [
      p?.name ?? "", p?.code ?? "", p?.payout_method ?? "", l?.full_name ?? (l?.phone ? `+${l.phone}` : ""), l?.program ?? "",
      c.amount_eur === null ? "" : String(c.amount_eur), COMMISSION_STATUS_LABEL[c.status],
      c.earned_at?.slice(0, 10) ?? "", c.paid_at?.slice(0, 10) ?? "",
    ].map(esc).join(",");
  });
  const blob = new Blob(["﻿" + [head.map(esc).join(","), ...lines].join("\r\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `algeria2malaysia-commissions-${todayISO()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
