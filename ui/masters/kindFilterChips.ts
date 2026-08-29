/**
 * Shared All / Expense / Income chips for Categories + Subcategories.
 * Kind change is a filter of an already-painted list — not a first-load spinner.
 */

import type { FilterChipItem } from '@/ui/components/FilterChipStrip';

export type MasterKindFilter = 'all' | 'expense' | 'income';

export const MASTER_KIND_FILTER_CHIPS: readonly FilterChipItem[] = [
  { key: 'all', label: 'All', tone: 'blue' },
  { key: 'expense', label: 'Expense', tone: 'red' },
  { key: 'income', label: 'Income', tone: 'green' },
];

export function isMasterKindFilterKey(key: string): key is MasterKindFilter {
  return key === 'all' || key === 'expense' || key === 'income';
}

/** Kind chip tap must not flip full-screen loading (unmounts chips + list). */
export function masterKindChangeIsFirstLoad(): false {
  return false;
}
