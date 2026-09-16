/**
 * Pure transaction write rules (PRD §10) — amount roles, accounts, categories.
 * No SQLite; storage calls these at the write boundary.
 */

import type { CategoryKind } from '@/domain/masters';

import type { TransactionType } from './transactionType';

/** Fields required for type / amount / account / category invariants. */
export type TransactionInputRules = {
  type: TransactionType;
  incomeAmountMinor: number;
  expenseAmountMinor: number;
  transferAmountMinor: number;
  outflowAccountId?: string | null;
  inflowAccountId?: string | null;
  categoryId?: string | null;
  subcategoryId?: string | null;
};

/**
 * Collect user-facing validation messages (empty when valid).
 * Order matches legacy Zod superRefine for stable first-error behaviour.
 */
export function collectTransactionInputRuleIssues(
  data: TransactionInputRules,
): string[] {
  const issues: string[] = [];
  const income = data.incomeAmountMinor;
  const expense = data.expenseAmountMinor;
  const transfer = data.transferAmountMinor;
  // `=== 0` / `<= 0` are true for both +0 and -0 (IEEE). Do not save a
  // zero-rupee transaction of any type.

  const nonZeroRoles = [
    income !== 0 ? 'income' : null,
    expense !== 0 ? 'expense' : null,
    transfer !== 0 ? 'transfer' : null,
  ].filter(Boolean);

  if (data.type === 'income') {
    if (expense !== 0 || transfer !== 0) {
      issues.push('Income must only use the income amount.');
    }
    if (income === 0) {
      issues.push('Income amount is required.');
    }
    if (!data.inflowAccountId) {
      issues.push('Account is required for income.');
    }
    if (data.outflowAccountId) {
      issues.push('Income must not set an outflow account.');
    }
    if (!data.categoryId) {
      issues.push('Category is required for income.');
    }
  } else if (data.type === 'expense') {
    if (income !== 0 || transfer !== 0) {
      issues.push('Expense must only use the expense amount.');
    }
    if (expense === 0) {
      issues.push('Expense amount is required.');
    }
    if (!data.outflowAccountId) {
      issues.push('Account is required for expense.');
    }
    if (data.inflowAccountId) {
      issues.push('Expense must not set an inflow account.');
    }
    if (!data.categoryId) {
      issues.push('Category is required for expense.');
    }
  } else {
    if (income !== 0 || expense !== 0) {
      issues.push('Transfer must only use the transfer amount.');
    }
    if (transfer <= 0) {
      issues.push('Transfer amount must be greater than zero.');
    }
    if (!data.outflowAccountId || !data.inflowAccountId) {
      issues.push('Transfer requires both From and To accounts.');
    } else if (data.outflowAccountId === data.inflowAccountId) {
      issues.push('From and To accounts must be different.');
    }
    if (data.categoryId || data.subcategoryId) {
      issues.push('Transfer cannot have a category.');
    }
  }

  if (nonZeroRoles.length > 1) {
    issues.push('Only one amount role may be non-zero.');
  }

  return issues;
}

/** Throw the first rule violation (storage write path). */
export function assertTransactionInputRules(data: TransactionInputRules): void {
  const issues = collectTransactionInputRuleIssues(data);
  if (issues.length > 0) {
    throw new Error(issues[0]);
  }
}

export function assertCategoryKindForTransactionType(
  type: TransactionType,
  categoryKind: CategoryKind | undefined,
): void {
  if (!categoryKind) return;
  if (type === 'income' && categoryKind !== 'income') {
    throw new Error('Income requires an income category.');
  }
  if (type === 'expense' && categoryKind !== 'expense') {
    throw new Error('Expense requires an expense category.');
  }
}

export function assertSubcategoryRequiresCategory(
  subcategoryId: string | null | undefined,
  categoryId: string | null | undefined,
): void {
  if (subcategoryId && !categoryId) {
    throw new Error('Subcategory requires a category.');
  }
}
