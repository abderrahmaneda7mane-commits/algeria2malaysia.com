/** Next to a price of the site's first list, until the university confirms it. */
export default function EstimatedTag({ className = "" }: { className?: string }) {
  return <span className={`tag tag-estimated ${className}`} title="سعر من قائمتنا السابقة، نؤكده لك من الجامعة قبل التسجيل">سعر مبدئي</span>;
}
