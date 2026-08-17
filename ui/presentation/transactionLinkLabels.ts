import {
  formatIsoForDisplay,
  type DateDisplayFormat,
} from '@/domain/dates';
import {
  formatMoneyMinor,
  formatSignedMoneyMinor,
  type AmountDisplayFormat,
} from '@/domain/money';
import {
  cashFlowListSignedAmountMinor,
  type TransactionLinkSearchRow,
} from '@/domain/transactions';

import { isGlobalTransferAmountNeutral } from './moneyColor';

/**
 * One-line summary for link picker rows and form / detail chip.
 * `amountMinor` is the **form / primary** column (expense spend is positive).
 * Display sign matches the all-accounts ledger card: spend −, refund +,
 * income +, transfer unsigned.
 */
export function formatTransactionLinkLabel(
  row: Pick<
    TransactionLinkSearchRow,
    'displayId' | 'transactionDate' | 'amountMinor' | 'remarks' | 'type'
  >,
  currencySymbol: string,
  amountDisplayFormat: AmountDisplayFormat,
  dateDisplayFormat: DateDisplayFormat,
): string {
  const date = formatIsoForDisplay(row.transactionDate, dateDisplayFormat, {
    withWeekday: false,
  });
  const signedMinor = cashFlowListSignedAmountMinor(row.type, row.amountMinor);
  const amount = isGlobalTransferAmountNeutral(row.type, 'global')
    ? formatMoneyMinor(
        Math.abs(signedMinor),
        currencySymbol,
        amountDisplayFormat,
      )
    : formatSignedMoneyMinor(
        signedMinor,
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
