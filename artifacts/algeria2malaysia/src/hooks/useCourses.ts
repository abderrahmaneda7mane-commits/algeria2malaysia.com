import { useEffect, useMemo, useState } from "react";
import { loadUniversityCourses, type CatalogCourse } from "@/data/catalog";
import type { LevelKey } from "@/data/universities";

export const PAGE_SIZE = 12;

/** Course list of one university, with filters and paging (data: the partner catalogue + the site's own list). */
export function useCourses(universityId: number) {
  const [all, setAll] = useState<CatalogCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [level, setLevel] = useState<LevelKey | "all">("all");
  const [pricedOnly, setPricedOnly] = useState(false);

  useEffect(() => {
    let live = true;
    setLoading(true);
    setError(null);
    loadUniversityCourses(universityId)
      .then((c) => { if (live) setAll(c); })
      .catch((e: unknown) => { if (live) setError(e instanceof Error ? e.message : "error"); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [universityId, attempt]);

  const levels = useMemo(() => new Set(all.map((c) => c.level)), [all]);
  const pricedCount = useMemo(() => all.filter((c) => c.firstYear).length, [all]);

  const filtered = useMemo(() => {
    const words = search.toLowerCase().split(/\s+/).filter(Boolean);
    return all.filter((c) =>
      (level === "all" || c.level === level) &&
      (!pricedOnly || c.firstYear) &&
      words.every((w) => c.name.toLowerCase().includes(w)));
  }, [all, search, level, pricedOnly]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const reset = <T,>(fn: (v: T) => void) => (v: T) => { fn(v); setPage(1); };

  return {
    courses: filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    total: filtered.length, all: all.length, pricedCount, levels,
    loading, error, retry: () => setAttempt((n) => n + 1),
    page, setPage, totalPages,
    search, setSearch: reset(setSearch),
    level, setLevel: reset(setLevel),
    pricedOnly, setPricedOnly: reset(setPricedOnly),
  };
}
