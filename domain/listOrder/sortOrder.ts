/**
 * Shared list-order helpers (PRD §12.9).
 * Pure functions — used by account types, masters, tags, etc.
 */

export type SortDirection = 'asc' | 'desc';

/**
 * Dense 0..n-1 sort_order values for an ordered id list (after drag or A→Z).
 */
export function assignDenseSortOrders(
  orderedIds: string[],
): { id: string; sortOrder: number }[] {
  return orderedIds.map((id, index) => ({ id, sortOrder: index }));
}

/**
 * Sort items by name (case-insensitive), then assign dense sort_order.
 * One-shot A→Z / Z→A rewrite — not a permanent mode.
 */
export function applyAlphabeticalSortOrders<T>(
  items: T[],
  getId: (item: T) => string,
  getName: (item: T) => string,
  direction: SortDirection,
): { id: string; sortOrder: number }[] {
  const sorted = [...items].sort((a, b) => {
    const cmp = getName(a).localeCompare(getName(b), undefined, {
      sensitivity: 'base',
      numeric: true,
    });
    return direction === 'asc' ? cmp : -cmp;
  });
  return assignDenseSortOrders(sorted.map(getId));
}

/** Next sort_order for a newly appended row (max+1, or 0 if empty). */
export function nextSortOrder(existingOrders: number[]): number {
  if (existingOrders.length === 0) return 0;
  return Math.max(...existingOrders) + 1;
}
