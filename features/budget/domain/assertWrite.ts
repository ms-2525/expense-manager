/**
 * Pure write rules for a budget card. Storage calls this; nothing here
 * mutates existing rows or invents an end date.
 */

import {
  budgetRangeContainedIn,
  budgetRangesOverlap,
  planChildDatesOnParentEdit,
} from './range';
import type { BudgetDefinition } from './types';

export const BUDGET_WRITE_ERROR_CODES = [
  'overlap_open_ended',
  'overlap_range',
  'end_before_start',
  'amount_not_positive',
  'sub_without_parent',
  'sub_blank',
  'sub_dates_outside_parent',
  'sub_sum_exceeds_parent',
  'parent_below_sub_sum',
] as const;

export type BudgetWriteErrorCode = (typeof BUDGET_WRITE_ERROR_CODES)[number];

export type BudgetWriteError = {
  code: BudgetWriteErrorCode;
  leftoverMinor?: number;
  sliceSumMinor?: number;
  parentAmountMinor?: number;
};

export type BudgetWriteResult =
  | { ok: true }
  | { ok: false; error: BudgetWriteError };

export class BudgetConstraintError extends Error {
  readonly code: BudgetWriteErrorCode;
  readonly leftoverMinor?: number;
  readonly sliceSumMinor?: number;
  readonly parentAmountMinor?: number;

  constructor(error: BudgetWriteError) {
    super(error.code);
    this.name = 'BudgetConstraintError';
    this.code = error.code;
    this.leftoverMinor = error.leftoverMinor;
    this.sliceSumMinor = error.sliceSumMinor;
    this.parentAmountMinor = error.parentAmountMinor;
  }
}

function fail(
  code: BudgetWriteErrorCode,
  extra: Omit<BudgetWriteError, 'code'> = {},
): BudgetWriteResult {
  return { ok: false, error: { code, ...extra } };
}

function sameOverlapKey(a: BudgetDefinition, b: BudgetDefinition): boolean {
  return (
    a.categoryId === b.categoryId &&
    a.grain === b.grain &&
    a.subcategoryId === b.subcategoryId
  );
}

export function assertWrite(args: {
  payload: BudgetDefinition;
  existing: readonly BudgetDefinition[];
}): BudgetWriteResult {
  const { payload, existing } = args;
  const others = existing.filter((row) => row.id !== payload.id);

  if (!Number.isInteger(payload.amountMinor) || payload.amountMinor <= 0) {
    return fail('amount_not_positive');
  }

  if (payload.endIso != null && payload.endIso < payload.startIso) {
    return fail('end_before_start');
  }

  const isSub = payload.subcategoryId != null || payload.parentBudgetId != null;
  if (isSub) {
    if (payload.parentBudgetId && !payload.subcategoryId) {
      return fail('sub_blank');
    }
    if (!payload.parentBudgetId || !payload.subcategoryId) {
      return fail('sub_without_parent');
    }
    const parent = others.find((row) => row.id === payload.parentBudgetId);
    if (!parent || parent.parentBudgetId != null) {
      return fail('sub_without_parent');
    }
    if (payload.grain !== parent.grain || payload.categoryId !== parent.categoryId) {
      return fail('sub_without_parent');
    }
    if (
      !budgetRangeContainedIn(
        { startIso: payload.startIso, endIso: payload.endIso },
        { startIso: parent.startIso, endIso: parent.endIso },
      )
    ) {
      return fail('sub_dates_outside_parent');
    }

    const siblingSum = others
      .filter((row) => row.parentBudgetId === parent.id)
      .reduce((sum, row) => sum + row.amountMinor, 0);
    const total = siblingSum + payload.amountMinor;
    if (total > parent.amountMinor) {
      return fail('sub_sum_exceeds_parent', {
        leftoverMinor: parent.amountMinor - siblingSum,
        parentAmountMinor: parent.amountMinor,
      });
    }
  } else {
    const sliceSum = others
      .filter((row) => row.parentBudgetId === payload.id)
      .reduce((sum, row) => sum + row.amountMinor, 0);
    if (payload.amountMinor < sliceSum) {
      return fail('parent_below_sub_sum', {
        sliceSumMinor: sliceSum,
        leftoverMinor: sliceSum,
        parentAmountMinor: payload.amountMinor,
      });
    }
    const previousParent = existing.find((row) => row.id === payload.id);
    if (previousParent) {
      for (const child of others.filter((row) => row.parentBudgetId === payload.id)) {
        const planned = planChildDatesOnParentEdit({
          previousParent,
          nextParent: payload,
          child,
        });
        if (!planned) return fail('sub_dates_outside_parent');
      }
    }
  }

  for (const other of others) {
    if (!sameOverlapKey(payload, other)) continue;
    if (
      !budgetRangesOverlap(
        payload.startIso,
        payload.endIso,
        other.startIso,
        other.endIso,
      )
    ) {
      continue;
    }
    if (payload.endIso == null || other.endIso == null) {
      return fail('overlap_open_ended');
    }
    return fail('overlap_range');
  }

  return { ok: true };
}
