/**
 * Visibility + formatting for the "Remaining limit" line under Bal.
 * Pure (no React) so tests cover the UI rule.
 * Math lives in domain — never recomputed here.
 *
 * Card: `available = limit + Bal` (Bal signed, debt negative).
 * Other accounts: `remaining = Bal − minimum`, floored at 0 with a
 * shortfall note (never negative).
 */

import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  formatMoneyMinor,
  type AmountDisplayFormat,
} from '@/domain/money';
import { availableCreditMinorForLedger } from '@/domain/creditCardStatus';
import { remainingAboveMinimumMinor } from '@/domain/minimumBalance';

export type AccountRemainingDisplay = {
  text: string;
  minor: number;
  /** Non-card only: formatted shortfall, e.g. `₹1,500.00`. Null otherwise. */
  shortfallText: string | null;
};

export function resolveAccountRemainingDisplay(args: {
  isCreditCard: boolean;
  creditLimitMinor?: number | null;
  minimumBalanceMinor?: number | null;
  headerBalanceMinor?: number | null;
  currencySymbol?: string;
  amountDisplayFormat?: AmountDisplayFormat;
}): AccountRemainingDisplay | null {
  const currencySymbol = args.currencySymbol ?? '₹';
  const amountDisplayFormat =
    args.amountDisplayFormat ?? DEFAULT_AMOUNT_DISPLAY_FORMAT;
  if (args.isCreditCard) {
    const available = availableCreditMinorForLedger(
      args.creditLimitMinor,
      args.headerBalanceMinor,
    );
    if (available == null) return null;
    const formatted = formatMoneyMinor(
      available,
      currencySymbol,
      amountDisplayFormat,
    );
    return { text: formatted.text, minor: formatted.minor, shortfallText: null };
  }
  if (args.minimumBalanceMinor == null || args.headerBalanceMinor == null) {
    return null;
  }
  const { remainingMinor, shortfallMinor } = remainingAboveMinimumMinor(
    args.headerBalanceMinor,
    args.minimumBalanceMinor,
  );
  const remaining = formatMoneyMinor(
    remainingMinor,
    currencySymbol,
    amountDisplayFormat,
  );
  return {
    text: remaining.text,
    minor: remaining.minor,
    shortfallText:
      shortfallMinor > 0
        ? formatMoneyMinor(shortfallMinor, currencySymbol, amountDisplayFormat)
            .text
        : null,
  };
}
