import { useSyncExternalStore } from "react";

/** Universities picked for comparison. Kept for the visit, shared by the list, course and compare pages. */
const KEY = "a2m_compare";
export const MAX_COMPARE = 3;

function read(): string[] {
  try {
    const v: unknown = JSON.parse(sessionStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, MAX_COMPARE) : [];
  } catch {
    return [];
  }
}

let list = read();
const listeners = new Set<() => void>();

function save(next: string[]) {
  list = next;
  try { sessionStorage.setItem(KEY, JSON.stringify(list)); } catch { /* private mode */ }
  listeners.forEach((fn) => fn());
}

/** Adds or removes a university; ignored when three are already picked. */
export function toggleCompare(id: string) {
  if (list.includes(id)) save(list.filter((x) => x !== id));
  else if (list.length < MAX_COMPARE) save([...list, id]);
}
export const clearCompare = () => save([]);

export function useCompareList() {
  return useSyncExternalStore(
    (fn) => { listeners.add(fn); return () => listeners.delete(fn); },
    () => list,
  );
}
