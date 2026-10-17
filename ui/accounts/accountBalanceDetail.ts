/**
 * Read-only rows for the account-header balance popup.
 * Which rows appear is the product rule — tested here, not in the popup.
 * Money math stays in domain (`resolveAccountRemainingDisplay`).
 */

import {
  DEFAULT_DATE_DISPLAY_FORMAT,
  MAX_PAYMENT_GRACE_DAYS,
  MIN_PAYMENT_GRACE_DAYS,
  paymentDueFromGraceLabel,
  statementPeriodFromBillingCycleDay,
  statementPeriodLiveLabel,
  type DateDisplayFormat,
} from '@/domain/dates';
import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  formatMoneyMinor,
  formatSignedMoneyMinor,
  type AmountDisplayFormat,
} from '@/domain/money';

import { resolveAccountRemainingDisplay } from '@/ui/accounts/accountRemainingDisplay';

export const ACCOUNT_BALANCE_DETAIL_NOT_SET = 'Not set';

export type AccountBalanceDetailRowKey =
  | 'currentBalance'
  | 'remaining'
  | 'creditLimit'
  | 'billingCycleDay'
  | 'paymentGrace'
  | 'minimumBalance';

export type AccountBalanceDetailRow = {
  key: AccountBalanceDetailRowKey;
  label: string;
  value: string;
  /** True when the saved field is blank ("Not set"). */
  muted: boolean;
  /** Signed or remaining minor for green/red. Null keeps the normal field colour. */
  colorMinor: number | null;
  shortfallText: string | null;
  /** Statement-period or due-date sentence under the field. */
  hint: string | null;
};

export function accountBalanceDetailRows(args: {
  isCreditCard: boolean;
  creditLimitMinor?: number | null;
  minimumBalanceMinor?: number | null;
  billingCycleDay?: number | null;
  paymentDueDay?: number | null;
  headerBalanceMinor?: number | null;
  currencySymbol?: string;
  amountDisplayFormat?: AmountDisplayFormat;
  dateDisplayFormat?: DateDisplayFormat;
  /** Pins the statement / due example. Defaults to today. */
  referenceIso?: string;
}): AccountBalanceDetailRow[] | null {
  if (args.headerBalanceMinor == null) return null;

  const currencySymbol = args.currencySymbol ?? '₹';
  const amountDisplayFormat =
    args.amountDisplayFormat ?? DEFAULT_AMOUNT_DISPLAY_FORMAT;
  const dateDisplayFormat =
    args.dateDisplayFormat ?? DEFAULT_DATE_DISPLAY_FORMAT;
  const remaining = resolveAccountRemainingDisplay({
    isCreditCard: args.isCreditCard,
    creditLimitMinor: args.creditLimitMinor,
    minimumBalanceMinor: args.minimumBalanceMinor,
    headerBalanceMinor: args.headerBalanceMinor,
    currencySymbol,
    amountDisplayFormat,
  });
  if (remaining == null) return null;

  const current = formatSignedMoneyMinor(
    args.headerBalanceMinor,
    currencySymbol,
    amountDisplayFormat,
  );
  const currentRow: AccountBalanceDetailRow = {
    key: 'currentBalance',
    label: 'Current balance',
    value: current.text,
    muted: false,
    colorMinor: current.minor,
    shortfallText: null,
    hint: null,
  };
  const remainingRow: AccountBalanceDetailRow = {
    key: 'remaining',
    label: 'Remaining limit',
    value: remaining.text,
    muted: false,
    colorMinor: remaining.minor,
    shortfallText: remaining.shortfallText,
    hint: null,
  };

  if (args.isCreditCard) {
    if (args.creditLimitMinor == null) return null;
    const limit = formatMoneyMinor(
      args.creditLimitMinor,
      currencySymbol,
      amountDisplayFormat,
    );
    const cycleDay = validBillingCycleDay(args.billingCycleDay);
    const graceDays = validGraceDays(args.paymentDueDay);
    return [
      currentRow,
      remainingRow,
      {
        key: 'creditLimit',
        label: 'Credit limit',
        value: limit.text,
        muted: false,
        colorMinor: null,
        shortfallText: null,
        hint: null,
      },
      {
        key: 'billingCycleDay',
        label: 'Billing cycle day',
        value: cycleDay == null ? ACCOUNT_BALANCE_DETAIL_NOT_SET : String(cycleDay),
        muted: cycleDay == null,
        colorMinor: null,
        shortfallText: null,
        hint:
          cycleDay == null
            ? null
            : statementPeriodLiveLabel(
                cycleDay,
                dateDisplayFormat,
                args.referenceIso,
              ),
      },
      {
        key: 'paymentGrace',
        label: 'Payment grace period',
        value: graceDays == null ? ACCOUNT_BALANCE_DETAIL_NOT_SET : String(graceDays),
        muted: graceDays == null,
        colorMinor: null,
        shortfallText: null,
        hint:
          cycleDay == null || graceDays == null
            ? null
            : paymentDueFromGraceLabel(
                cycleDay,
                graceDays,
                dateDisplayFormat,
                args.referenceIso,
              ),
      },
    ];
  }

  if (args.minimumBalanceMinor == null) return null;
  const floor = formatMoneyMinor(
    args.minimumBalanceMinor,
    currencySymbol,
    amountDisplayFormat,
  );
  return [
    currentRow,
    remainingRow,
    {
      key: 'minimumBalance',
      label: 'Minimum balance',
      value: floor.text,
      muted: false,
      colorMinor: null,
      shortfallText: null,
      hint: null,
    },
  ];
}

function validBillingCycleDay(
  day: number | null | undefined,
): number | null {
  if (day == null) return null;
  return statementPeriodFromBillingCycleDay(day) == null ? null : day;
}

function validGraceDays(days: number | null | undefined): number | null {
  if (days == null) return null;
  if (!Number.isInteger(days)) return null;
  if (days < MIN_PAYMENT_GRACE_DAYS || days > MAX_PAYMENT_GRACE_DAYS) {
    return null;
  }
  return days;
}
