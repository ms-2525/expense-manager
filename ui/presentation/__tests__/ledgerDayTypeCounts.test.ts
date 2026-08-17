import { emptyLedgerPeriodTotals } from '@/domain/money';

import {
  ledgerDayTypeCountSegments,
  ledgerDayTypeCountSpokenLabel,
} from '../ledgerDayTypeCounts';

describe('ledgerDayTypeCountSegments', () => {
  it('shows only the present type when a day is a single expense', () => {
    expect(
      ledgerDayTypeCountSegments({
        ...emptyLedgerPeriodTotals(),
        expenseCount: 1,
        netCount: 1,
      }),
    ).toEqual([{ key: 'expense', label: 'Exp', count: 1 }]);
  });

  it('keeps Inv / Inc / Trf labels and drops zeros', () => {
    expect(
      ledgerDayTypeCountSegments({
        ...emptyLedgerPeriodTotals(),
        investmentCount: 2,
        incomeCount: 1,
        netCount: 3,
      }),
    ).toEqual([
      { key: 'investment', label: 'Inv', count: 2 },
      { key: 'income', label: 'Inc', count: 1 },
      { key: 'total', label: '', count: 3 },
    ]);
  });

  it('lists all four types plus a day total when mixed', () => {
    expect(
      ledgerDayTypeCountSegments({
        ...emptyLedgerPeriodTotals(),
        expenseCount: 5,
        investmentCount: 2,
        incomeCount: 1,
        transferCount: 3,
        netCount: 11,
      }),
    ).toEqual([
      { key: 'expense', label: 'Exp', count: 5 },
      { key: 'investment', label: 'Inv', count: 2 },
      { key: 'income', label: 'Inc', count: 1 },
      { key: 'transfer', label: 'Trf', count: 3 },
      { key: 'total', label: '', count: 11 },
    ]);
  });

  it('falls back to the day total when every type is zero', () => {
    expect(ledgerDayTypeCountSegments(emptyLedgerPeriodTotals())).toEqual([
      { key: 'total', label: '', count: 0 },
    ]);
  });
});

describe('ledgerDayTypeCountSpokenLabel', () => {
  it('says “1 expense” for a single-type day', () => {
    expect(
      ledgerDayTypeCountSpokenLabel([
        { key: 'expense', label: 'Exp', count: 1 },
      ]),
    ).toBe('1 expense');
  });

  it('lists types then the day total on a mixed day', () => {
    expect(
      ledgerDayTypeCountSpokenLabel([
        { key: 'investment', label: 'Inv', count: 2 },
        { key: 'income', label: 'Inc', count: 1 },
        { key: 'total', label: '', count: 3 },
      ]),
    ).toBe('2 investments, 1 income, 3 items');
  });

  it('says “0 items” when the day is empty', () => {
    expect(
      ledgerDayTypeCountSpokenLabel([{ key: 'total', label: '', count: 0 }]),
    ).toBe('0 items');
  });
});
