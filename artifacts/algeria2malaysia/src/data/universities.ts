import type { Page } from "@/hooks/useNavigate";
import priceSummary from "./price-summary.json";

/**
 * The 12 universities shown on the site: one source for every page (home, list, compare, search, course pages).
 * Prices are never written here. They come from data/price-summary.json: the partner catalogue first,
 * the site's first list where the partner catalogue has none (rebuild with scripts/build_price_summary.mjs).
 */

export type LevelKey = "foundation" | "certificate" | "diploma" | "bachelor" | "master" | "phd";

export interface University {
  id: string;
  /** id in the Supabase `universities` table and in data/programs */
  dbId: number;
  type: string;
  name: string;
  nameAr: string;
  nameFull: string;
  location: string;
  established: string;
  badge: string;
  desc: string;
  logoImg: string;
  strengths: string[];
  programs: { level: string; duration: string; specialties: string[] }[];
  coursePage: Page;
}

export const LEVELS: { key: LevelKey; label: string }[] = [
  { key: "foundation", label: "Foundation" },
  { key: "certificate", label: "شهادة قصيرة" },
  { key: "diploma", label: "الدبلوم" },
  { key: "bachelor", label: "البكالوريوس" },
  { key: "master", label: "الماستر" },
  { key: "phd", label: "الدكتوراه" },
];
export const levelLabel = (key: string) => LEVELS.find((l) => l.key === key)?.label ?? "";

export interface LevelPrice {
  count: number;
  priced: number;
  /** first-year tuition range in RM, null when no price is known */
  min: number | null;
  max: number | null;
  /** full programme tuition range in RM */
  tmin: number | null;
  tmax: number | null;
  /** some prices of the range / the lowest one come from the site's first list ("سعر مبدئي") */
  estimated: boolean;
  minEstimated: boolean;
}

const SUMMARY = priceSummary.unis as Record<string, Partial<Record<LevelKey, LevelPrice>>>;
/** Date of the partner catalogue extraction, e.g. 2026-11-12 */
export const PRICES_UPDATED = priceSummary.updated;

export function levelPrice(dbId: number, level: LevelKey): LevelPrice | undefined {
  return SUMMARY[dbId]?.[level];
}

/** Levels the university offers in study order. */
export function priceRows(dbId: number) {
  return LEVELS.flatMap((l) => {
    const p = levelPrice(dbId, l.key);
    return p ? [{ ...l, price: p }] : [];
  });
}

/** Lowest known first-year price: bachelor first, then the cheapest priced level. */
export function headlinePrice(dbId: number): { level: string; rm: number; estimated: boolean } | null {
  const bachelor = levelPrice(dbId, "bachelor");
  if (bachelor?.min) return { level: "البكالوريوس", rm: bachelor.min, estimated: bachelor.minEstimated };
  const other = priceRows(dbId).filter((r) => r.price.min).sort((a, b) => a.price.min! - b.price.min!)[0];
  return other ? { level: other.label, rm: other.price.min!, estimated: other.price.minEstimated } : null;
}

export const EUR_RATE = 5;
export const rm = (n: number) => `${n.toLocaleString("en-US")} RM`;
export const eur = (n: number) => `${Math.round(n / EUR_RATE).toLocaleString("en-US")} €`;
export function rmRange(min: number, max: number) {
  return min === max ? rm(min) : `${min.toLocaleString("en-US")} – ${rm(max)}`;
}

