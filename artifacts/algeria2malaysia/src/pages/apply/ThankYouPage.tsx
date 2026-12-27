import { Check } from "lucide-react";
import { useSEO } from "@/hooks/useSEO";
import PageLink from "@/components/shared/PageLink";
import { WhatsAppIcon } from "@/components/shared/WhatsApp";
import { waLink } from "@/lib/whatsapp";

export default function ThankYouPage({ failedFiles = [] }: { failedFiles?: string[] }) {
  useSEO({
    title: "شكراً لك — Algeria2Malaysia",
    description: "تم استلام طلبك بنجاح. سيتواصل معك فريق Algeria2Malaysia قريباً.",
    canonicalPath: "/thank-you",
    noindex: true,
  });
  const message = failedFiles.length ? "السلام عليكم، أرسلت طلب التسجيل في الموقع. هذه الوثائق التي لم تُرفع:" : "السلام عليكم، أرسلت طلب التسجيل في الموقع.";

  return (
    <div className="on-night min-h-screen grid place-items-center px-5 pt-28 pb-16" dir="rtl">
      <div className="w-full max-w-xl text-center">
        <span className="w-18 h-18 rounded-full bg-[var(--lime)] text-[var(--forest)] grid place-items-center mx-auto mb-7"><Check size={36} strokeWidth={2.5} /></span>
        <h1 className="h2">وصلنا طلبك، شكراً لك</h1>
        <p className="lead mx-auto mt-4">يراجعه فريق Algeria2Malaysia ويتواصل معك على واتساب، عادةً خلال 24 ساعة.</p>
        {failedFiles.length > 0 && (
          <div className="bg-[#fff6dc] text-[#5a3f00] rounded-2xl p-5 mt-7 text-right">
            <p className="font-semibold">هذه الملفات لم تُرفع، أرسلها لنا على واتساب:</p>
            <ul className="mt-2 space-y-1">{failedFiles.map((n) => <li key={n} className="break-words"><bdi>{n}</bdi></li>)}</ul>
          </div>
        )}
        <div className="flex flex-wrap justify-center gap-3 mt-9">
          <a href={waLink(message)} target="_blank" rel="noopener noreferrer" className="btn btn-lg btn-wa-solid"><WhatsAppIcon size={21} />{failedFiles.length ? "أرسل الملفات" : "افتح واتساب"}</a>
          <PageLink to="home" className="btn btn-lg btn-glass">الصفحة الرئيسية</PageLink>
        </div>
      </div>
    </div>
  );
}
