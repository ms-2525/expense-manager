/**
 * Investment flag rules for expense categories (design: A, O1, K2, Y2).
 * Pure — storage applies Zod + SQLite; UI shows toggle only when allowed.
 */

import { SYSTEM_CATEGORY_NAME } from './systemCategory';

export type CategoryKind = 'income' | 'expense';

export type InvestmentCategoryRuleInput = {
  kind: CategoryKind;
  /** Desired or existing investment flag. */
  isInvestment: boolean;
  name?: string;
  isSystem?: boolean;
};

/**
 * Normalize write intent: income never stores investment; flag only on expense.
 * Does not throw — use {@link assertInvestmentCategoryWrite} at write boundary.
 */
export function normalizeCategoryInvestmentFlag(
  kind: CategoryKind,
  isInvestment: boolean | undefined | null,
): boolean {
  if (kind !== 'expense') return false;
  return isInvestment === true;
}

/**
 * Write-boundary rules for category investment flag.
 * - Expense only (Y2)
 * - System Others never investment (O1)
 * - Kind → income while investment on is blocked (K2) — caller passes the
 *   *merged* kind + desired flag (do not silent-clear)
 */
export function assertInvestmentCategoryWrite(
  input: InvestmentCategoryRuleInput,
): void {
  if (input.isInvestment && input.kind !== 'expense') {
    throw new Error(
      'Only expense categories can be marked Investment. Turn Investment off before changing kind to Income.',
    );
  }
  if (
    input.isInvestment &&
    input.isSystem === true &&
    input.name === SYSTEM_CATEGORY_NAME
  ) {
    throw new Error('System Others cannot be marked as Investment.');
  }
}
