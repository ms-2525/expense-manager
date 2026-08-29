import type { LedgerPeriodTotals } from '@/domain/money';

import {
  clearGlobalRecentPaintCache,
  readGlobalRecentPaintCache,
  writeGlobalRecentPaintCache,
} from '../globalRecentPaintCache';

const fullDay: LedgerPeriodTotals = {
  expenseMinor: -50000,
  investmentMinor: 0,
  incomeMinor: 0,
  transferMinor: 0,
  netMinor: -50000,
  expenseCount: 60,
  investmentCount: 0,
  incomeCount: 0,
  transferCount: 0,
  netCount: 60,
};

describe('GlobalRecentPaintCache day totals', () => {
  beforeEach(() => {
    clearGlobalRecentPaintCache();
  });

  afterAll(() => {
    clearGlobalRecentPaintCache();
  });

  it('round-trips last-good full-day totals on the existing cache', () => {
    const dayTotals = new Map<string, LedgerPeriodTotals>([
      ['2026-08-10', fullDay],
    ]);

    writeGlobalRecentPaintCache('u1', {
      rows: [],
      limit: 50,
      hasMore: true,
      currencySymbol: '₹',
      dateDisplayFormat: 'DD-MM-YYYY',
      amountDisplayFormat: 'indian',
      dayTotals,
    });

    const paint = readGlobalRecentPaintCache('u1');
    expect(paint?.dayTotals).toBe(dayTotals);
    expect(paint?.dayTotals?.get('2026-08-10')?.netMinor).toBe(-50000);
    expect(paint?.dayTotals?.get('2026-08-10')?.netCount).toBe(60);
  });

  it('read without dayTotals stays missing so first visit can wait for SQLite', () => {
    writeGlobalRecentPaintCache('u1', {
      rows: [],
      limit: 50,
      hasMore: false,
      currencySymbol: '₹',
      dateDisplayFormat: 'DD-MM-YYYY',
      amountDisplayFormat: 'indian',
    });

    expect(readGlobalRecentPaintCache('u1')?.dayTotals).toBeUndefined();
  });
});
