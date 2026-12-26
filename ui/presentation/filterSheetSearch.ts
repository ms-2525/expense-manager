/**
 * Filter-sheet option search + jump-to-section (Search → Filters).
 * Matching uses shared `matchesSearchQuery` (same tokens as picker Search…).
 */

import { matchesSearchQuery } from '@/domain/transactions';
import { space } from '@/ui/theme/tokens';

export type FilterSheetJumpSectionId =
  | 'searchFields'
  | 'types'
  | 'dates'
  | 'accounts'
  | 'categories'
  | 'subcategories'
  | 'payees'
  | 'paymentModes'
  | 'tags'
  | 'amount'
  | 'link'
  | 'reconciled'
  | 'attachment'
  | 'source'
  | 'cashback';

export const FILTER_SHEET_JUMP_SECTIONS: readonly {
  id: FilterSheetJumpSectionId;
  label: string;
}[] = [
  { id: 'searchFields', label: 'Search fields' },
  { id: 'types', label: 'Transaction type' },
  { id: 'dates', label: 'Time frame' },
  { id: 'accounts', label: 'Account' },
  { id: 'categories', label: 'Category' },
  { id: 'subcategories', label: 'Subcategory' },
  { id: 'payees', label: 'Payee' },
  { id: 'paymentModes', label: 'Payment mode' },
  { id: 'tags', label: 'Tags' },
  { id: 'amount', label: 'Amount' },
  { id: 'link', label: 'Link' },
  { id: 'reconciled', label: 'Reconciled Marked' },
  { id: 'attachment', label: 'Attachment' },
  { id: 'source', label: 'Source' },
];

/** Apply-cashback page inserts Cashback % after Account. Search omits it. */
export function filterSheetJumpSections(
  includeCashback: boolean,
): readonly { id: FilterSheetJumpSectionId; label: string }[] {
  if (!includeCashback) return FILTER_SHEET_JUMP_SECTIONS;
  const i = FILTER_SHEET_JUMP_SECTIONS.findIndex((s) => s.id === 'accounts');
  const next = [...FILTER_SHEET_JUMP_SECTIONS];
  next.splice(i + 1, 0, { id: 'cashback', label: 'Cashback %' });
  return next;
}

/** Long name lists — the in-sheet Search… field only narrows these. */
export const FILTER_SHEET_SEARCHABLE_SECTION_IDS: readonly FilterSheetJumpSectionId[] =
  [
    'accounts',
    'categories',
    'subcategories',
    'payees',
    'paymentModes',
    'tags',
  ];

const SEARCHABLE = new Set<string>(FILTER_SHEET_SEARCHABLE_SECTION_IDS);

export function visibleFilterSheetChips<
  T extends { id: string; label: string },
>(options: readonly T[], query: string, selectedIds: readonly string[]): T[] {
  const q = query.trim();
  if (!q) return [...options];
  const selected = new Set(selectedIds);
  return options.filter(
    (opt) => selected.has(opt.id) || matchesSearchQuery(q, opt.label),
  );
}

export function hideFilterSheetSectionWhenSearching(
  isSearching: boolean,
  visibleChipCount: number,
): boolean {
  return isSearching && visibleChipCount === 0;
}

export function filterSheetJumpClearsSearch(args: {
  query: string;
  sectionId: string;
  visibleChipCount: number;
}): boolean {
  if (!SEARCHABLE.has(args.sectionId)) return false;
  return hideFilterSheetSectionWhenSearching(
    args.query.trim().length > 0,
    args.visibleChipCount,
  );
}

/** Same inset as Settings → Subcategories / Budget Linked (`y - space[8]`). */
export function filterSheetSectionScrollY(sectionContentY: number): number {
  return Math.max(0, sectionContentY - space[8]);
}
