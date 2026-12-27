import { useState } from "react";
import { GENERAL_4H, GENERAL_6H, IELTS, monthsLabel, PRIVATE_TUITION, PROGRAMS, VISA, type CambrightProgram } from "@/data/cambright";
import { eur, rm } from "@/data/universities";
import PageLink from "./PageLink";
import { WhatsAppButton } from "./WhatsApp";

const ROWS = { general4: GENERAL_4H, general6: GENERAL_6H, ielts: IELTS };
const CHOICES: { id: CambrightProgram; label: string }[] = [
  { id: "general4", label: "عامة، 4 ساعات" },
  { id: "general6", label: "عامة، 6 ساعات" },
  { id: "ielts", label: "تحضير IELTS" },
  { id: "private", label: "دروس خاصة" },
];

/** Pick a programme and a duration, see the full 2027 price, send it on WhatsApp. */
export default function PackageFinder({ initial = "general4" }: { initial?: CambrightProgram }) {
  const [program, setProgram] = useState<CambrightProgram>(initial);
  const [months, setMonths] = useState(3);
  const [hours, setHours] = useState(20);

  const rows = program === "private" ? null : ROWS[program];
  const row = rows?.find((r) => r.months === Math.min(months, rows.length));
  const lesson = PRIVATE_TUITION.find((p) => p.hours === hours) ?? PRIVATE_TUITION[0];
  const pick = row ?? { ...lesson, books: 0 };
  const duration = row ? monthsLabel(row.months) : `${lesson.hours} ساعة`;
  // Four months and more need a student visa
  const visa = row && row.months >= 4 ? VISA.find((v) => v.months >= row.months) : undefined;

  const lines: [string, number][] = [["رسوم الدراسة", pick.fee], ["التسجيل واختبار المستوى", pick.reg]];
  if (pick.books) lines.push(["الكتب والمواد", pick.books]);
  lines.push(["ضريبة SST 6%", pick.total - lines.reduce((s, [, v]) => s + v, 0)]);

  return (
    <div className="panel overflow-hidden grid md:grid-cols-[1.15fr_1fr] text-[var(--ink)]" dir="rtl">
      <div className="p-5 sm:p-8">
        <h3 className="font-semibold mb-3">البرنامج</h3>
        <div className="grid grid-cols-2 gap-2">
          {CHOICES.map((c) => (
            <button key={c.id} aria-pressed={program === c.id} onClick={() => setProgram(c.id)} className="chip !rounded-2xl !min-h-13 !whitespace-normal">{c.label}</button>
          ))}
        </div>
        <h3 className="font-semibold mt-7 mb-3">{row ? "عدد الأشهر" : "عدد الساعات"}</h3>
        <div className={`grid gap-2 ${row ? "grid-cols-6" : "grid-cols-2"}`}>
          {rows
            ? rows.map((r) => <button key={r.months} aria-label={monthsLabel(r.months)} aria-pressed={r === row} onClick={() => setMonths(r.months)} className="chip num !px-0 !min-h-11">{r.months}</button>)
            : PRIVATE_TUITION.map((p) => <button key={p.hours} aria-pressed={p === lesson} onClick={() => setHours(p.hours)} className="chip num !min-h-11">{p.hours} ساعة</button>)}
        </div>
        <p className="text-sm text-[var(--soft)] mt-5">{PROGRAMS[program].detail}. {row ? "الدخول مع بداية أي دورة من 13 دورة في 2027." : `${rm(lesson.perHour)} للساعة.`}</p>
      </div>
      <div className="bg-[#f1f8ee] p-5 sm:p-8 flex flex-col">
        <p className="text-sm text-[var(--soft)]">{PROGRAMS[program].name}، {duration}</p>
        <p className="num font-heading text-[2.1rem] leading-tight font-bold text-[var(--leaf)] mt-1" aria-live="polite"><bdi>{rm(pick.total)}</bdi></p>
        <p className="text-sm text-[var(--soft)]">≈ <bdi>{eur(pick.total)}</bdi>، شامل الضريبة</p>
        <dl className="mt-5 text-sm space-y-2 border-t border-[#d3e5cd] pt-4">
          {lines.map(([k, v]) => <div key={k} className="flex justify-between gap-3"><dt className="text-[var(--soft)]">{k}</dt><dd className="num font-medium"><bdi>{rm(v)}</bdi></dd></div>)}
        </dl>
        {visa && <p className="text-sm mt-4">تأشيرة الطالب ({visa.months === 6 ? "6 أشهر" : "12 شهراً"}) تُدفع منفصلة: <bdi className="num font-semibold">{rm(visa.total)}</bdi></p>}
        <div className="mt-auto pt-6 grid gap-2">
          <WhatsAppButton variant="soft" enquiry={{ package: `Cambright — ${PROGRAMS[program].nameEn}، ${duration}`, price: pick.total, priceNote: "شامل الضريبة" }}>اطلب هذه الباقة</WhatsAppButton>
          <PageLink to="apply" state={{ type: "institute", program, amount: row ? row.months : lesson.hours }} className="btn btn-md btn-green">سجّل بهذه الباقة</PageLink>
        </div>
      </div>
    </div>
  );
}
