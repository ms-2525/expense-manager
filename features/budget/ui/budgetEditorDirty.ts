/**
 * Add/Edit draft dirty check (leave guard).
 * Same snapshotsEqual as Account / Recurring / master editors.
 * Empty optional fields are '' — never null in the snapshot (string concat
 * of null was `"null"` and made a pristine Add always dirty).
 */

import { snapshotsEqual } from '@/ui/navigation/snapshotsEqual';

import type { BudgetGrain } from '../domain';

export type BudgetEditorSnapshot = {
  categoryId: string;
  subcategoryId: string;
  grain: BudgetGrain;
  amountText: string;
  startIso: string;
  endIso: string;
};

export function budgetEditorSnapshot(fields: {
  categoryId: string;
  subcategoryId: string | null | undefined;
  grain: BudgetGrain;
  amountText: string;
  startIso: string;
  endIso: string | null | undefined;
}): BudgetEditorSnapshot {
  return {
    categoryId: fields.categoryId,
    subcategoryId: fields.subcategoryId ?? '',
    grain: fields.grain,
    amountText: fields.amountText,
    startIso: fields.startIso,
    endIso: fields.endIso ?? '',
  };
}

export function isBudgetEditorDirty(
  current: BudgetEditorSnapshot,
  baseline: BudgetEditorSnapshot,
): boolean {
  return !snapshotsEqual(current, baseline);
}
