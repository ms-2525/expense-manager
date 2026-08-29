/**
 * Pure seed helpers for TransactionForm initial values.
 * No React — used by form and pre-R4 tests.
 */

import {
  nowLocalTimeHm,
  todayIsoLocal,
  type DateDisplayFormat,
} from '@/domain/dates';
import {
  formatBpAsPercent,
  minorToAmountInput,
  type AmountDisplayFormat,
} from '@/domain/money';
import { transactionPrimaryAmountMinor } from '@/domain/transactions';
import type { Transaction } from '@/storage/local';
import type { TransactionFormValues } from '@/ui/components/buildTransactionInput';
import { formatTransactionLinkLabel } from '@/ui/presentation/transactionLinkLabels';

export function primaryAccountId(tx: Transaction): string | null {
  if (tx.type === 'income') return tx.inflowAccountId;
  return tx.outflowAccountId;
}

export function amountFromTx(
  tx: Transaction,
  format: AmountDisplayFormat,
): string {
  let minor = 0;
  if (tx.type === 'income') minor = tx.incomeAmountMinor;
  else if (tx.type === 'expense') minor = tx.expenseAmountMinor;
  else minor = tx.transferAmountMinor;
  return minorToAmountInput(minor, format);
}

export function fromTransaction(
  tx: Transaction,
  format: AmountDisplayFormat,
  linkedOriginal?: Transaction | null,
  dateFormat?: DateDisplayFormat,
  currency?: string,
): TransactionFormValues {
  const cashbackPercent =
    tx.cashbackPercentBp == null
      ? ''
      : formatBpAsPercent(tx.cashbackPercentBp);
  const linkedTransactionLabel =
    tx.linkedTransactionId &&
    linkedOriginal &&
    dateFormat &&
    currency
      ? formatTransactionLinkLabel(
          {
            displayId: linkedOriginal.displayId,
            transactionDate: linkedOriginal.transactionDate,
            amountMinor: transactionPrimaryAmountMinor(linkedOriginal),
            remarks: linkedOriginal.remarks,
            type: linkedOriginal.type,
          },
          currency,
          format,
          dateFormat,
        )
      : null;
  return {
    type: tx.type,
    accountId: primaryAccountId(tx),
    transferToAccountId: tx.type === 'transfer' ? tx.inflowAccountId : null,
    categoryId: tx.categoryId,
    subcategoryId: tx.subcategoryId,
    amount: amountFromTx(tx, format),
    transactionDate: tx.transactionDate,
    transactionTime: tx.transactionTime,
    paymentModeId: tx.paymentModeId,
    payeeId: tx.payeeId,
    tagIds: [...tx.tagIds],
    remarks: tx.remarks ?? '',
    cashbackPercent,
    linkedTransactionId: tx.linkedTransactionId,
    linkedTransactionLabel,
    isReconciled: tx.isReconciled,
  };
}

export function emptyValues(defaultAccountId: string | null): TransactionFormValues {
  return {
    type: 'expense',
    accountId: defaultAccountId,
    transferToAccountId: null,
    categoryId: null,
    subcategoryId: null,
    amount: '',
    transactionDate: todayIsoLocal(),
    /** Default now so same-day ordering is meaningful; user can clear. */
    transactionTime: nowLocalTimeHm(),
    paymentModeId: null,
    payeeId: null,
    tagIds: [],
    remarks: '',
    cashbackPercent: '',
    linkedTransactionId: null,
    linkedTransactionLabel: null,
    isReconciled: false,
  };
}

/**
 * Initial form draft for add/edit/SMS/refund-link.
 * Pure — same rules TransactionForm uses in useState initializer.
 */
export function seedFormValues(
  initial: Transaction | null | undefined,
  defaultAccountId: string | null,
  linkedOriginal: Transaction | null | undefined,
  amountDisplayFormat: AmountDisplayFormat,
  dateDisplayFormat: DateDisplayFormat,
  currencySymbol: string,
  initialAmountBlank = false,
): TransactionFormValues {
  if (initial) {
    const values = fromTransaction(
      initial,
      amountDisplayFormat,
      linkedOriginal,
      dateDisplayFormat,
      currencySymbol,
    );
    if (initialAmountBlank) {
      return { ...values, amount: '' };
    }
    return values;
  }
  const base = emptyValues(defaultAccountId);
  if (!linkedOriginal) return base;
  return {
    ...base,
    type: 'expense',
    linkedTransactionId: linkedOriginal.id,
    linkedTransactionLabel: formatTransactionLinkLabel(
      {
        displayId: linkedOriginal.displayId,
        transactionDate: linkedOriginal.transactionDate,
        amountMinor: transactionPrimaryAmountMinor(linkedOriginal),
        remarks: linkedOriginal.remarks,
        type: linkedOriginal.type,
      },
      currencySymbol,
      amountDisplayFormat,
      dateDisplayFormat,
    ),
    accountId: linkedOriginal.outflowAccountId ?? defaultAccountId,
  };
}
