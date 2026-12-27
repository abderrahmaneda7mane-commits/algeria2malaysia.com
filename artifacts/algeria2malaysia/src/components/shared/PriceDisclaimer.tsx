import { PRICES_UPDATED } from "@/data/universities";

export default function PriceDisclaimer({ className = "" }: { className?: string }) {
  const [y, m, d] = PRICES_UPDATED.split("-");
  return (
    <p className={`text-sm leading-relaxed text-[var(--soft)] ${className}`}>
      أسعار الجامعات محدّثة بتاريخ <bdi>{`${d}/${m}/${y}`}</bdi>، بالرينغيت الماليزي (RM)، والتحويل إلى الأورو تقريبي (5 RM = 1 €).
      «سعر مبدئي» يعني سعراً من قائمتنا السابقة. نؤكده لك من الجامعة قبل التسجيل، وكذلك كل تخصص لا يظهر سعره.
    </p>
  );
}
