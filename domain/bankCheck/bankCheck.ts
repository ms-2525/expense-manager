/**
 * Bank check rules: one saved bank amount against the balance the account
 * already shows. Match, gap wording, and whether a day can be saved live here.
 * No SQLite and no React.
 */

import {
  formatIsoForDisplay,
  type DateDisplayFormat,
} from '@/domain/dates';
import {
  assertIntegerMinor,
  formatMoneyMinor,
  parseAmountToMinor,
  type AmountDisplayFormat,
} from '@/domain/money';

export type BankCheckKind = 'match' | 'gap';

export type BankCheckVerdict = {
  kind: BankCheckKind;
  /** Centered line. A match is exactly "Reconciled". */
  label: string;
  /** App balance minus the bank amount. Zero when they match. */
  gapMinor: number;
  appBalanceMinor: number;
  bankAmountMinor: number;
};

export function compareBankBalance(args: {
  appBalanceMinor: number;
  bankAmountMinor: number;
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
}): BankCheckVerdict {
  assertIntegerMinor(args.appBalanceMinor);
  assertIntegerMinor(args.bankAmountMinor);
  const gapMinor = args.appBalanceMinor - args.bankAmountMinor;
  if (gapMinor === 0) {
    return {
      kind: 'match',
      label: 'Reconciled',
      gapMinor: 0,
      appBalanceMinor: args.appBalanceMinor,
      bankAmountMinor: args.bankAmountMinor,
    };
  }
  const amount = formatMoneyMinor(
    Math.abs(gapMinor),
    args.currencySymbol,
    args.amountDisplayFormat,
  ).text;
  const label =
    gapMinor > 0 ? `App is ${amount} more` : `App is ${amount} less`;
  return {
    kind: 'gap',
    label,
    gapMinor,
    appBalanceMinor: args.appBalanceMinor,
    bankAmountMinor: args.bankAmountMinor,
  };
}

export function bankCheckStartsOnMessage(openingDateShown: string): string {
  return `This account starts on ${openingDateShown}.`;
}

export type BankCheckDateMark = {
  /** `same` is a small mark. `earlier` is the gold line under the bank date. */
  kind: 'same' | 'earlier';
  text: string;
};

/**
 * Which day the app figure on a bank-check card belongs to, as card words.
 * Same date when a transaction falls on the bank date, or when the bank date
 * is the opening date and nothing has been posted yet. Otherwise the latest
 * transaction on or before the bank date, or the opening date when there is
 * none.
 */
export function bankCheckDateMark(args: {
  checkDate: string;
  transactionDates: readonly string[];
  openingAsOfDate: string;
  dateDisplayFormat: DateDisplayFormat;
}): BankCheckDateMark {
  let latest: string | undefined;
  for (const date of args.transactionDates) {
    if (date <= args.checkDate && (latest === undefined || date > latest)) {
      latest = date;
    }
  }
  if (
    latest === args.checkDate ||
    (latest === undefined && args.openingAsOfDate === args.checkDate)
  ) {
    return { kind: 'same', text: 'Same date' };
  }
  const balanceDate = latest ?? args.openingAsOfDate;
  const shown = formatIsoForDisplay(
    balanceDate,
    args.dateDisplayFormat,
  );
  const source =
    latest === undefined ? 'the opening balance' : 'the last transaction';
  return {
    kind: 'earlier',
    text: `App balance is from ${shown}, ${source}`,
  };
}

export type BankCheckExistingFigure = {
  /** First line, before the signed amount. */
  lead: string;
  amountMinor: number;
  /** Second line. */
  updateLine: string;
};

export type BankCheckEditorModel = {
  saveDisabled: boolean;
  openingMessage: string | null;
  existingFigure: BankCheckExistingFigure | null;
  /** Parsed bank amount, so the field can use the same +/− colours as balances. */
  bankAmountMinor: number | null;
  previewLabel: string | null;
  previewKind: BankCheckKind | null;
};

export function bankCheckEditorModel(args: {
  checkDate: string;
  openingAsOfDate: string;
  amountText: string;
  savedAmountMinor: number | null;
  appBalanceMinor: number | null;
  currencySymbol: string;
  dateDisplayFormat: DateDisplayFormat;
  amountDisplayFormat: AmountDisplayFormat;
}): BankCheckEditorModel {
  const beforeOpening = args.checkDate < args.openingAsOfDate;
  const openingMessage = beforeOpening
    ? bankCheckStartsOnMessage(
        formatIsoForDisplay(args.openingAsOfDate, args.dateDisplayFormat, {
          withWeekday: false,
        }),
      )
    : null;

  let amountMinor: number | null = null;
  const trimmed = args.amountText.trim();
  if (trimmed) {
    try {
      amountMinor = parseAmountToMinor(trimmed, args.amountDisplayFormat);
    } catch {
      amountMinor = null;
    }
  }

  const existingFigure: BankCheckExistingFigure | null =
    args.savedAmountMinor == null
      ? null
      : {
          lead: 'This day already has a figure of',
          amountMinor: args.savedAmountMinor,
          updateLine: 'Save updates it.',
        };

  let previewLabel: string | null = null;
  let previewKind: BankCheckKind | null = null;
  if (amountMinor != null && args.appBalanceMinor != null) {
    const verdict = compareBankBalance({
      appBalanceMinor: args.appBalanceMinor,
      bankAmountMinor: amountMinor,
      currencySymbol: args.currencySymbol,
      amountDisplayFormat: args.amountDisplayFormat,
    });
    previewLabel = verdict.label;
    previewKind = verdict.kind;
  }

  return {
    saveDisabled:
      beforeOpening || amountMinor == null || args.appBalanceMinor == null,
    openingMessage,
    existingFigure,
    bankAmountMinor: amountMinor,
    previewLabel,
    previewKind,
  };
}
