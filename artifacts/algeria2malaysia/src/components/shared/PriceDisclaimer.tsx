import { PRICES_UPDATED } from "@/data/universities";

export default function PriceDisclaimer() {
  const [y, m, d] = PRICES_UPDATED.split("-");
  return (
    <div className="flex items-start gap-2.5 bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 mb-5 text-right">
      <span className="text-base flex-shrink-0 mt-0.5">📌</span>
      <p className="text-gray-600 text-xs leading-relaxed">
        <span className="font-semibold text-gray-700">ملاحظة:</span>{" "}
        الأسعار محدّثة بتاريخ <bdi>{`${d}/${m}/${y}`}</bdi> وهي الرسوم الدراسية فقط. قد توجد تكاليف إضافية مثل رسوم التسجيل، التأمين، الفيزا، الرسوم الإدارية، أو ضريبة 6% (SST).{" "}
        <span className="font-semibold text-amber-800">«سعر مبدئي»</span> يعني سعراً من قائمتنا السابقة نؤكده لك من الجامعة قبل التسجيل. التحويل إلى الأورو تقريبي.
      </p>
    </div>
  );
}
