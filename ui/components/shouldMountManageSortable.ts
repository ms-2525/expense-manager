/**
 * Whether a manage list should mount react-native-sortables Sortable.Grid.
 *
 * Flat masters keep Sortable mounted whenever there are 2+ rows so ☰ is a
 * warm drag handle (no tap-then-remount race). Nested multi-group screens
 * pass `enabled: false` on blur to drop gesture trees before stack pop.
 */
export function shouldMountManageSortable(opts: {
  itemCount: number;
  reorderMinItems?: number;
  /** When false (e.g. screen blurred), force static rows. Default true. */
  enabled?: boolean;
}): boolean {
  if (opts.enabled === false) return false;
  const min = opts.reorderMinItems ?? 2;
  return opts.itemCount >= min;
}
