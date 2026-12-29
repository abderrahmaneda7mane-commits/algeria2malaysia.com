/** Next to a price of the site's first list, until the university confirms it. `mixed`: a range where only some prices are. */
export default function EstimatedTag({ className = "", mixed = false }: { className?: string; mixed?: boolean }) {
  return (
    <span className={`inline-block whitespace-nowrap bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold px-1.5 py-0.5 rounded-md ${className}`} title="سعر من قائمتنا السابقة، نؤكده لك من الجامعة قبل التسجيل">
      {mixed ? "بعضها مبدئي" : "سعر مبدئي"}
    </span>
  );
}
