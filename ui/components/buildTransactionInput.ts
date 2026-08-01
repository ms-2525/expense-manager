/**
 * Form values → storage TransactionInput.
 * Pure conversion — no React, no SQLite. UI calls this on submit.
 * Mirrors buildAccountInput.
 */

import { z } from 'zod';

import {
  assertIsoDate,
  assertTransactionTime,
  DateFormatError,
  parseTimeToHm,
  type DateDisplayFormat,
  DEFAULT_DATE_DISPLAY_FORMAT,
} from '@/domain/dates';
import { subcategoryMatchesCategory } from '@/domain/masters';
import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  MoneyFormatError,
  parseAmountToMinor,
  parsePercentToBp,
  type AmountDisplayFormat,
} from '@/domain/money';
import { TRANSACTION_TYPES } from '@/domain/transactions';
import {
  transactionInputSchema,
  type TransactionInput,
  type TransactionType,
} from '@/storage/local';

export type TransactionFormValues = {
  type: TransactionType;
  /** Primary account: outflow for expense, inflow for income, "from" for transfer. */
  accountId: string | null;
  /** Transfer "to" account only. */
  transferToAccountId: string | null;
  categoryId: string | null;
  subcategoryId: string | null;
  amount: string;
  transactionDate: string;
  /**
   * Optional clock time — storage HH:mm or empty/null for date-only.
   * Maps to transactions.transaction_time (existing column; no migration).
   */
  transactionTime: string | null;
  paymentModeId: string | null;
  payeeId: string | null;
  tagIds: string[];
  remarks: string;
  /** Display percent e.g. "5" or "5.5" — empty = none. */
  cashbackPercent: string;
  /** Optional refund link (child → original). */
  linkedTransactionId: string | null;
  /** UI-only summary for link chip; not sent to storage directly. */
  linkedTransactionLabel: string | null;
  /** Statement match marker (§10.9). */
  isReconciled: boolean;
};

export type SubcategoryRef = {
  id: string;
  categoryId: string;
};

const formSchema = z.object({
  type: z.enum(TRANSACTION_TYPES),
  accountId: z.string().trim().min(1).nullable(),
  transferToAccountId: z.string().trim().min(1).nullable(),
  categoryId: z.string().trim().min(1).nullable(),
  subcategoryId: z.string().trim().min(1).nullable(),
  amount: z.string().trim().min(1, 'Amount is required.'),
  transactionDate: z.string().trim().min(1, 'Date is required.'),
  transactionTime: z.string().nullable(),
  paymentModeId: z.string().trim().min(1).nullable(),
  payeeId: z.string().trim().min(1).nullable(),
  tagIds: z.array(z.string()),
  remarks: z.string(),
  cashbackPercent: z.string(),
  linkedTransactionId: z.string().trim().min(1).nullable().optional(),
  isReconciled: z.boolean().optional(),
});

function firstZodMessage(error: z.ZodError): string {
  return error.issues[0]?.message ?? 'Could not save. Please try again.';
}

/** @deprecated Prefer parsePercentToBp from domain/money — kept for form tests. */
export function parseCashbackPercentToBp(raw: string): number {
  return parsePercentToBp(raw);
}

export function payeeLabelForType(type: TransactionType): string {
  switch (type) {
    case 'expense':
      return 'Payee / Merchant';
    case 'income':
      return 'Payer / Source';
    case 'transfer':
      return 'Payee / Payer';
  }
}

/**
 * Build storage input from form draft.
 * @param subcategories Used to validate parent match when subcategory set.
 */
export function buildTransactionInput(
  values: TransactionFormValues,
  subcategories: SubcategoryRef[] = [],
  _dateDisplayFormat: DateDisplayFormat = DEFAULT_DATE_DISPLAY_FORMAT,
  amountDisplayFormat: AmountDisplayFormat = DEFAULT_AMOUNT_DISPLAY_FORMAT,
): TransactionInput {
  let form: z.infer<typeof formSchema>;
  try {
    form = formSchema.parse(values);
  } catch (e) {
    if (e instanceof z.ZodError) {
      throw new Error(firstZodMessage(e));
    }
    throw e;
  }

  let amountMinor: number;
  try {
    amountMinor = parseAmountToMinor(form.amount, amountDisplayFormat);
  } catch (e) {
    if (e instanceof MoneyFormatError) {
      throw new Error(e.message);
    }
    throw e;
  }

  let transactionDate: string;
  try {
    transactionDate = assertIsoDate(form.transactionDate);
  } catch (e) {
    if (e instanceof DateFormatError) {
      throw new Error(e.message);
    }
    throw e;
  }

  let transactionTime: string | null = null;
  try {
    const raw =
      form.transactionTime == null ? '' : String(form.transactionTime);
    const parsed = parseTimeToHm(raw);
    transactionTime =
      parsed == null ? null : assertTransactionTime(parsed);
  } catch (e) {
    if (e instanceof DateFormatError) {
      throw new Error(e.message);
    }
    throw e;
  }

  let cashbackPercentBp = 0;
  try {
    cashbackPercentBp = parsePercentToBp(form.cashbackPercent);
  } catch (e) {
    throw e;
  }

  // Clear subcategory if parent no longer matches.
  let subcategoryId = form.subcategoryId;
  if (subcategoryId) {
    const sub = subcategories.find((s) => s.id === subcategoryId);
    if (
      !sub ||
      !subcategoryMatchesCategory(sub.categoryId, form.categoryId)
    ) {
      subcategoryId = null;
    }
  }

  let incomeAmountMinor = 0;
  let expenseAmountMinor = 0;
  let transferAmountMinor = 0;
  let outflowAccountId: string | null = null;
  let inflowAccountId: string | null = null;
  let categoryId: string | null = form.categoryId;
  let subId: string | null = subcategoryId;

  if (form.type === 'income') {
    incomeAmountMinor = amountMinor;
    inflowAccountId = form.accountId;
    if (!inflowAccountId) throw new Error('Account is required.');
    if (!categoryId) throw new Error('Category is required.');
  } else if (form.type === 'expense') {
    expenseAmountMinor = amountMinor;
    outflowAccountId = form.accountId;
    if (!outflowAccountId) throw new Error('Account is required.');
    if (!categoryId) throw new Error('Category is required.');
  } else {
    transferAmountMinor = amountMinor;
    outflowAccountId = form.accountId;
    inflowAccountId = form.transferToAccountId;
    categoryId = null;
    subId = null;
    if (!outflowAccountId || !inflowAccountId) {
      throw new Error('Transfer requires both From and To accounts.');
    }
    if (outflowAccountId === inflowAccountId) {
      throw new Error('From and To accounts must be different.');
    }
    if (transferAmountMinor <= 0) {
      throw new Error('Transfer amount must be greater than zero.');
    }
  }

  try {
    return transactionInputSchema.parse({
      type: form.type,
      transactionDate,
      transactionTime,
      incomeAmountMinor,
      expenseAmountMinor,
      transferAmountMinor,
      outflowAccountId,
      inflowAccountId,
      categoryId,
      subcategoryId: subId,
      paymentModeId: form.paymentModeId,
      payeeId: form.payeeId,
      remarks: form.remarks.trim() || null,
      cashbackPercentBp,
      tagIds: form.tagIds,
      linkedTransactionId: form.linkedTransactionId?.trim() || null,
      isReconciled: form.isReconciled ?? false,
    });
  } catch (e) {
    if (e instanceof z.ZodError) {
      throw new Error(firstZodMessage(e));
    }
    throw e;
  }
}
