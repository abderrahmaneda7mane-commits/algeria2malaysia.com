/**
 * Cambright International Language Centre — 2027 prices and calendar.
 * Sources (official 2027 documents):
 *  - General English: "Course fees 2027 — General English" sheet
 *  - IELTS:           "Cambright 2027 Price List IELTS.pdf"
 *  - Private tuition: "Cambright 2027 PT Price List.pdf"
 *  - Terms:           "Academic Calendar 2027"
 * All prices in RM. Totals include 6% SST on course fee, registration and books. Visa fees carry no SST.
 */

export interface CambrightRow {
  months: number;
  reg: number;
  books: number;
  fee: number;
  total: number;
}

const GENERAL: [months: number, books: number, fee4: number, total4: number, fee6: number, total6: number][] = [
  [1, 200, 2200, 2703, 2850, 3392],
  [2, 300, 4100, 4823, 5000, 5777],
  [3, 600, 5500, 6625, 6750, 7950],
  [4, 600, 6850, 8056, 8350, 9646],
  [5, 900, 8050, 9646, 10400, 12137],
  [6, 900, 9450, 11130, 12400, 14257],
  [7, 1200, 10700, 12773, 14200, 16483],
  [8, 1200, 11600, 13727, 15500, 17861],
  [9, 1500, 12550, 15052, 16850, 19610],
  [10, 1500, 13300, 15847, 18000, 20829],
  [11, 1800, 13800, 16695, 19100, 22313],
  [12, 1800, 14800, 17755, 19950, 23214],
];

const REG = 150;

export const GENERAL_4H: CambrightRow[] = GENERAL.map(([months, books, fee, total]) => ({ months, reg: REG, books, fee, total }));
export const GENERAL_6H: CambrightRow[] = GENERAL.map(([months, books, , , fee, total]) => ({ months, reg: REG, books, fee, total }));

export const IELTS: CambrightRow[] = [
  { months: 1, reg: REG, books: 150, fee: 2900, total: 3392 },
  { months: 2, reg: REG, books: 150, fee: 5600, total: 6254 },
  { months: 3, reg: REG, books: 200, fee: 8100, total: 8957 },
  { months: 4, reg: REG, books: 200, fee: 9600, total: 10547 },
  { months: 5, reg: REG, books: 250, fee: 11000, total: 12084 },
  { months: 6, reg: REG, books: 250, fee: 12000, total: 13144 },
];

export const PRIVATE_TUITION = [
  { hours: 20, reg: REG, fee: 3600, perHour: 180, total: 3975 },
  { hours: 40, reg: REG, fee: 6400, perHour: 160, total: 6943 },
];

export const VISA = [
  { months: 6, total: 2500 },
  { months: 12, total: 3200 },
];

/** Thirteen terms, Monday to Friday. Students may join at the start of any term. */
export const TERMS_2027: [start: string, end: string][] = [
  ["2027-01-04", "2027-01-29"], ["2027-02-02", "2027-02-26"], ["2027-03-01", "2027-03-26"],
  ["2027-03-29", "2027-04-23"], ["2027-04-26", "2027-05-28"], ["2027-05-31", "2027-06-25"],
  ["2027-06-28", "2027-07-23"], ["2027-07-26", "2027-08-20"], ["2027-08-23", "2027-09-23"],
  ["2027-09-27", "2027-10-22"], ["2027-10-25", "2027-11-19"], ["2027-11-22", "2027-12-17"],
  ["2027-12-20", "2028-01-21"],
];

/** First term that has not started yet (null once the 2027 calendar is over). */
export function nextTermIndex(today = new Date()): number | null {
  const iso = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const i = TERMS_2027.findIndex(([start]) => start >= iso);
  return i < 0 ? null : i;
}

const MONTHS_AR = ["جانفي", "فيفري", "مارس", "أفريل", "ماي", "جوان", "جويلية", "أوت", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
export function formatDay(iso: string, withYear = false) {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS_AR[m - 1]}${withYear ? ` ${y}` : ""}`;
}

export function monthsLabel(n: number) {
  if (n === 1) return "شهر واحد";
  if (n === 2) return "شهران";
  return n <= 10 ? `${n} أشهر` : `${n} شهراً`;
}

export type CambrightProgram = "general4" | "general6" | "ielts" | "private";

export const PROGRAMS: Record<CambrightProgram, { name: string; nameEn: string; detail: string; rows?: CambrightRow[] }> = {
  general4: { name: "إنجليزية عامة — 4 ساعات يومياً", nameEn: "General English 4 Hours", detail: "من الاثنين إلى الجمعة", rows: GENERAL_4H },
  general6: { name: "إنجليزية عامة — 6 ساعات يومياً", nameEn: "General English 6 Hours", detail: "من الاثنين إلى الجمعة", rows: GENERAL_6H },
  ielts: { name: "تحضير IELTS", nameEn: "IELTS Preparation", detail: "اختبار تجريبي كامل كل أسبوع مع تقييم مفصل", rows: IELTS },
  private: { name: "دروس خاصة", nameEn: "Private Tuition", detail: "20 أو 40 ساعة" },
};
