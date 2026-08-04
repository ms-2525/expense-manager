import { closingBalanceMinorForMonth } from '@/ui/accounts/monthClosingBalance';

describe('closingBalanceMinorForMonth', () => {
  it('returns that month’s closing balance, not a later live balance', () => {
    const summaries = [
      { yearMonth: '2026-03', closingBalanceMinor: 50_000 },
      { yearMonth: '2026-02', closingBalanceMinor: 40_000 },
      { yearMonth: '2026-01', closingBalanceMinor: 30_000 },
    ];

    expect(closingBalanceMinorForMonth(summaries, '2026-01')).toBe(30_000);
    expect(closingBalanceMinorForMonth(summaries, '2026-02')).toBe(40_000);
    expect(closingBalanceMinorForMonth(summaries, '2026-01')).not.toBe(
      50_000,
    );
  });

  it('returns null when the month is missing', () => {
    expect(
      closingBalanceMinorForMonth(
        [{ yearMonth: '2026-02', closingBalanceMinor: 1 }],
        '2026-01',
      ),
    ).toBeNull();
  });
});
