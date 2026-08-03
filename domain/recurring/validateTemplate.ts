/**
 * Pure validation for recurring template create/update (PRD §13).
 */

import { assertIsoDate, DateFormatError } from '@/domain/dates';
import {
  TRANSACTION_TYPES,
  type TransactionType,
} from '@/domain/transactions';
import { collectTransactionInputRuleIssues } from '@/domain/transactions';

import {
  isRecurringPattern,
  type RecurringPattern,
  weekdaysFromMask,
} from './patterns';

export type RecurringTemplateRulesInput = {
  name?: string | null;
  type: TransactionType;
  incomeAmountMinor: number;
  expenseAmountMinor: number;
  transferAmountMinor: number;
  outflowAccountId?: string | null;
  inflowAccountId?: string | null;
  categoryId?: string | null;
  subcategoryId?: string | null;
  pattern: RecurringPattern | string;
  weeklyWeekday?: number | null;
  weeklyDaysMask?: number | null;
  monthDay?: number | null;
  annualMonth?: number | null;
  annualDay?: number | null;
  startDate: string;
  endDate?: string | null;
};

/**
 * Collect user-facing validation messages (empty when valid).
 */
export function collectRecurringTemplateRuleIssues(
  data: RecurringTemplateRulesInput,
): string[] {
  const issues: string[] = [];

  const name = data.name?.trim() ?? '';
  if (!name) {
    issues.push('Name is required.');
  } else if (name.length > 120) {
    issues.push('Name is too long.');
  }

  if (!(TRANSACTION_TYPES as readonly string[]).includes(data.type)) {
    issues.push('Type must be income, expense, or transfer.');
  }

  // Same amount / account / category rules as transactions.
  issues.push(
    ...collectTransactionInputRuleIssues({
      type: data.type as TransactionType,
      incomeAmountMinor: data.incomeAmountMinor,
      expenseAmountMinor: data.expenseAmountMinor,
      transferAmountMinor: data.transferAmountMinor,
      outflowAccountId: data.outflowAccountId,
      inflowAccountId: data.inflowAccountId,
      categoryId: data.categoryId,
      subcategoryId: data.subcategoryId,
    }),
  );

  if (!isRecurringPattern(String(data.pattern))) {
    issues.push('Choose a valid repeat pattern.');
  } else {
    switch (data.pattern as RecurringPattern) {
      case 'daily':
        break;
      case 'weekly_once': {
        const d = data.weeklyWeekday;
        if (d == null || !Number.isInteger(d) || d < 0 || d > 6) {
          issues.push('Pick a weekday for weekly once.');
        }
        break;
      }
      case 'weekly_multi': {
        const mask = data.weeklyDaysMask ?? 0;
        if (weekdaysFromMask(mask).length === 0) {
          issues.push('Pick at least one weekday.');
        }
        break;
      }
      case 'monthly_once': {
        const day = data.monthDay;
        if (day == null || !Number.isInteger(day) || day < 1 || day > 31) {
          issues.push('Pick a day of the month (1–31).');
        }
        break;
      }
      case 'annually_once': {
        const m = data.annualMonth;
        const d = data.annualDay;
        if (m == null || !Number.isInteger(m) || m < 1 || m > 12) {
          issues.push('Pick a month for annual repeat.');
        }
        if (d == null || !Number.isInteger(d) || d < 1 || d > 31) {
          issues.push('Pick a day for annual repeat.');
        }
        break;
      }
      default:
        break;
    }
  }

  try {
    assertIsoDate(data.startDate);
  } catch (e) {
    issues.push(
      e instanceof DateFormatError ? e.message : 'Start date is required.',
    );
  }

  if (data.endDate != null && data.endDate !== '') {
    try {
      assertIsoDate(data.endDate);
      if (data.startDate && data.endDate < data.startDate) {
        issues.push('End date must be on or after start date.');
      }
    } catch (e) {
      issues.push(
        e instanceof DateFormatError ? e.message : 'End date is invalid.',
      );
    }
  }

  return issues;
}
