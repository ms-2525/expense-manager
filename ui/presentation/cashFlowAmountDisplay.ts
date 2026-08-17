/**
 * Period-flow + stock-balance amount text + polarity colour — Home widget,
 * account cards, account month hub, day-header Net, ledger chrome.
 * SSOT for signed (+/− green/red) vs unsigned transfer volume display.
 */

import {
  formatMoneyMinor,
  formatSignedMoneyMinor,
  type AmountDisplayFormat,
} from '@/domain/money';
import { colors, moneyFlow } from '@/ui/theme/tokens';

import {
  moneyColor,
  moneyColorRoleForSigned,
} from './moneyColor';

export type PeriodFlowBucket = 'expense' | 'investment' | 'income' | 'transfer';

/** Label colour for Exp / Inv / Inc / Trf — amount keeps signed cash-flow colour. */
export function periodFlowLabelColor(bucket: PeriodFlowBucket): string {
  switch (bucket) {
    case 'expense':
      return moneyFlow.expense.solid;
    case 'investment':
      return colors.accentOrange;
    case 'income':
      return moneyFlow.income.solid;
    case 'transfer':
      return moneyFlow.transfer.solid;
  }
}

export type CashFlowAmountDisplay = {
  text: string;
  color: string;
};

/** Exp / Inv / Inc / account-scoped transfer — signed amount + polarity colour. */
export function signedCashFlowAmountDisplay(
  minor: number,
  currencySymbol: string,
  amountDisplayFormat: AmountDisplayFormat,
): CashFlowAmountDisplay {
  const formatted = formatSignedMoneyMinor(
    minor,
    currencySymbol,
    amountDisplayFormat,
  );
  return {
    text: formatted.text,
    color: moneyColor(moneyColorRoleForSigned(formatted.minor)),
  };
}

/**
 * Stock balance (opening / current / closing / Home Balance·Outstanding·Net).
 * Same +/− + polarity as the ledger header — do not use unsigned
 * `formatMoneyMinor` on these surfaces.
 */
export function stockBalanceAmountDisplay(
  minor: number,
  currencySymbol: string,
  amountDisplayFormat: AmountDisplayFormat,
): CashFlowAmountDisplay {
  return signedCashFlowAmountDisplay(
    minor,
    currencySymbol,
    amountDisplayFormat,
  );
}

/** Portfolio transfer volume — unsigned amount, transfer brand colour. */
export function transferVolumeAmountDisplay(
  volumeMinor: number,
  currencySymbol: string,
  amountDisplayFormat: AmountDisplayFormat,
): CashFlowAmountDisplay {
  const formatted = formatMoneyMinor(
    volumeMinor,
    currencySymbol,
    amountDisplayFormat,
  );
  return {
    text: formatted.text,
    color: moneyFlow.transfer.solid,
  };
}

/** Home widget line: `amt (count)` with bucket-specific display rules. */
export function homePeriodFlowLineDisplay(
  minor: number,
  count: number,
  bucket: PeriodFlowBucket,
  currencySymbol: string,
  amountDisplayFormat: AmountDisplayFormat,
): CashFlowAmountDisplay {
  const amount =
    bucket === 'transfer'
      ? transferVolumeAmountDisplay(
          minor,
          currencySymbol,
          amountDisplayFormat,
        )
      : signedCashFlowAmountDisplay(
          minor,
          currencySymbol,
          amountDisplayFormat,
        );
  return {
    text: `${amount.text} (${count})`,
    color: amount.color,
  };
}

/**
 * Account-scoped period cell (month hub Exp / Inv / Inc / Trf / Net).
 * Always signed +/− — transfer is this account’s delta, not portfolio volume.
 */
export function ledgerPeriodFlowLineDisplay(
  minor: number,
  count: number,
  currencySymbol: string,
  amountDisplayFormat: AmountDisplayFormat,
): CashFlowAmountDisplay {
  const amount = signedCashFlowAmountDisplay(
    minor,
    currencySymbol,
    amountDisplayFormat,
  );
  return {
    text: `${amount.text} (${count})`,
    color: amount.color,
  };
}

/**
 * Day-header Net pill copy — same signed `amt (count)` as month-hub Net.
 * Example: `Net +₹250.00 (1)`.
 */
export function ledgerDayHeaderNetDisplay(
  netMinor: number,
  netCount: number,
  currencySymbol: string,
  amountDisplayFormat: AmountDisplayFormat,
): CashFlowAmountDisplay {
  const line = ledgerPeriodFlowLineDisplay(
    netMinor,
    netCount,
    currencySymbol,
    amountDisplayFormat,
  );
  return {
    text: `Net ${line.text}`,
    color: line.color,
  };
}
