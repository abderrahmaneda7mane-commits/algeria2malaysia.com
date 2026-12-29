import { useEffect, useMemo, useState } from "react";
import { loadUniversityCourses, type CatalogCourse } from "@/data/catalog";
import type { LevelKey } from "@/data/universities";

export const PAGE_SIZE = 12;

export interface Course {
  id: string;
  name: string;
  level: LevelKey;
  duration: number | null;
  intake: string;
  /** first-year tuition, RM */
  price: number | null;
  /** the price comes from the site's first list: shown as "سعر مبدئي" */
  estimated: boolean;
  university_id: number;
}

export interface PriceRange {
  label: string;
  min: number;
  max: number;
}

export const toCourse = (c: CatalogCourse): Course => ({
  id: c.id, name: c.name, level: c.level, duration: c.duration, intake: c.intakes,
  price: c.firstYear, estimated: !!c.estimated, university_id: c.uniId,
});

/** Course list of one university, with filters and paging (data: the partner catalogue + the site's own list). */
export function useCourses(universityId: number, priceRanges: PriceRange[]) {
  const [all, setAll] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [durationFilter, setDurationFilter] = useState("all");
  const [priceRangeIdx, setPriceRangeIdx] = useState(0);

  useEffect(() => {
    let live = true;
    setLoading(true);
    setError(null);
    loadUniversityCourses(universityId)
      .then((c) => { if (live) setAll(c.map(toCourse)); })
      .catch(() => { if (live) setError("تحقق من الاتصال ثم أعد تحميل الصفحة"); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [universityId]);

  const allDurations = useMemo(
    () => [...new Set(all.flatMap((c) => (c.duration == null ? [] : [String(c.duration)])))].sort((a, b) => Number(a) - Number(b)),
    [all],
  );

  const filtered = useMemo(() => {
    const words = search.toLowerCase().split(/\s+/).filter(Boolean);
    const range = priceRanges[priceRangeIdx] ?? priceRanges[0];
    const anyPrice = range.min === 0 && range.max === Infinity;
    return all.filter((c) =>
      words.every((w) => c.name.toLowerCase().includes(w)) &&
      (durationFilter === "all" || String(c.duration) === durationFilter) &&
      (anyPrice || (c.price != null && c.price >= range.min && c.price < range.max)));
  }, [all, search, durationFilter, priceRangeIdx, priceRanges]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));

  const pageNumbers = useMemo(() => {
    const range: (number | "...")[] = [];
    for (let i = 1; i <= totalPages; i++) {
      if (i === 1 || i === totalPages || Math.abs(i - page) <= 2) range.push(i);
      else if (range[range.length - 1] !== "...") range.push("...");
    }
    return range;
  }, [page, totalPages]);

  const reset = <T,>(fn: (v: T) => void) => (v: T) => { fn(v); setPage(1); };

  return {
    courses: filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    total: filtered.length,
    loading, error,
    page, setPage,
    search, setSearch: reset(setSearch),
    durationFilter, setDurationFilter: reset(setDurationFilter),
    priceRangeIdx, setPriceRangeIdx: reset(setPriceRangeIdx),
    allDurations, totalPages, pageNumbers,
  };
}
