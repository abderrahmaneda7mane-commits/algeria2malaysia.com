import { useMemo, useState } from "react";
import { Link } from "wouter";
import { Copy, Plus, Users } from "lucide-react";
import { toast } from "sonner";
import { useCommissions, useLeads, usePartnerClickStats, usePartners } from "../lib/api";
import { copyText, partnerStats } from "../lib/partnerStats";
import { PARTNER_KIND_LABEL, euro, partnerLink } from "../lib/types";
import { Btn, Card, Chip, ErrorBox, Spinner } from "../components/ui";
import PartnerDialog from "../components/PartnerDialog";

export default function PartnersPage() {
  const partners = usePartners();
  const leads = useLeads();
  const commissions = useCommissions();
  const clicks = usePartnerClickStats();
  const [open, setOpen] = useState(false);

  const rows = useMemo(() => (partners.data ?? []).map((p) => ({
    p, s: partnerStats(p.id, leads.data ?? [], commissions.data ?? []),
  })), [partners.data, leads.data, commissions.data]);

  if (partners.isLoading || leads.isLoading || commissions.isLoading) return <Spinner />;
  const error = partners.error || leads.error || commissions.error;
  if (error) return <ErrorBox error={error} />;

  const owed = rows.reduce((s, r) => s + r.s.earnedEur, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="me-auto text-xl font-extrabold">الشركاء <span className="text-base font-semibold text-neutral-400 tabular-nums">({rows.length})</span></h1>
        {owed > 0 && <Link href="/commissions" className="rounded-lg bg-gold-100 px-3 py-2 text-sm font-bold text-gold-900">عليك تخلّص: {euro(owed)}</Link>}
        <Btn variant="primary" onClick={() => setOpen(true)}><Plus className="size-4" /> شريك جديد</Btn>
      </div>

      {rows.length === 0 ? (
        <Card className="p-10 text-center">
          <Users className="mx-auto mb-3 size-8 text-neutral-300" />
          <p className="font-bold">ما كاين حتى شريك بعد</p>
          <p className="mt-1 text-sm text-neutral-500">زيد مؤثر أو طالب في ماليزيا، وكل واحد ياخذ رابط خاص بيه.</p>
          <Btn variant="primary" className="mt-4" onClick={() => setOpen(true)}><Plus className="size-4" /> أول شريك</Btn>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-sm">
              <thead className="bg-neutral-50 text-xs text-neutral-500">
                <tr>
                  <th className="px-3 py-2 text-start font-semibold">الشريك</th>
                  <th className="px-3 py-2 text-start font-semibold">الرابط</th>
                  <th className="px-2 py-2 text-center font-semibold">فتحوا الرابط</th>
                  <th className="px-2 py-2 text-center font-semibold">عملاء</th>
                  <th className="px-2 py-2 text-center font-semibold">A</th>
                  <th className="px-2 py-2 text-center font-semibold">سجّلوا</th>
                  <th className="px-2 py-2 text-center font-semibold">قيد الانتظار</th>
                  <th className="px-2 py-2 text-center font-semibold">مستحقة</th>
                  <th className="px-2 py-2 text-center font-semibold">مدفوعة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 tabular-nums">
                {rows.map(({ p, s }) => (
                  <tr key={p.id} className={p.active ? "" : "opacity-50"}>
                    <td className="px-3 py-2.5">
                      <Link href={`/partners/${p.id}`} className="font-bold text-neutral-900 hover:text-brand-700">{p.name}</Link>
                      <div className="mt-0.5 flex flex-wrap gap-1">
                        <Chip>{PARTNER_KIND_LABEL[p.kind]}</Chip>
                        {!p.active && <Chip className="bg-red-50 text-red-700">موقوف</Chip>}
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <button
                        onClick={async () => { if (await copyText(partnerLink(p.code))) toast.success("تم نسخ الرابط"); }}
                        className="inline-flex items-center gap-1.5 rounded-md bg-neutral-100 px-2 py-1 font-mono text-xs text-neutral-800 hover:bg-neutral-200"
                        dir="ltr"
                        title="نسخ الرابط"
                      >
                        /wa/{p.code} <Copy className="size-3" />
                      </button>
                    </td>
                    <td className="px-2 py-2.5 text-center">
                      {clicks.data?.get(p.id)?.clicks ?? 0}
                      {!!clicks.data?.get(p.id)?.last7 && <div className="text-[10px] text-brand-700">+{clicks.data.get(p.id)!.last7} هذا الأسبوع</div>}
                    </td>
                    <td className="px-2 py-2.5 text-center">{s.leads}</td>
                    <td className="px-2 py-2.5 text-center font-bold text-brand-800">{s.a}</td>
                    <td className="px-2 py-2.5 text-center">{s.enrolled}</td>
                    <td className="px-2 py-2.5 text-center text-neutral-600">{euro(s.pendingEur)}</td>
                    <td className="px-2 py-2.5 text-center font-bold text-gold-800">{euro(s.earnedEur)}</td>
                    <td className="px-2 py-2.5 text-center text-brand-800">{euro(s.paidEur)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <PartnerDialog open={open} onClose={() => setOpen(false)} />
    </div>
  );
}
