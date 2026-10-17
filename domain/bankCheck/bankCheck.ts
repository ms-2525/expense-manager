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
  minorToAmountInput,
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

/**
 * Which day the app figure on a bank-check card belongs to.
 * Same day when a transaction falls on the bank date, or when the bank date
 * is the opening date and nothing has been posted yet. Otherwise the latest
 * transaction on or before the bank date, or the opening date when there is
 * none.
 */
export type BankCheckBalanceDate =
  | { relation: 'same' }
  | { relation: 'lastTransaction'; balanceDate: string }
  | { relation: 'opening'; balanceDate: string };

export function bankCheckBalanceDate(args: {
  checkDate: string;
  transactionDates: readonly string[];
  openingAsOfDate: string;
}): BankCheckBalanceDate {
  let latest: string | undefined;
  for (const date of args.transactionDates) {
    if (date <= args.checkDate && (latest === undefined || date > latest)) {
      latest = date;
    }
  }
  if (latest === args.checkDate) return { relation: 'same' };
  if (latest !== undefined) {
    return { relation: 'lastTransaction', balanceDate: latest };
  }
  if (args.openingAsOfDate === args.checkDate) return { relation: 'same' };
  return { relation: 'opening', balanceDate: args.openingAsOfDate };
}

export type BankCheckDateMark = {
  /** `same` is a small mark. `earlier` is the gold line under the bank date. */
  kind: 'same' | 'earlier';
  text: string;
};

/** Words for the date mark. The card does not build this sentence. */
export function bankCheckDateMark(
  balanceDate: BankCheckBalanceDate,
  dateDisplayFormat: DateDisplayFormat,
): BankCheckDateMark {
  if (balanceDate.relation === 'same') {
    return { kind: 'same', text: 'Same date' };
  }
  const shown = formatIsoForDisplay(
    balanceDate.balanceDate,
    dateDisplayFormat,
  );
  const source =
    balanceDate.relation === 'lastTransaction'
      ? 'the last transaction'
      : 'the opening balance';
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

/** Two centered lines when this date already has a saved figure. */
export function bankCheckExistingFigure(
  amountMinor: number,
): BankCheckExistingFigure {
  return {
    lead: 'This day already has a figure of',
    amountMinor,
    updateLine: 'Save updates it.',
  };
}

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

  const existingFigure =
    args.savedAmountMinor == null
      ? null
      : bankCheckExistingFigure(args.savedAmountMinor);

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

/**
 * App figure already loaded for this date.
 * Unknown dates return null so the popup does not keep another day's amount.
 */
export function bankCheckKnownAppBalance(
  days: readonly { checkDate: string; appBalanceMinor: number }[],
  dateIso: string,
): number | null {
  const day = days.find((row) => row.checkDate === dateIso);
  return day ? day.appBalanceMinor : null;
}

/**
 * What Add / a date change puts in the popup.
 * The bank amount becomes that date's saved figure, or blank when the date
 * has none. A typed figure does not carry over. The App figure is the
 * balance already known for that date, never another day's.
 */
export function bankCheckEditorDateSeed(args: {
  dateIso: string;
  days: readonly {
    checkDate: string;
    amountMinor: number;
    appBalanceMinor: number;
  }[];
  balancesByDate: ReadonlyMap<string, number>;
  amountDisplayFormat: AmountDisplayFormat;
}): { amountText: string; appBalanceMinor: number | null } {
  const saved =
    args.days.find((day) => day.checkDate === args.dateIso) ?? null;
  return {
    amountText:
      saved == null
        ? ''
        : minorToAmountInput(saved.amountMinor, args.amountDisplayFormat),
    appBalanceMinor:
      args.balancesByDate.get(args.dateIso) ??
      bankCheckKnownAppBalance(args.days, args.dateIso),
  };
}

/** Untouched add/edit keeps the saved figure in the amount field. */
export function bankCheckAmountDraft(args: {
  amountText: string;
  amountTouched: boolean;
  savedAmountMinor: number | null;
  amountDisplayFormat: AmountDisplayFormat;
}): string {
  if (args.amountTouched || args.savedAmountMinor == null) {
    return args.amountText;
  }
  return minorToAmountInput(args.savedAmountMinor, args.amountDisplayFormat);
}
