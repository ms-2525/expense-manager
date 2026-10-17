/**
 * Form values → storage AccountInput.
 * Pure conversion — no React, no SQLite. UI calls this on submit.
 */

import { z } from 'zod';

import {
  assertIsoDate,
  DateFormatError,
  requireBillingCycleDay,
  requirePaymentGraceDays,
  type DateDisplayFormat,
  DEFAULT_DATE_DISPLAY_FORMAT,
} from '@/domain/dates';
import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  MoneyFormatError,
  parseAmountToMinor,
  type AmountDisplayFormat,
} from '@/domain/money';
import { accountInputSchema, type AccountInput } from '@/storage/local';
import type { AccountTypeRow } from '@/storage/local/accountTypes';

export type AccountFormValues = {
  name: string;
  /** Type name or null for blank. */
  type: string | null;
  openingBalance: string;
  /** Storage ISO YYYY-MM-DD. */
  openingAsOfDate: string;
  creditLimit: string;
  billingCycleDay: string;
  paymentDueDay: string;
  /** Non-card floor (blank = no floor). */
  minimumBalance: string;
  icon: string | null;
  isArchived: boolean;
};

function isCardType(
  typeName: string | null,
  accountTypes: AccountTypeRow[],
): boolean {
  if (!typeName) return false;
  return accountTypes.find((t) => t.name === typeName)?.isCreditCard ?? false;
}

/** Zod form shape — required strings before domain conversion to minor/ISO. */
const accountFormValuesSchema = z.object({
  name: z.string().trim().min(1, 'Name is required.').max(80, 'Name is too long.'),
  type: z.string().trim().min(1).max(40).nullable(),
  openingBalance: z.string().trim().min(1, 'Opening balance is required.'),
  openingAsOfDate: z.string().trim().min(1, 'As-of date is required.'),
  creditLimit: z.string(),
  billingCycleDay: z.string(),
  paymentDueDay: z.string(),
  minimumBalance: z.string(),
  icon: z.string().trim().min(1).max(16).nullable(),
  isArchived: z.boolean(),
});

function firstZodMessage(error: z.ZodError): string {
  return error.issues[0]?.message ?? 'Could not save. Please try again.';
}

/**
 * Card outstanding flips sign between the form and storage.
 * The form shows positive debt. Storage keeps cash-flow (debt negative).
 * The same flip loads the field and saves it.
 */
export function cardOpeningStorageSign(
  isCreditCard: boolean,
  minor: number,
): number {
  return isCreditCard ? -minor : minor;
}

/**
 * Build storage input from form values.
 * One path: Zod form shape → domain parsers → accountInputSchema (storage).
 */
export function buildAccountInput(
  values: AccountFormValues,
  accountTypes: AccountTypeRow[] = [],
  _dateDisplayFormat: DateDisplayFormat = DEFAULT_DATE_DISPLAY_FORMAT,
  amountDisplayFormat: AmountDisplayFormat = DEFAULT_AMOUNT_DISPLAY_FORMAT,
): AccountInput {
  let form: z.infer<typeof accountFormValuesSchema>;
  try {
    form = accountFormValuesSchema.parse(values);
  } catch (e) {
    if (e instanceof z.ZodError) {
      throw new Error(firstZodMessage(e));
    }
    throw e;
  }

  let openingBalanceMinor: number;
  try {
    openingBalanceMinor = parseAmountToMinor(
      form.openingBalance,
      amountDisplayFormat,
    );
  } catch (e) {
    if (e instanceof MoneyFormatError) {
      throw new Error(e.message);
    }
    throw e;
  }

  let openingAsOfDate: string;
  try {
    openingAsOfDate = assertIsoDate(form.openingAsOfDate);
  } catch (e) {
    if (e instanceof DateFormatError) {
      throw new Error(e.message);
    }
    throw e;
  }

  const isCard = isCardType(form.type, accountTypes);
  // Form “Outstanding amount” is positive debt; storage is cash-flow (debt −).
  openingBalanceMinor = cardOpeningStorageSign(isCard, openingBalanceMinor);

  let creditLimitMinor: number | null = null;
  if (isCard && form.creditLimit.trim()) {
    try {
      creditLimitMinor = parseAmountToMinor(
        form.creditLimit,
        amountDisplayFormat,
      );
    } catch (e) {
      if (e instanceof MoneyFormatError) {
        throw new Error(`Credit limit: ${e.message}`);
      }
      throw e;
    }
    if (creditLimitMinor < 0) {
      throw new Error('Credit limit cannot be negative.');
    }
  }

  let minimumBalanceMinor: number | null = null;
  if (!isCard && form.minimumBalance.trim()) {
    try {
      minimumBalanceMinor = parseAmountToMinor(
        form.minimumBalance,
        amountDisplayFormat,
      );
    } catch (e) {
      if (e instanceof MoneyFormatError) {
        throw new Error(`Minimum balance: ${e.message}`);
      }
      throw e;
    }
    if (minimumBalanceMinor < 0) {
      throw new Error('Minimum balance cannot be negative.');
    }
  }

  const billingCycleDay = isCard
    ? requireBillingCycleDay(form.billingCycleDay)
    : null;
  const paymentDueDay = isCard
    ? requirePaymentGraceDays(form.paymentDueDay)
    : null;

  try {
    return accountInputSchema.parse({
      name: form.name,
      type: form.type,
      openingBalanceMinor,
      openingAsOfDate,
      creditLimitMinor,
      billingCycleDay,
      paymentDueDay,
      minimumBalanceMinor,
      icon: form.icon,
      isArchived: form.isArchived,
    });
  } catch (e) {
    if (e instanceof z.ZodError) {
      throw new Error(firstZodMessage(e));
    }
    throw e;
  }
}

export { isCardType };
