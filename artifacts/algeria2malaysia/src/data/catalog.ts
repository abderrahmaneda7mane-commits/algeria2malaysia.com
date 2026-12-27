import { supabase } from "@/lib/supabase";
import type { LevelKey } from "./universities";
import { mergeCatalog, type SiteRow } from "./mergeCatalog";

/**
 * Course catalogue = the partner catalogue programmes + the site's own Supabase list.
 * A partner catalogue price always wins; the site's first prices fill the gaps, marked `estimated` (see mergeCatalog.ts).
 */
export interface CatalogCourse {
  id: string;
  uniId: number;
  name: string;
  level: LevelKey;
  duration: number | null;
  intakes: string;
  english: string | null;
  /** first-year tuition, RM */
  firstYear: number | null;
  /** the price comes from the site's first list, not from the partner catalogue: shown as "سعر مبدئي" */
  estimated?: boolean;
  /** full programme tuition, RM */
  total: number | null;
  /** tuition of each year, RM */
  years: number[];
  fees: { label: string; rm: number; when: string }[];
}

interface RawCourse {
  i: string; u: number; n: string; l: string; d: number | null; t: string; e: string | null;
  p: number | null; s: number | null; y: number[]; f: [string, number, string][];
}

const MONTHS: Record<string, string> = {
  Jan: "جانفي", Feb: "فيفري", Mar: "مارس", Apr: "أفريل", May: "ماي", Jun: "جوان",
  Jul: "جويلية", Aug: "أوت", Sep: "سبتمبر", Oct: "أكتوبر", Nov: "نوفمبر", Dec: "ديسمبر",
};
const ORDER = Object.keys(MONTHS);

function arabicIntakes(raw: string): string {
  return raw.split("/").map((m) => m.trim()).filter((m) => MONTHS[m])
    .sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b)).map((m) => MONTHS[m]).join("، ");
}

let partnerCatalog: Promise<CatalogCourse[]> | null = null;
export function loadPartnerCatalog(): Promise<CatalogCourse[]> {
  partnerCatalog ??= import("./programs/catalog.json").then((m) =>
    (m.default as unknown as RawCourse[]).map((c) => ({
      id: c.i, uniId: c.u, name: c.n, level: c.l as LevelKey, duration: c.d, intakes: arabicIntakes(c.t),
      english: c.e, firstYear: c.p, total: c.s, years: c.y,
      fees: c.f.map(([label, rm, when]) => ({ label, rm, when })),
    })),
  ).catch((err) => { partnerCatalog = null; throw err; });
  return partnerCatalog;
}

/** Priced courses first (cheapest first), then the ones whose price has to be asked. */
export function byPrice(a: CatalogCourse, b: CatalogCourse) {
  if (a.firstYear && b.firstYear) return a.firstYear - b.firstYear || a.name.localeCompare(b.name);
  if (a.firstYear) return -1;
  if (b.firstYear) return 1;
  return a.name.localeCompare(b.name);
}

const COLUMNS = "id, name, duration, price, university_id";

const perUni = new Map<number, Promise<CatalogCourse[]>>();
export function loadUniversityCourses(uniId: number): Promise<CatalogCourse[]> {
  let p = perUni.get(uniId);
  if (!p) {
    p = (async () => {
      const known = (await loadPartnerCatalog()).filter((c) => c.uniId === uniId);
      if (!supabase) return known.sort(byPrice);
      const { data, error } = await supabase.from("courses").select(COLUMNS).eq("university_id", uniId).order("name");
      if (error) {
        console.warn("Site course list unavailable:", error.message);
        perUni.delete(uniId);
        if (!known.length) throw new Error(error.message);
      }
      return mergeCatalog(known, (data ?? []) as SiteRow[]).sort(byPrice);
    })();
    p.catch(() => perUni.delete(uniId));
    perUni.set(uniId, p);
  }
  return p;
}

const PAGE = 1000; // most rows Supabase returns at once
let everything: Promise<CatalogCourse[]> | null = null;
/** Every course of every university, fetched once: the search then answers without the network. */
function loadAll(): Promise<CatalogCourse[]> {
  everything ??= (async () => {
    const db = supabase;
    const known = await loadPartnerCatalog();
    if (!db) return [...known].sort(byPrice);
    const page = (i: number, count?: "exact") =>
      db.from("courses").select(COLUMNS, { count }).order("id").range(i * PAGE, (i + 1) * PAGE - 1);
    const first = await page(0, "exact");
    const rest = await Promise.all(Array.from({ length: Math.max(0, Math.ceil((first.count ?? 0) / PAGE) - 1) }, (_, i) => page(i + 1)));
    const failed = [first, ...rest].find((r) => r.error);
    if (failed) {
      console.warn("Site course list unavailable:", failed.error?.message);
      everything = null; // try again at the next search
    }
    return mergeCatalog(known, [first, ...rest].flatMap((r) => (r.data ?? []) as SiteRow[])).sort(byPrice);
  })();
  everything.catch(() => { everything = null; });
  return everything;
}

/** Every word of `term` must be in the course name. */
export async function searchCourses(term: string, limit = 80): Promise<CatalogCourse[]> {
  const words = term.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return (await loadAll()).filter((c) => words.every((w) => c.name.toLowerCase().includes(w))).slice(0, limit);
}
