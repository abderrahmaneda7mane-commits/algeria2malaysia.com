import { ArrowLeft, Check, MapPin, Plus } from "lucide-react";
import { eur, headlinePrice, priceRows, rm, type University } from "@/data/universities";
import { MAX_COMPARE, toggleCompare, useCompareList } from "@/lib/compareList";
import TiltCard from "@/components/effects/TiltCard";
import EstimatedTag from "./EstimatedTag";
import PageLink from "./PageLink";
import { WhatsAppButton } from "./WhatsApp";

export function CompareToggle({ uni, className = "" }: { uni: University; className?: string }) {
  const picked = useCompareList();
  const on = picked.includes(uni.id);
  return (
    <button type="button" aria-pressed={on} disabled={!on && picked.length >= MAX_COMPARE} onClick={() => toggleCompare(uni.id)}
      className={`btn btn-sm ${on ? "btn-green" : "btn-line"} ${className}`}>
      {on ? <Check size={16} /> : <Plus size={16} />}{on ? "في المقارنة" : "قارن"}
    </button>
  );
}

export default function UniversityCard({ uni }: { uni: University }) {
  const price = headlinePrice(uni.dbId);
  const levels = priceRows(uni.dbId).map((r) => r.label);
  return (
    <TiltCard className="panel flex flex-col overflow-hidden">
      <PageLink to={uni.coursePage} className="flex flex-col flex-1 p-5 pb-4">
        <span className="tilt-pop h-20 flex items-center justify-start mb-4">
          <img src={uni.logoImg} alt="" loading="lazy" decoding="async" width={170} height={72} className="max-h-[4.25rem] max-w-[10.5rem] w-auto object-contain object-right" />
        </span>
        <h3 className="text-lg font-semibold leading-snug"><bdi>{uni.name}</bdi></h3>
        <p className="text-sm text-[var(--soft)] mt-0.5">{uni.nameAr}، جامعة {uni.type}</p>
        <p className="text-sm text-[var(--soft)] flex items-start gap-1.5 mt-2"><MapPin size={15} className="mt-1 flex-shrink-0" />{uni.location}</p>
        {levels.length > 0 && <p className="text-sm mt-3 leading-relaxed">{levels.join("، ")}</p>}
        <div className="mt-auto pt-5">
          {price ? (
            <>
              <div className="text-sm text-[var(--soft)]">{price.level}، السنة الأولى من {price.estimated && <EstimatedTag />}</div>
              <div className="num font-heading text-xl font-bold text-[var(--leaf)]"><bdi>{rm(price.rm)}</bdi> <span className="text-sm font-normal text-[var(--soft)]">≈ <bdi>{eur(price.rm)}</bdi></span></div>
            </>
          ) : (
            <><div className="text-sm text-[var(--soft)]">الرسوم</div><div className="font-heading text-lg font-semibold">السعر عند الطلب</div></>
          )}
        </div>
      </PageLink>
      <div className="flex gap-2 px-5 pb-5">
        <PageLink to={uni.coursePage} className="btn btn-sm btn-green flex-1" aria-label={`تخصصات ${uni.name}`}>التخصصات <ArrowLeft size={15} className="go" /></PageLink>
        <CompareToggle uni={uni} />
        <WhatsAppButton size="sm" variant="soft" enquiry={{ university: uni.name }} label={`اسأل عن ${uni.name} عبر واتساب`} />
      </div>
    </TiltCard>
  );
}
