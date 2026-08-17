/**
 * Recurring list amount — same signing/colour as catch-up / global ledger cards.
 */

import {
  formatMoneyMinor,
  formatSignedMoneyMinor,
  type AmountDisplayFormat,
} from '@/domain/money';
import {
  globalListSignedAmountMinor,
  type TransactionType,
} from '@/domain/transactions';
import {
  isGlobalTransferAmountNeutral,
  moneyColor,
  moneyColorRoleForSigned,
} from '@/ui/presentation';

export type RecurringListAmountSource = {
  type: TransactionType;
  incomeAmountMinor?: number;
  expenseAmountMinor?: number;
  transferAmountMinor?: number;
};

export function recurringListAmountDisplay(
  template: RecurringListAmountSource,
  currencySymbol: string,
  amountFormat: AmountDisplayFormat,
): { text: string; color: string } {
  const signedMinor = globalListSignedAmountMinor(template);
  if (isGlobalTransferAmountNeutral(template.type, 'global')) {
    return {
      text: formatMoneyMinor(Math.abs(signedMinor), currencySymbol, amountFormat)
        .text,
      color: moneyColor('zero'),
    };
  }
  const formatted = formatSignedMoneyMinor(
    signedMinor,
    currencySymbol,
    amountFormat,
  );
  return {
    text: formatted.text,
    color: moneyColor(moneyColorRoleForSigned(formatted.minor)),
  };
}
