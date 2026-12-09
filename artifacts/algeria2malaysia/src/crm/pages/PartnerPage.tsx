import { useState } from "react";
import { Link } from "wouter";
import { ArrowRight, Copy, ExternalLink, KeyRound, Pencil } from "lucide-react";
import { toast } from "sonner";
import { useCommissions, useLeads, usePartnerPortalData, usePartners, useRegeneratePortalToken } from "../lib/api";
import { copyText, partnerStats } from "../lib/partnerStats";
import { waLink } from "../lib/phone";
import {
  COMMISSION_STATUS_LABEL, PARTNER_KIND_LABEL, PROGRAM_TYPE_LABEL, euro, partnerLink, partnerPortalLink,
} from "../lib/types";
import { Btn, Card, Chip, ErrorBox, GradeBadge, LinkBtn, Modal, Spinner, StageBadge, displayName, shortDate } from "../components/ui";
import { WhatsAppIcon } from "../components/LeadCard";
import PartnerDialog from "../components/PartnerDialog";
import PartnerAnalytics from "../components/PartnerAnalytics";

export default function PartnerPage({ id }: { id: string }) {
  const partners = usePartners();
  const leads = useLeads();
  const commissions = useCommissions();
  const regen = useRegeneratePortalToken();
  const [edit, setEdit] = useState(false);
  const [confirmRegen, setConfirmRegen] = useState(false);
  const portalData = usePartnerPortalData(partners.data?.find((x) => x.id === id)?.portal_token);

  if (partners.isLoading || leads.isLoading || commissions.isLoading) return <Spinner />;
  const error = partners.error || leads.error || commissions.error;
  if (error) return <ErrorBox error={error} />;

  const p = partners.data?.find((x) => x.id === id);
  if (!p) {
    return <p className="py-16 text-center text-neutral-500">الشريك غير موجود. <Link href="/partners" className="font-semibold text-brand-700 underline">الرجوع</Link></p>;
  }

  const s = partnerStats(p.id, leads.data ?? [], commissions.data ?? []);
  const mine = (leads.data ?? []).filter((l) => l.partner_id === p.id);
  const comByLead = new Map((commissions.data ?? []).map((c) => [c.lead_id, c]));
  const wa = waLink(p.phone);
  const portal = partnerPortalLink(p.portal_token);
  const welcome =
    `مرحبا ${p.name} 👋 مرحبا بيك في برنامج شركاء Algeria2Malaysia.\n\n` +
    `📲 رابط الواتساب الخاص بيك (حطه في البايو والستوري):\n${partnerLink(p.code)}\n` +
    `كل واحد يضغط عليه يتفتحلو الواتساب مباشرة، ويتحسب عليك.\n\n` +
    `📊 لوحة المتابعة تاعك (شحال من واحد فتح الرابط، العملاء، والعمولات):\n${portal}\n\n` +
    `🔒 لوحة المتابعة خاصة بيك، ما تعطيهاش لحتى واحد.`;

  async function copy(text: string, msg: string) {
    if (await copyText(text)) toast.success(msg);
    else toast.error("ما قدرناش ننسخو — انسخه يدوياً");
  }

  return (
    <div className="space-y-4">
      <Link href="/partners" className="inline-flex items-center gap-1 text-sm font-semibold text-neutral-500 hover:text-neutral-800">
        <ArrowRight className="size-4" /> كل الشركاء
      </Link>

      <Card className="flex flex-wrap items-center gap-3 p-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-extrabold">{p.name}</h1>
            <Chip>{PARTNER_KIND_LABEL[p.kind]}</Chip>
            {!p.active && <Chip className="bg-red-50 text-red-700">موقوف</Chip>}
          </div>
          <div className="mt-1 text-xs text-neutral-500">
            الكود: <span dir="ltr" className="font-mono font-bold text-neutral-800">{p.code}</span>
            {p.payout_method && <> · الدفع: {p.payout_method}</>}
            {" · "}منذ {shortDate(p.created_at)}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {wa && (
            <LinkBtn variant="whatsapp" href={waLink(p.phone, welcome) ?? wa} target="_blank" rel="noopener noreferrer">
              <WhatsAppIcon className="size-4" /> ابعثله الروابط
            </LinkBtn>
          )}
          <Btn onClick={() => setEdit(true)}><Pencil className="size-4" /> تعديل</Btn>
        </div>
      </Card>

      <div className="grid gap-3 md:grid-cols-2">
        <Card className="p-4">
          <div className="text-xs font-bold text-neutral-500">رابط الواتساب (يحطه في البايو / الستوري)</div>
          <div className="mt-2 flex items-center gap-2">
            <code dir="ltr" className="min-w-0 flex-1 truncate rounded-lg bg-neutral-50 px-3 py-2 text-sm">{partnerLink(p.code)}</code>
            <Btn onClick={() => copy(partnerLink(p.code), "تم نسخ الرابط")} aria-label="نسخ"><Copy className="size-4" /></Btn>
          </div>
          <p className="mt-2 text-xs text-neutral-500">
            يفتح واتساب مباشرة برسالة <span dir="ltr" className="font-mono">APU {p.code}</span> ويحسب كل ضغطة. للموقع بدل الواتساب: زيد <span dir="ltr" className="font-mono">?to=site</span>
          </p>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-bold text-neutral-500">لوحة متابعة الشريك (خاصة بيه — يشوف فيها كلش)</div>
          <div className="mt-2 flex items-center gap-2">
            <code dir="ltr" className="min-w-0 flex-1 truncate rounded-lg bg-neutral-50 px-3 py-2 text-sm">{portal}</code>
            <Btn onClick={() => copy(portal, "تم نسخ رابط الصفحة")} aria-label="نسخ"><Copy className="size-4" /></Btn>
            <LinkBtn href={portal} target="_blank" rel="noopener noreferrer" aria-label="فتح"><ExternalLink className="size-4" /></LinkBtn>
          </div>
          <button onClick={() => setConfirmRegen(true)} className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-neutral-500 hover:text-red-700">
            <KeyRound className="size-3.5" /> الرابط طاح عند شخص آخر؟ بدّله
          </button>
        </Card>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Mini label="عملاء" value={String(s.leads)} />
        <Mini label="عملاء A" value={String(s.a)} />
        <Mini label="سجّلوا" value={String(s.enrolled)} />
        <Mini label="مستحقة (عليك)" value={euro(s.earnedEur)} strong />
        <Mini label="مدفوعة" value={euro(s.paidEur)} />
      </div>

      {portalData.data && <PartnerAnalytics data={portalData.data} />}

      <Card className="overflow-hidden">
        <h2 className="border-b border-neutral-100 px-4 py-3 text-sm font-bold">العملاء اللي جابهم</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="bg-neutral-50 text-xs text-neutral-500">
              <tr>
                <th className="px-3 py-2 text-start font-semibold">العميل</th>
                <th className="px-3 py-2 text-start font-semibold">التصنيف</th>
                <th className="px-3 py-2 text-start font-semibold">المرحلة</th>
                <th className="px-3 py-2 text-start font-semibold">البرنامج</th>
                <th className="px-3 py-2 text-start font-semibold">العمولة</th>
                <th className="px-3 py-2 text-start font-semibold">تاريخ الدخول</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {mine.map((l) => {
                const c = comByLead.get(l.id);
                return (
                  <tr key={l.id}>
                    <td className="px-3 py-2.5"><Link href={`/leads/${l.id}`} className="font-semibold hover:text-brand-700">{displayName(l)}</Link></td>
                    <td className="px-3 py-2.5"><GradeBadge grade={l.grade} /></td>
                    <td className="whitespace-nowrap px-3 py-2.5"><StageBadge stage={l.stage} /></td>
                    <td className="px-3 py-2.5 text-xs">
                      {PROGRAM_TYPE_LABEL[l.program_type]}{l.duration_months ? ` · ${l.duration_months} شهر` : ""}
                      <div className="text-neutral-500">{l.program || "—"}</div>
                    </td>
                    <td className="px-3 py-2.5 text-xs">
                      {c ? <><b>{euro(c.amount_eur)}</b> · {COMMISSION_STATUS_LABEL[c.status]}</> : <span className="text-neutral-400">بعد العربون</span>}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-neutral-500">{shortDate(l.created_at)}</td>
                  </tr>
                );
              })}
              {mine.length === 0 && <tr><td colSpan={6} className="py-10 text-center text-neutral-500">ما جاب حتى عميل بعد.</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>

      <PartnerDialog open={edit} onClose={() => setEdit(false)} partner={p} />

      <Modal open={confirmRegen} onClose={() => setConfirmRegen(false)} title="تبديل رابط صفحة الشريك؟">
        <p className="text-sm text-neutral-700">الرابط القديم يوقف يخدم مباشرة، ولازم تبعث للشريك الرابط الجديد. رابط الواتساب (/wa/{p.code}) ما يتبدلش.</p>
        <div className="mt-5 flex justify-end gap-2">
          <Btn variant="ghost" onClick={() => setConfirmRegen(false)}>إلغاء</Btn>
          <Btn variant="danger" loading={regen.isPending} onClick={() => regen.mutate(p.id, {
            onSuccess: () => { setConfirmRegen(false); toast.success("تم تبديل الرابط"); },
            onError: (e) => toast.error(e instanceof Error ? e.message : "فشل"),
          })}>بدّل الرابط</Btn>
        </div>
      </Modal>
    </div>
  );
}

function Mini({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <Card className="p-3">
      <div className="text-xs font-semibold text-neutral-500">{label}</div>
      <div className={`mt-1 text-xl font-extrabold tabular-nums ${strong ? "text-gold-800" : "text-neutral-900"}`}>{value}</div>
    </Card>
  );
}
