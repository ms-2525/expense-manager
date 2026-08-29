/**
 * Form draft → RecurringTemplateInput (pure; mirrors buildTransactionInput).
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
import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  MoneyFormatError,
  parseAmountToMinor,
  parseOptionalPercentToBp,
  type AmountDisplayFormat,
} from '@/domain/money';
import {
  isRecurringPattern,
  RECURRING_PATTERNS,
  type RecurringPattern,
} from '@/domain/recurring';
import { TRANSACTION_TYPES, type TransactionType } from '@/domain/transactions';
import {
  recurringTemplateInputSchema,
  type RecurringTemplateInput,
} from '@/storage/local';

export type RecurringTemplateFormValues = {
  name: string;
  type: TransactionType;
  accountId: string | null;
  transferToAccountId: string | null;
  categoryId: string | null;
  subcategoryId: string | null;
  amount: string;
  paymentModeId: string | null;
  payeeId: string | null;
  remarks: string;
  cashbackPercent: string;
  pattern: RecurringPattern;
  weeklyWeekday: number | null;
  weeklyDaysMask: number;
  monthDay: number | null;
  annualMonth: number | null;
  annualDay: number | null;
  startDate: string;
  /** HH:mm or null/empty for date-only. */
  transactionTime: string | null;
  endDate: string | null;
  isActive: boolean;
  tagIds: string[];
};

const formSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Name is required.')
    .max(120, 'Name is too long.'),
  type: z.enum(TRANSACTION_TYPES),
  accountId: z.string().trim().min(1).nullable(),
  transferToAccountId: z.string().trim().min(1).nullable(),
  categoryId: z.string().trim().min(1).nullable(),
  subcategoryId: z.string().trim().min(1).nullable(),
  amount: z.string().trim().min(1, 'Amount is required.'),
  paymentModeId: z.string().trim().min(1).nullable(),
  payeeId: z.string().trim().min(1).nullable(),
  remarks: z.string(),
  cashbackPercent: z.string(),
  pattern: z.enum(RECURRING_PATTERNS),
  weeklyWeekday: z.number().int().min(0).max(6).nullable(),
  weeklyDaysMask: z.number().int().min(0).max(127),
  monthDay: z.number().int().min(1).max(31).nullable(),
  annualMonth: z.number().int().min(1).max(12).nullable(),
  annualDay: z.number().int().min(1).max(31).nullable(),
  startDate: z.string().trim().min(1, 'Start date is required.'),
  transactionTime: z.string().nullable(),
  endDate: z.string().nullable(),
  isActive: z.boolean(),
  tagIds: z.array(z.string().trim().min(1)),
});

function firstZodMessage(error: z.ZodError): string {
  return error.issues[0]?.message ?? 'Could not save. Please try again.';
}

export type SubcategoryRef = { id: string; categoryId: string };

export function buildRecurringTemplateInput(
  values: RecurringTemplateFormValues,
  subcategories: SubcategoryRef[] = [],
  _dateDisplayFormat: DateDisplayFormat = DEFAULT_DATE_DISPLAY_FORMAT,
  amountDisplayFormat: AmountDisplayFormat = DEFAULT_AMOUNT_DISPLAY_FORMAT,
): RecurringTemplateInput {
  let form: z.infer<typeof formSchema>;
  try {
    form = formSchema.parse(values);
  } catch (e) {
    if (e instanceof z.ZodError) throw new Error(firstZodMessage(e));
    throw e;
  }

  if (!isRecurringPattern(form.pattern)) {
    throw new Error('Choose a valid repeat pattern.');
  }

  let amountMinor: number;
  try {
    amountMinor = parseAmountToMinor(form.amount, amountDisplayFormat);
  } catch (e) {
    if (e instanceof MoneyFormatError) throw new Error(e.message);
    throw e;
  }

  let startDate: string;
  try {
    startDate = assertIsoDate(form.startDate);
  } catch (e) {
    if (e instanceof DateFormatError) throw new Error(e.message);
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
    if (e instanceof DateFormatError) throw new Error(e.message);
    throw e;
  }

  let endDate: string | null = null;
  if (form.endDate != null && String(form.endDate).trim() !== '') {
    try {
      endDate = assertIsoDate(String(form.endDate).trim());
    } catch (e) {
      if (e instanceof DateFormatError) throw new Error(e.message);
      throw e;
    }
  }

  let cashbackPercentBp: number | null = null;
  try {
    cashbackPercentBp = parseOptionalPercentToBp(form.cashbackPercent);
  } catch (e) {
    throw e;
  }

  let subcategoryId = form.subcategoryId;
  if (subcategoryId) {
    const sub = subcategories.find((s) => s.id === subcategoryId);
    if (!sub || sub.categoryId !== form.categoryId) {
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

  return recurringTemplateInputSchema.parse({
    name: form.name,
    type: form.type,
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
    pattern: form.pattern,
    weeklyWeekday: form.pattern === 'weekly_once' ? form.weeklyWeekday : null,
    weeklyDaysMask:
      form.pattern === 'weekly_multi' ? form.weeklyDaysMask : null,
    monthDay: form.pattern === 'monthly_once' ? form.monthDay : null,
    annualMonth: form.pattern === 'annually_once' ? form.annualMonth : null,
    annualDay: form.pattern === 'annually_once' ? form.annualDay : null,
    startDate,
    transactionTime,
    endDate,
    isActive: form.isActive,
    tagIds: [...new Set(form.tagIds)],
  });
}
