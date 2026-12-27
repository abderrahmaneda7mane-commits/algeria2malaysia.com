/**
 * Price range per university and level, for the cards, the comparison and the home page.
 *
 *     node scripts/build_price_summary.mjs        (Node 22.18+)
 *
 * Reads src/data/programs/catalog.json (run the partner import script first when the partner catalogue changes) and the public
 * `courses` table of the site, read only. Same merge rule as the pages: src/data/mergeCatalog.ts.
 * Online degrees and "degree transfer" years stay out of the ranges: they would show a "from" price
 * that a student coming to Malaysia for a full degree cannot get.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { mergeCatalog } from "../src/data/mergeCatalog.ts";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");
const env = Object.fromEntries([".env", ".env.production", ".env.local"].flatMap((f) => {
  try { return [...read(f).matchAll(/^(VITE_SUPABASE_\w+)=["']?([^"'\r\n]*)/gm)].map((m) => [m[1], m[2].trim()]); } catch { return []; }
}));

const rows = [];
for (let from = 0; ; from += 1000) {
  const r = await fetch(`${env.VITE_SUPABASE_URL}/rest/v1/courses?select=id,name,duration,price,university_id&order=id&limit=1000&offset=${from}`,
    { headers: { apikey: env.VITE_SUPABASE_ANON_KEY } });
  if (!r.ok) throw new Error(`courses table: ${r.status}`);
  const part = await r.json();
  rows.push(...part);
  if (part.length < 1000) break;
}

const known = JSON.parse(read("src/data/programs/catalog.json"))
  .map((c) => ({ uniId: c.u, name: c.n, level: c.l, firstYear: c.p, total: c.s }));
const unis = {};
for (const c of mergeCatalog(known, rows)) {
  const s = ((unis[c.uniId] ??= {})[c.level] ??= { count: 0, priced: 0, min: null, max: null, tmin: null, tmax: null, minEstimated: false, estimated: false });
  s.count++;
  if (!c.firstYear) continue;
  s.priced++;
  if (/online|transfer/i.test(c.name)) continue;
  if (c.estimated) s.estimated = true;
  if (s.min === null || c.firstYear < s.min || (c.firstYear === s.min && !c.estimated)) { s.min = c.firstYear; s.minEstimated = !!c.estimated; }
  s.max = Math.max(s.max ?? 0, c.firstYear);
  if (c.total) { s.tmin = Math.min(s.tmin ?? c.total, c.total); s.tmax = Math.max(s.tmax ?? 0, c.total); }
}
const updated = JSON.parse(read("src/data/programs/summary.json")).updated;
writeFileSync(new URL("src/data/price-summary.json", root), JSON.stringify({ updated, unis }, null, 1));
for (const [u, l] of Object.entries(unis)) console.log(u, Object.entries(l).map(([k, s]) => `${k} ${s.priced}/${s.count} ${s.min ?? "-"}..${s.max ?? "-"}${s.minEstimated ? "~" : ""}`).join(" | "));
