import {
  formatMoneyMinor,
  minorToAmountInput,
} from '@/domain/money';

import { formatIsoForDisplay } from '@/domain/dates';

import {
  bankCheckAmountDraft,
  bankCheckBalanceDate,
  bankCheckDateMark,
  bankCheckEditorDateSeed,
  bankCheckEditorModel,
  bankCheckKnownAppBalance,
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

describe('bankCheckKnownAppBalance', () => {
  const days = [
    { checkDate: '2026-08-10', appBalanceMinor: 90_000 },
    { checkDate: '2026-08-12', appBalanceMinor: -20_000 },
  ];

  it('returns the figure already loaded for that date', () => {
    expect(bankCheckKnownAppBalance(days, '2026-08-12')).toBe(-20_000);
  });

  it('returns null for a date that is not loaded yet', () => {
    expect(bankCheckKnownAppBalance(days, '2026-08-11')).toBeNull();
    expect(bankCheckKnownAppBalance([], '2026-08-10')).toBeNull();
  });
});

describe('bankCheckEditorDateSeed', () => {
  const days = [
    { checkDate: '2026-08-10', amountMinor: 40_000, appBalanceMinor: 90_000 },
  ];
  const balances = new Map([['2026-08-15', 70_000]]);

  it('fills the saved bank amount and that date’s app figure on first open', () => {
    expect(
      bankCheckEditorDateSeed({
        dateIso: '2026-08-10',
        days,
        balancesByDate: balances,
        amountDisplayFormat: 'indian',
      }),
    ).toEqual({
      amountText: minorToAmountInput(40_000, 'indian'),
      appBalanceMinor: 90_000,
    });
  });

  it('keeps a blank bank amount and shows the app figure for a new date', () => {
    expect(
      bankCheckEditorDateSeed({
        dateIso: '2026-08-15',
        days,
        balancesByDate: balances,
        amountDisplayFormat: 'indian',
      }),
    ).toEqual({ amountText: '', appBalanceMinor: 70_000 });
  });

  it('does not keep the previous date’s app figure', () => {
    expect(
      bankCheckEditorDateSeed({
        dateIso: '2026-08-20',
        days,
        balancesByDate: balances,
        amountDisplayFormat: 'indian',
      }).appBalanceMinor,
    ).toBeNull();
  });

  it('replaces a typed bank amount with the saved figure for the new date', () => {
    expect(
      bankCheckEditorDateSeed({
        dateIso: '2026-08-10',
        days,
        balancesByDate: balances,
        amountDisplayFormat: 'indian',
      }).amountText,
    ).toBe(minorToAmountInput(40_000, 'indian'));
  });

  it('clears the bank amount when the new date has no saved figure', () => {
    expect(
      bankCheckEditorDateSeed({
        dateIso: '2026-08-15',
        days,
        balancesByDate: balances,
        amountDisplayFormat: 'indian',
      }).amountText,
    ).toBe('');
  });
});

describe('bankCheckAmountDraft', () => {
  it('fills an untouched field with the saved amount', () => {
    expect(
      bankCheckAmountDraft({
        amountText: '',
        amountTouched: false,
        savedAmountMinor: 150_000,
        amountDisplayFormat: 'indian',
      }),
    ).toBe(minorToAmountInput(150_000, 'indian'));
  });

  it('keeps a typed amount when the day already has a figure', () => {
    expect(
      bankCheckAmountDraft({
        amountText: '10',
        amountTouched: true,
        savedAmountMinor: 150_000,
        amountDisplayFormat: 'indian',
      }),
    ).toBe('10');
  });

  it('leaves a blank add blank', () => {
    expect(
      bankCheckAmountDraft({
        amountText: '',
        amountTouched: false,
        savedAmountMinor: null,
        amountDisplayFormat: 'indian',
      }),
    ).toBe('');
  });
});

describe('bankCheckBalanceDate', () => {
  const openingAsOfDate = '2026-08-01';

  it('is the same day when a transaction falls on the bank date', () => {
    expect(
      bankCheckBalanceDate({
        checkDate: '2026-10-10',
        transactionDates: ['2026-10-01', '2026-10-10', '2026-10-20'],
        openingAsOfDate,
      }),
    ).toEqual({ relation: 'same' });
  });

  it('uses the latest transaction on or before a later bank date', () => {
    expect(
      bankCheckBalanceDate({
        checkDate: '2026-10-17',
        transactionDates: ['2026-10-01', '2026-10-10', '2026-10-20'],
        openingAsOfDate,
      }),
    ).toEqual({ relation: 'lastTransaction', balanceDate: '2026-10-10' });
  });

  it('is the same day when the bank date is the opening date and nothing is posted', () => {
    expect(
      bankCheckBalanceDate({
        checkDate: openingAsOfDate,
        transactionDates: [],
        openingAsOfDate,
      }),
    ).toEqual({ relation: 'same' });
  });

  it('uses the opening date when nothing is posted on or before the bank date', () => {
    expect(
      bankCheckBalanceDate({
        checkDate: '2026-10-17',
        transactionDates: ['2026-10-20'],
        openingAsOfDate,
      }),
    ).toEqual({ relation: 'opening', balanceDate: openingAsOfDate });
  });
});

describe('bankCheckDateMark', () => {
  it('names a same-day balance with a short mark', () => {
    expect(
      bankCheckDateMark({ relation: 'same' }, 'DD-MM-YYYY'),
    ).toEqual({ kind: 'same', text: 'Same date' });
  });

  it('names the last transaction in the gold line', () => {
    const shown = formatIsoForDisplay('2026-10-10', 'DD-MM-YYYY');
    expect(
      bankCheckDateMark(
        { relation: 'lastTransaction', balanceDate: '2026-10-10' },
        'DD-MM-YYYY',
      ),
    ).toEqual({
      kind: 'earlier',
      text: `App balance is from ${shown}, the last transaction`,
    });
  });

  it('names the opening balance when no transaction is on or before the bank date', () => {
    const shown = formatIsoForDisplay('2026-08-01', 'DD-MM-YYYY');
    expect(
      bankCheckDateMark(
        { relation: 'opening', balanceDate: '2026-08-01' },
        'DD-MM-YYYY',
      ),
    ).toEqual({
      kind: 'earlier',
      text: `App balance is from ${shown}, the opening balance`,
    });
  });
});
