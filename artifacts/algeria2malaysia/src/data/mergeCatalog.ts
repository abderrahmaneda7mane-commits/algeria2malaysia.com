import type { LevelKey } from "./universities";
import type { CatalogCourse } from "./catalog";

/**
 * One list out of two, used by the pages (catalog.ts) and by scripts/build_price_summary.mjs.
 *   1. a partner catalogue price always wins
 *   2. a course without one takes the price of the site's first list (Supabase `courses`),
 *      marked `estimated` so the page says "سعر مبدئي"
 *   3. no price in either: the page says "ask us"
 * No runtime imports: Node runs this file directly in the script.
 */

/** A row of the site's own `courses` table; `price` is the first-year tuition in RM. */
export interface SiteRow { id: number; name: string; duration: number | null; price: number | null; university_id: number }

/** "Bachelor of Accounting with (Honours)" and "Bachelor of Accounting (Hons)" are the same course. */
function key(uniId: number, name: string) {
  return `${uniId}|${name.toLowerCase()
    .replace(/\b(with|honours|honors|hons|of|in|and|the)\b|&/g, " ")
    .replace(/[^a-z0-9]+/g, " ").trim()}`;
}

export function levelFromName(name: string): LevelKey {
  const n = name.trim();
  if (/foundation|a[- ]level|pre-?university|matriculation|preparatory/i.test(n)) return "foundation";
  if (/ph\.?\s?d|doctorate|doctor of (philosophy|business|engineering|education|technology|professional)/i.test(n)) return "phd";
  if (/^(master|mater|m\.?sc|mba|post ?graduate|executive master)/i.test(n)) return "master";
  if (/diploma/i.test(n)) return "diploma";
  if (/certificate|post[- ]basic|licen[cs]e program|\bACCA\b/i.test(n)) return "certificate";
  return "bachelor";
}

export function mergeCatalog(known: CatalogCourse[], rows: SiteRow[]): CatalogCourse[] {
  const site = new Map<string, SiteRow>();
  for (const r of rows) {
    const k = key(r.university_id, r.name);
    const prev = site.get(k);
    // The same course is sometimes listed twice with two prices: keep the higher, so nobody is promised less
    if (!prev || (r.price ?? 0) > (prev.price ?? 0)) site.set(k, r);
  }
  const out = known.map((c) => {
    const k = key(c.uniId, c.name);
    const price = site.get(k)?.price;
    return c.firstYear || !price ? c : { ...c, firstYear: Math.round(price), estimated: true };
  });
  const seen = new Set(known.map((c) => key(c.uniId, c.name)));
  for (const [k, r] of site) {
    if (seen.has(k)) continue;
    out.push({
      id: `s${r.id}`, uniId: r.university_id, name: r.name.trim().replace(/\s+/g, " "), level: levelFromName(r.name),
      duration: r.duration ? Number(r.duration) : null, intakes: "", english: null,
      firstYear: r.price ? Math.round(r.price) : null, estimated: !!r.price, total: null, years: [], fees: [],
    });
  }
  return out;
}
