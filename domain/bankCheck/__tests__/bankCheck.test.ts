import { formatMoneyMinor } from '@/domain/money';

import { formatIsoForDisplay } from '@/domain/dates';

import {
  bankCheckDateMark,
  bankCheckEditorModel,
  compareBankBalance,
} from '../bankCheck';

const INR = { currencySymbol: '₹', amountDisplayFormat: 'indian' as const };

describe('compareBankBalance', () => {
  it.each([
    [0, 0, 'match', 'Reconciled'],
    [10_000, 10_000, 'match', 'Reconciled'],
    [-50_000, -50_000, 'match', 'Reconciled'],
    [1, 0, 'gap', 'App is ₹0.01 more'],
    [0, 1, 'gap', 'App is ₹0.01 less'],
    [10_000, 10_050, 'gap', 'App is ₹0.50 less'],
    [0, 100, 'gap', 'App is ₹1.00 less'],
    [100, 0, 'gap', 'App is ₹1.00 more'],
    [-60_000, -50_000, 'gap', 'App is ₹100.00 less'],
    [-50_000, -60_000, 'gap', 'App is ₹100.00 more'],
  ] as const)(
    'app %s vs bank %s is %s',
    (app, bank, kind, label) => {
      const verdict = compareBankBalance({
        appBalanceMinor: app,
        bankAmountMinor: bank,
        ...INR,
      });
      expect(verdict.kind).toBe(kind);
      expect(verdict.label).toBe(label);
      expect(verdict.gapMinor).toBe(app - bank);
      expect(verdict.label).not.toContain('Reconciled off');
    },
  );

  it('wraps a large gap with the same amount formatter the rest of the app uses', () => {
    const gap = 9_000_000_000;
    const amount = formatMoneyMinor(gap, '₹', 'indian').text;
    const verdict = compareBankBalance({
      appBalanceMinor: gap,
      bankAmountMinor: 0,
      ...INR,
    });
    expect(verdict.label).toBe(`App is ${amount} more`);
  });

  it('rejects a fractional paise amount', () => {
    expect(() =>
      compareBankBalance({
        appBalanceMinor: 1.5,
        bankAmountMinor: 0,
        ...INR,
      }),
    ).toThrow(/integer minor/);
  });

  it('rejects an amount outside the safe integer range', () => {
    expect(() =>
      compareBankBalance({
        appBalanceMinor: Number.MAX_SAFE_INTEGER + 1,
        bankAmountMinor: 0,
        ...INR,
      }),
    ).toThrow(/safe integer/);
  });
});

describe('bankCheckEditorModel', () => {
  const base = {
    openingAsOfDate: '2026-08-01',
    currencySymbol: '₹',
    dateDisplayFormat: 'DD-MM-YYYY' as const,
    amountDisplayFormat: 'indian' as const,
    savedAmountMinor: null,
    appBalanceMinor: 40_000,
  };

  it('refuses a date before opening and says when the account starts', () => {
    const model = bankCheckEditorModel({
      ...base,
      checkDate: '2026-07-31',
      amountText: '100.00',
    });
    expect(model.saveDisabled).toBe(true);
    expect(model.openingMessage).toBe('This account starts on 01-08-2026.');
  });

  it('allows the opening day itself', () => {
    const model = bankCheckEditorModel({
      ...base,
      checkDate: '2026-08-01',
      amountText: '400.00',
      appBalanceMinor: 40_000,
    });
    expect(model.saveDisabled).toBe(false);
    expect(model.openingMessage).toBeNull();
    expect(model.previewLabel).toBe('Reconciled');
  });

  it.each(['', '   ', '-', '.'])(
    'disables save when the amount is %j',
    (amountText) => {
      const model = bankCheckEditorModel({
        ...base,
        checkDate: '2026-08-01',
        amountText,
      });
      expect(model.saveDisabled).toBe(true);
      expect(model.previewLabel).toBeNull();
    },
  );

  it('disables save until the app balance is known', () => {
    const model = bankCheckEditorModel({
      ...base,
      checkDate: '2026-08-15',
      amountText: '10.00',
      appBalanceMinor: null,
    });
    expect(model.saveDisabled).toBe(true);
    expect(model.previewLabel).toBeNull();
  });

  it('quotes the saved figure and previews the same words as the card', () => {
    const saved = -50_000;
    const model = bankCheckEditorModel({
      ...base,
      checkDate: '2026-08-15',
      amountText: '400.00',
      savedAmountMinor: saved,
      appBalanceMinor: -60_000,
    });
    expect(model.existingFigure).toEqual({
      lead: 'This day already has a figure of',
      amountMinor: saved,
      updateLine: 'Save updates it.',
    });
    expect(model.bankAmountMinor).toBe(40_000);
    expect(model.previewLabel).toBe(
      compareBankBalance({
        appBalanceMinor: -60_000,
        bankAmountMinor: 40_000,
        ...INR,
      }).label,
    );
    expect(model.previewKind).toBe('gap');
    expect(model.saveDisabled).toBe(false);
  });

  it('hides the saved-figure line when the day is empty', () => {
    const model = bankCheckEditorModel({
      ...base,
      checkDate: '2026-08-15',
      amountText: '0',
      savedAmountMinor: null,
      appBalanceMinor: 0,
    });
    expect(model.existingFigure).toBeNull();
    expect(model.bankAmountMinor).toBe(0);
    expect(model.previewLabel).toBe('Reconciled');
  });
});

describe('bankCheckDateMark', () => {
  const openingAsOfDate = '2026-08-01';
  const base = {
    openingAsOfDate,
    dateDisplayFormat: 'DD-MM-YYYY' as const,
  };

  it('is the same day when a transaction falls on the bank date', () => {
    expect(
      bankCheckDateMark({
        ...base,
        checkDate: '2026-10-10',
        transactionDates: ['2026-10-01', '2026-10-10', '2026-10-20'],
      }),
    ).toEqual({ kind: 'same', text: 'Same date' });
  });

  it('names the last transaction in the gold line', () => {
    const shown = formatIsoForDisplay('2026-10-10', 'DD-MM-YYYY');
    expect(
      bankCheckDateMark({
        ...base,
        checkDate: '2026-10-17',
        transactionDates: ['2026-10-01', '2026-10-10', '2026-10-20'],
      }),
    ).toEqual({
      kind: 'earlier',
      text: `App balance is from ${shown}, the last transaction`,
    });
  });

  it('is the same day when the bank date is the opening date and nothing is posted', () => {
    expect(
      bankCheckDateMark({
        ...base,
        checkDate: openingAsOfDate,
        transactionDates: [],
      }),
    ).toEqual({ kind: 'same', text: 'Same date' });
  });

  it('names the opening balance when no transaction is on or before the bank date', () => {
    const shown = formatIsoForDisplay('2026-08-01', 'DD-MM-YYYY');
    expect(
      bankCheckDateMark({
        ...base,
        checkDate: '2026-10-17',
        transactionDates: ['2026-10-20'],
      }),
    ).toEqual({
      kind: 'earlier',
      text: `App balance is from ${shown}, the opening balance`,
    });
  });
});