export const UNIVERSITIES: University[] = [
  {
    id: "apu", dbId: 2, type: "خاصة", name: "APU", nameAr: "جامعة آسيا باسيفيك (APU)",
    nameFull: "Asia Pacific University of Technology & Innovation",
    location: "كوالالمبور — Technology Park Malaysia", established: "1993",
    badge: "IT & Technology",
    desc: "جامعة خاصة رائدة في مجال التكنولوجيا وتكنولوجيا المعلومات، تستقطب طلاباً من أكثر من 130 دولة. تحتل مراتب متقدمة في تصنيفات QS Asia في تخصصات الحوسبة والهندسة والأعمال.",
    logoImg: "/logos/apu.png",
    strengths: ["رائدة في IT والأمن السيبراني والذكاء الاصطناعي", "بيئة طلابية دولية من 130+ دولة", "حرم عصري في Technology Park Malaysia", "شراكات مع IBM وMicrosoft وOracle"],
    programs: [
      { level: "Foundation", duration: "1 سنة", specialties: ["علوم الحاسوب", "هندسة البرمجيات", "تقنية المعلومات"] },
      { level: "البكالوريوس", duration: "3 سنوات", specialties: ["هندسة البرمجيات", "الأمن السيبراني", "الذكاء الاصطناعي", "الأعمال والتقنية"] },
      { level: "الماستر", duration: "1-2 سنة", specialties: ["تكنولوجيا المعلومات", "علم البيانات", "الأمن السيبراني"] },
    ],
    coursePage: "apu",
  },
  {
    id: "taylors", dbId: 3, type: "خاصة", name: "Taylor's University", nameAr: "جامعة تايلور",
    nameFull: "Taylor's University Lakeside Campus",
    location: "سوبانج جايا — سيلانغور", established: "1969",
    badge: "Top Ranked",
    desc: "إحدى أعرق الجامعات الخاصة في ماليزيا وأعلاها تصنيفاً عالمياً. تتميز بحرمها المطل على بحيرة صناعية وبرامج مزدوجة مع جامعات بريطانية وأسترالية. ضمن أفضل 500 جامعة عالمياً (QS).",
    logoImg: "/logos/taylors.png",
    strengths: ["الأعلى تصنيفاً بين الجامعات الخاصة (QS)", "حرم استثنائي مطل على بحيرة صناعية", "برامج مزدوجة مع جامعات بريطانية وأسترالية", "قوية في الأعمال والضيافة والهندسة والطب"],
    programs: [
      { level: "Foundation", duration: "1 سنة", specialties: ["العلوم الطبيعية", "الأعمال والتكنولوجيا", "الفنون والتصميم"] },
      { level: "البكالوريوس", duration: "3-4 سنوات", specialties: ["إدارة الأعمال", "الهندسة", "الضيافة والسياحة", "الطب"] },
      { level: "الماستر", duration: "1-2 سنة", specialties: ["MBA", "التعليم والتدريس", "هندسة البرمجيات"] },
    ],
    coursePage: "taylors",
  },
  {
    id: "mmu", dbId: 4, type: "شبه حكومية", name: "MMU", nameAr: "جامعة الوسائط المتعددة (MMU)",
    nameFull: "Multimedia University",
    location: "سايبر جايا (الحرم الرئيسي) وملاكا", established: "1996",
    badge: "Technology",
    desc: "جامعة حكومية تقنية تأسست بدعم من Telekom Malaysia، متخصصة في علوم الحاسوب والهندسة الكهربائية والوسائط المتعددة. حرمها الرئيسي في قلب سايبر جايا عاصمة التكنولوجيا الماليزية.",
    logoImg: "/logos/mmu.png",
    strengths: ["متخصصة في التكنولوجيا والهندسة الكهربائية", "حرم سايبر جايا في المدينة التقنية الرائدة", "مرتبطة رسمياً بـ Telekom Malaysia", "برامج الذكاء الاصطناعي وعلم البيانات"],
    programs: [
      { level: "Foundation", duration: "1 سنة", specialties: ["علوم الحاسوب", "هندسة كهربائية", "الوسائط المتعددة"] },
      { level: "البكالوريوس", duration: "3-4 سنوات", specialties: ["هندسة البرمجيات", "هندسة الاتصالات", "الذكاء الاصطناعي", "الوسائط الإبداعية"] },
      { level: "الماستر", duration: "1-2 سنة", specialties: ["علوم الحاسوب", "هندسة الكهرباء"] },
    ],
    coursePage: "mmu",
  },
  {
    id: "unikl", dbId: 5, type: "حكومية", name: "UniKL", nameAr: "جامعة كوالالمبور (UniKL)",
    nameFull: "Universiti Kuala Lumpur",
    location: "كوالالمبور (11 حرم في 8 ولايات)", established: "2002",
    badge: "Engineering",
    desc: "جامعة تقنية حكومية فريدة تضم 11 حرماً متخصصاً منتشرة عبر 8 ولايات ماليزية. كل حرم متخصص في قطاع صناعي محدد مما يضمن تدريباً عملياً مباشراً مع الصناعة.",
    logoImg: "/logos/unikl.png",
    strengths: ["11 حرم متخصص في 8 ولايات ماليزية", "تدريب عملي مباشر مع الصناعة الوطنية", "برامج هندسة تطبيقية فريدة (طيران، نفط، تصنيع)", "رسوم دراسية تنافسية"],
    programs: [
      { level: "الدبلوم", duration: "2.5-3 سنوات", specialties: ["هندسة ميكانيكية", "هندسة مدنية", "هندسة كهربائية"] },
      { level: "البكالوريوس", duration: "4 سنوات", specialties: ["هندسة الطيران", "هندسة النفط والغاز", "هندسة التصنيع", "الميكاترونيك"] },
      { level: "الماستر", duration: "1.5-2 سنة", specialties: ["هندسة الميكاترونيك", "إدارة الهندسة"] },
    ],
    coursePage: "unikl",
  },
  {
    id: "lincoln", dbId: 6, type: "خاصة", name: "Lincoln University", nameAr: "جامعة لينكولن كوليدج",
    nameFull: "Lincoln University College",
    location: "بيتالينغ جايا — سيلانغور", established: "2002",
    badge: "Affordable",
    desc: "جامعة خاصة معتمدة من MQA تتميز بتنوع برامجها وأسعارها التنافسية. تُعدّ من أكثر الجامعات انفتاحاً على الطلاب الدوليين وخاصة من الدول العربية.",
    logoImg: "/logos/lincoln.png",
    strengths: ["رسوم تنافسية ومناسبة للطلاب العرب", "قبول مرن وإجراءات سريعة", "تخصصات واسعة: طب، صيدلة، أعمال، هندسة", "دعم خاص للطلاب الدوليين"],
    programs: [
      { level: "Foundation", duration: "1 سنة", specialties: ["العلوم الصحية", "الأعمال والتكنولوجيا"] },
      { level: "البكالوريوس", duration: "3-4 سنوات", specialties: ["إدارة الأعمال", "علوم الحاسوب", "التمريض والصحة العامة", "الصيدلة", "القانون"] },
      { level: "الماستر", duration: "1.5-2 سنة", specialties: ["MBA", "الصحة العامة", "هندسة البرمجيات"] },
    ],
    coursePage: "lincoln",
  },
  {
    id: "utp", dbId: 7, type: "حكومية", name: "UTP", nameAr: "جامعة تكنولوجيا بتروناس (UTP)",
    nameFull: "Universiti Teknologi PETRONAS",
    location: "سيري إسكندر — بيراك", established: "1997",
    badge: "Top Engineering",
    desc: "جامعة هندسية حكومية تأسست بدعم بتروناس — أكبر شركة في ماليزيا. تُصنَّف ضمن أفضل الجامعات الهندسية في آسيا، وتُركّز على الهندسة والتكنولوجيا والبحث في قطاعي النفط والطاقة.",
    logoImg: "/logos/utp.png",
    strengths: ["ضمن أفضل الجامعات الهندسية في آسيا (QS)", "مدعومة من بتروناس — أقوى شركة ماليزية", "منح دراسية جزئية وكاملة متاحة", "حرم جامعي ضخم ومتكامل"],
    programs: [
      { level: "Foundation", duration: "1 سنة", specialties: ["العلوم والهندسة", "الرياضيات والفيزياء"] },
      { level: "البكالوريوس", duration: "4 سنوات", specialties: ["هندسة البترول", "هندسة كيميائية", "هندسة الكمبيوتر", "هندسة مدنية", "هندسة الميكانيك"] },
      { level: "الماستر", duration: "1.5-2 سنة", specialties: ["هندسة البترول", "الطاقة المتجددة", "هندسة الكيمياء"] },
    ],
    coursePage: "utp",
  },
  {
    id: "upm", dbId: 1, type: "حكومية", name: "UPM", nameAr: "جامعة بوترا ماليزيا (UPM)",
    nameFull: "Universiti Putra Malaysia",
    location: "سيردانغ — سيلانغور (قرب كوالالمبور)", established: "1931",
    badge: "Research",
    desc: "إحدى أعرق الجامعات الحكومية الماليزية، تأسست 1931 وتحتل مرتبة ضمن أفضل 150 جامعة في آسيا. رائدة في البحث العلمي بالزراعة والبيئة والهندسة والطب البيطري.",
    logoImg: "/logos/upm.png",
    strengths: ["ضمن أفضل 150 جامعة في آسيا (QS Asia)", "حرم أخضر ضخم 1200 هكتار", "رائدة عالمياً في الزراعة والعلوم البيئية", "رسوم تنافسية كجامعة حكومية"],
    programs: [
      { level: "البكالوريوس", duration: "4 سنوات", specialties: ["الزراعة وعلوم الغذاء", "هندسة مدنية وبيئية", "علوم الحاسوب", "الطب البيطري"] },
      { level: "الماستر", duration: "1.5-2 سنة", specialties: ["علوم الزراعة والبيئة", "الهندسة البيئية", "MBA"] },
      { level: "الدكتوراه", duration: "3-5 سنوات", specialties: ["العلوم الزراعية", "الهندسة", "علوم الحياة"] },
    ],
    coursePage: "upm",
  },
  {
    id: "utm", dbId: 8, type: "حكومية", name: "UTM", nameAr: "جامعة تكنولوجيا ماليزيا (UTM)",
    nameFull: "Universiti Teknologi Malaysia",
    location: "جوهور بهرو — جوهور + كوالالمبور", established: "1904",
    badge: "Top Engineering",
    desc: "إحدى أعرق الجامعات الهندسية الحكومية في ماليزيا، تأسست 1904 وتحتل مراتب متقدمة عالمياً في الهندسة والتكنولوجيا. تمتلك حرمين رئيسيين: الحرم الأم في جوهور بهرو وحرم كوالالمبور.",
    logoImg: "/logos/utm.png",
    strengths: ["رائدة في الهندسة والتكنولوجيا منذ 1904", "حرمان رئيسيان: جوهور بهرو وكوالالمبور", "قوية في العلوم التطبيقية والبيئة المبنية", "بحث علمي متقدم وشراكات صناعية دولية"],
    programs: [
      { level: "البكالوريوس", duration: "4 سنوات", specialties: ["هندسة مدنية", "هندسة كهربائية", "هندسة ميكانيكية", "هندسة الكمبيوتر", "العمارة"] },
      { level: "الماستر", duration: "1.5-2 سنة", specialties: ["هندسة الإنشاءات", "الهندسة الكهربائية", "علوم الحاسوب"] },
      { level: "الدكتوراه", duration: "3-5 سنوات", specialties: ["تخصصات بحثية في الهندسة والتكنولوجيا"] },
    ],
    coursePage: "utm",
  },
  {
    id: "utem", dbId: 9, type: "حكومية", name: "UTeM", nameAr: "جامعة تكنيكال ماليزيا ملاكا (UTeM)",
    nameFull: "Universiti Teknikal Malaysia Melaka",
    location: "دوريان تونغال — ملاكا", established: "2000",
    badge: "Technical Engineering",
    desc: "جامعة حكومية تقنية متخصصة تأسست عام 2000 في ملاكا، تُركّز على الهندسة التقنية التطبيقية والتصنيع والإلكترونيك. تُقدّم تدريباً عملياً مكثفاً يُؤهّل الطلاب مباشرةً لسوق العمل الصناعي.",
    logoImg: "/logos/utem.png",
    strengths: ["متخصصة في الهندسة التقنية التطبيقية", "رائدة في تكنولوجيا التصنيع والإلكترونيك", "تدريب عملي مكثف مرتبط بالصناعة", "رسوم تنافسية كجامعة حكومية"],
    programs: [
      { level: "البكالوريوس", duration: "4 سنوات", specialties: ["هندسة الإلكترونيك", "هندسة التصنيع", "هندسة الميكاترونيك", "هندسة الكهرباء الصناعية"] },
      { level: "الماستر", duration: "1.5-2 سنة", specialties: ["هندسة الإلكترونيك المتقدمة", "هندسة التصنيع"] },
      { level: "الدكتوراه", duration: "3-5 سنوات", specialties: ["تخصصات بحثية في الهندسة التقنية"] },
    ],
    coursePage: "utem",
  },
  {
    id: "ucsi", dbId: 10, type: "خاصة", name: "UCSI University", nameAr: "جامعة UCSI",
    nameFull: "UCSI University",
    location: "شيراس — كوالالمبور الجنوبية", established: "1986",
    badge: "Medicine & Business",
    desc: "جامعة خاصة راسخة تأسست 1986 وتتميز بقوتها في الطب والعلوم الصحية والصيدلة. تمتلك مستشفى تعليمياً خاصاً وبرامج MBBS معتمدة دولياً من هيئات بريطانية وأمريكية.",
    logoImg: "/logos/ucsi.png",
    strengths: ["برنامج MBBS معتمد دولياً (هيئات UK/USA)", "مستشفى تعليمي خاص تابع للجامعة", "رائدة في الصيدلة والتمريض وطب الأسنان", "ضمن أفضل 600 جامعة عالمياً (QS)"],
    programs: [
      { level: "Foundation", duration: "1 سنة", specialties: ["العلوم الطبية والصحية", "الأعمال والتكنولوجيا"] },
      { level: "البكالوريوس", duration: "3-5 سنوات", specialties: ["الطب والجراحة MBBS", "الصيدلة", "التمريض", "طب الأسنان", "إدارة الأعمال"] },
      { level: "الماستر", duration: "1.5-3 سنوات", specialties: ["الطب التخصصي", "MBA", "الصحة العامة"] },
    ],
    coursePage: "ucsi",
  },
  {
    id: "sunway", dbId: 12, type: "خاصة", name: "Sunway University", nameAr: "جامعة صنواي",
    nameFull: "Sunway University",
    location: "بانغار سيري بيتالينغ — كوالالمبور", established: "1987",
    badge: "Modern Campus",
    desc: "جامعة خاصة حديثة تقع في مدينة صنواي المتكاملة الشهيرة. تتميز بشراكة استراتيجية حصرية مع جامعة لانكستر البريطانية (مرتبة 127 عالمياً) وتقدم برامج مزدوجة بدرجات بريطانية.",
    logoImg: "/logos/sunway.png",
    strengths: ["شراكة حصرية مع جامعة لانكستر البريطانية (#127 عالمياً)", "حرم حديث متكامل داخل مدينة صنواي", "درجات بريطانية مُعترف بها عالمياً", "بيئة طلابية دولية نابضة وفعّالة"],
    programs: [
      { level: "Foundation", duration: "1 سنة", specialties: ["العلوم الطبيعية", "الأعمال والإدارة", "الفنون والتصميم"] },
      { level: "البكالوريوس", duration: "3-4 سنوات", specialties: ["إدارة الأعمال", "الهندسة", "علوم الحاسوب", "التمريض", "المحاسبة والمال"] },
      { level: "الماستر", duration: "1-2 سنة", specialties: ["MBA", "هندسة البرمجيات", "علم النفس التطبيقي"] },
    ],
    coursePage: "sunway",
  },
  {
    id: "cityu", dbId: 11, type: "خاصة", name: "City University", nameAr: "جامعة سيتي ماليزيا",
    nameFull: "City University Malaysia",
    location: "بيتالينغ جايا — سيلانغور", established: "1984",
    badge: "Engineering & Law",
    desc: "جامعة خاصة ماليزية معتمدة تأسست عام 1984، تتميز بتنوع برامجها بين الهندسة والقانون والأعمال وتكنولوجيا المعلومات، وتستقطب طلاباً من مختلف أنحاء العالم.",
    logoImg: "/logos/cityu.png",
    strengths: ["معتمدة من MQA — هيئة الاعتماد الأكاديمي الماليزية", "تخصصات قانونية وهندسية وتقنية متكاملة", "رسوم تنافسية مناسبة للطلاب الجزائريين", "بيئة دولية متعددة الثقافات وقريبة من كوالالمبور"],
    programs: [
      { level: "Foundation", duration: "1 سنة", specialties: ["العلوم الطبيعية", "الأعمال والإدارة", "تكنولوجيا المعلومات"] },
      { level: "البكالوريوس", duration: "3-4 سنوات", specialties: ["الهندسة المدنية", "الهندسة الكهربائية", "القانون", "إدارة الأعمال", "العمارة"] },
      { level: "الماستر", duration: "1-2 سنة", specialties: ["هندسة البناء", "MBA", "القانون التجاري"] },
    ],
    coursePage: "cityu-courses",
  },
];

/** Offered according to the course lists, or to the site's own description when they do not have the university. */
export const offersLevel = (u: University, level: LevelKey) =>
  !!levelPrice(u.dbId, level) || (!SUMMARY[u.dbId] && u.programs.some((p) => p.level === levelLabel(level)));

export const universityByDbId = (dbId: number) => UNIVERSITIES.find((u) => u.dbId === dbId);
export const universityByPage = (page: Page) => UNIVERSITIES.find((u) => u.coursePage === page);
