import {
  formatIsoForDisplay,
  type DateDisplayFormat,
} from '@/domain/dates';
import {
  formatSignedMoneyMinor,
  type AmountDisplayFormat,
} from '@/domain/money';
import type { TransactionLinkSearchRow } from '@/domain/transactions';

/** One-line summary for link picker rows and form chip. */
export function formatTransactionLinkLabel(
  row: Pick<
    TransactionLinkSearchRow,
    'displayId' | 'transactionDate' | 'amountMinor' | 'remarks'
  >,
  currencySymbol: string,
  amountDisplayFormat: AmountDisplayFormat,
  dateDisplayFormat: DateDisplayFormat,
): string {
  const date = formatIsoForDisplay(row.transactionDate, dateDisplayFormat, {
    withWeekday: false,
  });
  const amount = formatSignedMoneyMinor(
    row.amountMinor,
    currencySymbol,
    amountDisplayFormat,
  );
  const remark = row.remarks?.trim();
  const parts = [row.displayId, date, amount.text];
  if (remark) {
    parts.push(remark.length > 36 ? `${remark.slice(0, 33)}…` : remark);
  }
  return parts.join(' · ');
}
