/**
 * Shared list-order helpers (PRD §12.9).
 * Pure functions — used by every manage list (accounts, types, masters).
 *
 * A→Z / Z→A is not a separate product mode: it is the same dense reorder as
 * drag, planned in memory first so UI never waits on SQLite.
 */

export type SortDirection = 'asc' | 'desc';

export type AlphabeticalPlan<T> = {
  /** Display order after A→Z (dense sortOrder applied per partition). */
  rows: T[];
  /**
   * One ordered id list per partition for `reorder` / dense UPDATE.
   * Flat lists: a single group. Partitioned lists (category kind, parent): one
   * group each — same writes drag uses, never a special sort SQL path.
   */
  orderedIdGroups: string[][];
};

/**
 * Dense 0..n-1 sort_order values for an ordered id list (after drag or A→Z).
 */
export function assignDenseSortOrders(
  orderedIds: string[],
): { id: string; sortOrder: number }[] {
  return orderedIds.map((id, index) => ({ id, sortOrder: index }));
}

/**
 * Reorder items A→Z / Z→A in memory (case-insensitive, numeric-aware).
 */
export function orderItemsAlphabetically<T>(
  items: T[],
  getSortKey: (item: T) => string,
  direction: SortDirection,
): T[] {
  return [...items].sort((a, b) => {
    const cmp = getSortKey(a).localeCompare(getSortKey(b), undefined, {
      sensitivity: 'base',
      numeric: true,
    });
    return direction === 'asc' ? cmp : -cmp;
  });
}

/**
 * Sort items by sort key, then assign dense sort_order ids.
 * Used by storage layers building UPDATE payloads.
 */
export function applyAlphabeticalSortOrders<T>(
  items: T[],
  getId: (item: T) => string,
  getSortKey: (item: T) => string,
  direction: SortDirection,
): { id: string; sortOrder: number }[] {
  const sorted = orderItemsAlphabetically(items, getSortKey, direction);
  return assignDenseSortOrders(sorted.map(getId));
}

/**
 * Patch dense sortOrder onto a row when the entity carries that field.
 */
export function withDenseSortOrder<T>(item: T, sortOrder: number): T {
  if (item == null || typeof item !== 'object' || !('sortOrder' in item)) {
    return item;
  }
  const current = (item as { sortOrder: unknown }).sortOrder;
  if (current === sortOrder) return item;
  return { ...item, sortOrder };
}

/**
 * App-wide A→Z plan: in-memory rows + reorder id groups.
 *
 * - No partition: one dense list (tags, accounts, filtered categories, …).
 * - With `getPartitionKey`: each partition sorted independently (category kind,
 *   subcategory parent, …). Display merges by sortOrder then sort key — same
 *   as SQL `ORDER BY sort_order ASC, lower(name) ASC` across partitions.
 *
 * UI paints `rows` immediately; storage only runs dense `reorder` per group.
 */
export function planAlphabeticalListOrder<T>(
  items: T[],
  options: {
    getId: (item: T) => string;
    getSortKey: (item: T) => string;
    direction: SortDirection;
    getPartitionKey?: (item: T) => string;
  },
): AlphabeticalPlan<T> {
  const { getId, getSortKey, direction, getPartitionKey } = options;

  if (!getPartitionKey) {
    const ordered = orderItemsAlphabetically(items, getSortKey, direction);
    const rows = ordered.map((item, index) => withDenseSortOrder(item, index));
    return {
      rows,
      orderedIdGroups: rows.length === 0 ? [] : [rows.map(getId)],
    };
  }

  const partitions = new Map<string, T[]>();
  for (const item of items) {
    const key = getPartitionKey(item);
    const group = partitions.get(key);
    if (group) group.push(item);
    else partitions.set(key, [item]);
  }

  const orderedIdGroups: string[][] = [];
  const patched: T[] = [];

  for (const group of partitions.values()) {
    if (group.length === 0) continue;
    const ordered = orderItemsAlphabetically(group, getSortKey, direction);
    const withOrder = ordered.map((item, index) =>
      withDenseSortOrder(item, index),
    );
    orderedIdGroups.push(withOrder.map(getId));
    patched.push(...withOrder);
  }

  patched.sort((a, b) => {
    const ao =
      a != null && typeof a === 'object' && 'sortOrder' in a
        ? Number((a as { sortOrder: unknown }).sortOrder)
        : 0;
    const bo =
      b != null && typeof b === 'object' && 'sortOrder' in b
        ? Number((b as { sortOrder: unknown }).sortOrder)
        : 0;
    if (ao !== bo) return ao - bo;
    return getSortKey(a).localeCompare(getSortKey(b), undefined, {
      sensitivity: 'base',
      numeric: true,
    });
  });

  return { rows: patched, orderedIdGroups };
}

/** Next sort_order for a newly appended row (max+1, or 0 if empty). */
export function nextSortOrder(existingOrders: number[]): number {
  if (existingOrders.length === 0) return 0;
  return Math.max(...existingOrders) + 1;
}
