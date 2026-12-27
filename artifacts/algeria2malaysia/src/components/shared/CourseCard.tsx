import { useState } from "react";
import { CalendarDays, ChevronDown, Clock, Scale } from "lucide-react";
import type { CatalogCourse } from "@/data/catalog";
import { eur, levelLabel, rm, universityByDbId } from "@/data/universities";
import EstimatedTag from "./EstimatedTag";
import PageLink from "./PageLink";
import { WhatsAppButton } from "./WhatsApp";

export function yearsLabel(d: number) {
  if (d < 1) return `${Math.round(d * 12)} أشهر`;
  if (d === 1) return "سنة واحدة";
  if (d === 2) return "سنتان";
  return `${d} سنوات`;
}

const FEE_WHEN: Record<string, string> = { "one-time": "مرة واحدة", "per year": "كل سنة", "per semester": "كل فصل" };

export default function CourseCard({ course, showUniversity, onCompare }: {
  course: CatalogCourse; showUniversity?: boolean; onCompare?: (c: CatalogCourse) => void;
}) {
  const [open, setOpen] = useState(false);
  const uni = universityByDbId(course.uniId);
  const hasDetails = course.years.length > 1 || course.fees.length > 0 || !!course.english;
  return (
    <article className="panel p-5 flex flex-col">
      <div className="flex items-start gap-3">
        {showUniversity && uni && <span className="logo-box w-12 h-12 p-1.5 flex-shrink-0"><img src={uni.logoImg} alt="" loading="lazy" width={40} height={40} /></span>}
        <div className="min-w-0 flex-1">
          <h3 dir="ltr" className="text-right font-semibold leading-snug text-[1.02rem] break-words">{course.name}</h3>
          <p className="text-sm text-[var(--soft)] mt-1">{showUniversity && uni && <><bdi>{uni.name}</bdi>، </>}{levelLabel(course.level)}</p>
        </div>
      </div>

      {(course.duration || course.intakes) && (
        <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-[var(--soft)] mt-3">
          {course.duration && <li className="flex items-center gap-1.5"><Clock size={15} />{yearsLabel(course.duration)}</li>}
          {course.intakes && <li className="flex items-center gap-1.5"><CalendarDays size={15} className="flex-shrink-0" />الدخول: {course.intakes}</li>}
        </ul>
      )}

      <div className="mt-auto pt-4">
        {course.firstYear ? (
          <div className="flex flex-wrap items-end gap-x-7 gap-y-2">
            <div>
              <div className="text-xs text-[var(--soft)]">السنة الأولى {course.estimated && <EstimatedTag />}</div>
              <div className="num font-heading text-xl font-bold text-[var(--leaf)]"><bdi>{rm(course.firstYear)}</bdi> <span className="text-sm font-normal text-[var(--soft)]">≈ <bdi>{eur(course.firstYear)}</bdi></span></div>
            </div>
            {course.total && course.total !== course.firstYear && (
              <div><div className="text-xs text-[var(--soft)]">الدراسة كاملة</div><div className="num font-semibold"><bdi>{rm(course.total)}</bdi></div></div>
            )}
          </div>
        ) : (
          <div className="font-heading font-semibold">السعر عند الطلب</div>
        )}
      </div>

      {hasDetails && (
        <>
          <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex items-center gap-1.5 text-sm font-semibold text-[var(--leaf)] min-h-10 mt-1 self-start">
            {course.firstYear ? "تفاصيل الرسوم والشروط" : "الشروط والرسوم الأخرى"}<ChevronDown size={16} className={`transition-transform ${open ? "rotate-180" : ""}`} />
          </button>
          {open && (
            <dl className="text-sm border-t border-[var(--line)] pt-3 mb-1 space-y-2">
              {course.years.length > 1 && course.years.map((y, i) => (
                <div key={i} className="flex justify-between gap-4"><dt className="text-[var(--soft)]">السنة {i + 1}</dt><dd className="num font-medium"><bdi>{rm(y)}</bdi></dd></div>
              ))}
              {course.fees.map((f, i) => (
                <div key={`f${i}`} className="flex justify-between gap-4">
                  <dt className="text-[var(--soft)]"><bdi>{f.label}</bdi> ({FEE_WHEN[f.when] ?? f.when})</dt><dd className="num font-medium whitespace-nowrap"><bdi>{rm(f.rm)}</bdi></dd>
                </div>
              ))}
              {course.english && <div><dt className="text-[var(--soft)] mb-0.5">شرط اللغة</dt><dd dir="ltr" className="text-right">{course.english}</dd></div>}
            </dl>
          )}
        </>
      )}

      <div className="flex flex-wrap gap-2 mt-3">
        <PageLink to="apply" state={{ type: "university", university: uni?.name, course: course.name, level: course.level }} className="btn btn-sm btn-line">سجّل</PageLink>
        <WhatsAppButton size="sm" className="flex-1" enquiry={{ university: uni?.name, course: course.name, price: course.firstYear, priceNote: course.estimated ? "السنة الأولى، سعر مبدئي" : "السنة الأولى" }}>
          {course.firstYear ? "اسأل عن هذا التخصص" : "اسأل عن السعر"}
        </WhatsAppButton>
        {onCompare && <button type="button" className="btn btn-sm btn-line" onClick={() => onCompare(course)}><Scale size={16} />قارن السعر</button>}
      </div>
    </article>
  );
}
