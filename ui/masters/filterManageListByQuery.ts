/**
 * Settings manage-list type-to-find — same tokens as picker search.
 * `matchesSearchQuery`: every space-separated token is a substring.
 */

import { matchesSearchQuery } from '@/domain/transactions';

export function filterRowsBySearchQuery<T>(
  rows: readonly T[],
  query: string,
  getHaystack: (row: T) => string,
): T[] {
  if (!query.trim()) return rows as T[];
  return rows.filter((row) => matchesSearchQuery(query, getHaystack(row)));
}

/** Category box matches → keep all its subs. Else keep matching sub names. */
export function filterSubcategoryGroupsByQuery<
  C extends { name: string },
  S extends { name: string },
>(
  groups: readonly { category: C; subs: readonly S[] }[],
  query: string,
): { category: C; subs: S[] }[] {
  if (!query.trim()) {
    return groups as { category: C; subs: S[] }[];
  }
  const out: { category: C; subs: S[] }[] = [];
  for (const g of groups) {
    const catHit = matchesSearchQuery(query, g.category.name);
    if (catHit) {
      out.push(g as { category: C; subs: S[] });
      continue;
    }
    const subs = g.subs.filter((s) => matchesSearchQuery(query, s.name));
    if (subs.length > 0) {
      out.push({ category: g.category, subs });
    }
  }
  return out;
}

export type SubcategorySearchHit<C, S> = { category: C; sub: S };

/** One row per remaining sub — use this while searching so we do not paint 40 drag lists. */
export function flattenSubcategorySearchHits<C, S>(
  groups: readonly { category: C; subs: readonly S[] }[],
): SubcategorySearchHit<C, S>[] {
  const out: SubcategorySearchHit<C, S>[] = [];
  for (const g of groups) {
    for (const sub of g.subs) {
      out.push({ category: g.category, sub });
    }
  }
  return out;
}
