import {
  emptyLedgerPeriodTotals,
  summarizeLedgerLines,
  totalsByIsoDate,
  totalsByYearMonth,
  yearMonthFromIsoDate,
} from '../ledgerPeriodStats';

describe('ledgerPeriodStats', () => {
  it('sums signed deltas by type and net', () => {
    const t = summarizeLedgerLines([
      { type: 'income', deltaMinor: 10_000 },
      { type: 'expense', deltaMinor: -3_000 },
      { type: 'transfer', deltaMinor: -5_000 },
      { type: 'expense', deltaMinor: 500 }, // refund / signed
    ]);
    expect(t.incomeMinor).toBe(10_000);
    expect(t.incomeCount).toBe(1);
    expect(t.expenseMinor).toBe(-2_500);
    expect(t.expenseCount).toBe(2);
    expect(t.transferMinor).toBe(-5_000);
    expect(t.transferCount).toBe(1);
    expect(t.netMinor).toBe(2_500);
    expect(t.netCount).toBe(4);
  });

  it('empty is zeros', () => {
    expect(emptyLedgerPeriodTotals()).toEqual({
      expenseMinor: 0,
      incomeMinor: 0,
      transferMinor: 0,
      netMinor: 0,
      expenseCount: 0,
      incomeCount: 0,
      transferCount: 0,
      netCount: 0,
    });
  });

  it('yearMonthFromIsoDate', () => {
    expect(yearMonthFromIsoDate('2026-07-22')).toBe('2026-07');
  });

  it('totalsByIsoDate groups full days', () => {
    const map = totalsByIsoDate([
      { transactionDate: '2026-07-22', type: 'expense', deltaMinor: -100 },
      { transactionDate: '2026-07-22', type: 'income', deltaMinor: 500 },
      { transactionDate: '2026-07-21', type: 'transfer', deltaMinor: -50 },
    ]);
    expect(map.get('2026-07-22')?.netMinor).toBe(400);
    expect(map.get('2026-07-22')?.netCount).toBe(2);
    expect(map.get('2026-07-21')?.transferMinor).toBe(-50);
  });

  it('totalsByYearMonth groups months', () => {
    const map = totalsByYearMonth([
      { transactionDate: '2026-07-01', type: 'income', deltaMinor: 100 },
      { transactionDate: '2026-07-31', type: 'expense', deltaMinor: -40 },
      { transactionDate: '2026-06-15', type: 'expense', deltaMinor: -10 },
    ]);
    expect(map.get('2026-07')?.netMinor).toBe(60);
    expect(map.get('2026-07')?.netCount).toBe(2);
    expect(map.get('2026-06')?.expenseCount).toBe(1);
  });
});
