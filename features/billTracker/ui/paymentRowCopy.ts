/**
 * Payment subcard labels — last-txn date recipe + formatMoneyMinor.
 */

import {
  formatLastTxnIsoForDisplay,
  type DateDisplayFormat,
} from '@/domain/dates';
import {
  formatMoneyMinor,
  type AmountDisplayFormat,
} from '@/domain/money';

export function billTrackerPaymentRowCopy(
  paidOnIso: string,
  amountMinor: number,
  currencySymbol: string,
  dateFormat: DateDisplayFormat,
  amountFormat: AmountDisplayFormat,
): {
  date: string;
  amount: string;
  accessibilityLabel: string;
} {
  const date = formatLastTxnIsoForDisplay(paidOnIso, dateFormat);
  const amount = formatMoneyMinor(
    amountMinor,
    currencySymbol,
    amountFormat,
  ).text;
  return {
    date,
    amount,
    accessibilityLabel: `${date}, ${amount}. Edit or delete.`,
  };
}
