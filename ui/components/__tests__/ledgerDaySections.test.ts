import { buildDaySections, buildGroupedDaySections } from '../ledgerDaySections';
import { emptyLedgerPeriodTotals, type LedgerPeriodTotals } from '@/domain/money';

type Line = {
  id: string;
  transactionDate: string;
  label: string;
};

function totals(partial: Partial<LedgerPeriodTotals> = {}): LedgerPeriodTotals {
  return { ...emptyLedgerPeriodTotals(), ...partial };
}

describe('buildDaySections', () => {
  it('groups newest-first lines into day sections preserving day order', () => {
    const lines: Line[] = [
      { id: '1', transactionDate: '2026-07-31', label: 'a' },
      { id: '2', transactionDate: '2026-07-31', label: 'b' },
      { id: '3', transactionDate: '2026-07-30', label: 'c' },
    ];
    const dayTotals = new Map<string, LedgerPeriodTotals>([
      ['2026-07-31', totals({ netMinor: -500, netCount: 2 })],
      ['2026-07-30', totals({ netMinor: 100, netCount: 1 })],
    ]);

    const sections = buildDaySections(lines, dayTotals, 'DD-MMM-YYYY');

    expect(sections.map((s) => s.dateIso)).toEqual([
      '2026-07-31',
      '2026-07-30',
    ]);
    expect(sections[0]?.data.map((d) => d.id)).toEqual(['1', '2']);
    expect(sections[1]?.data.map((d) => d.id)).toEqual(['3']);
    expect(sections[0]?.totals.netMinor).toBe(-500);
    expect(sections[1]?.totals.netCount).toBe(1);
    expect(sections[0]?.title).toContain('31');
    expect(sections[0]?.title).toMatch(/Fri|Thu|Wed|Tue|Mon|Sat|Sun/);
  });

  it('uses empty totals when a day is missing from the map', () => {
    const lines: Line[] = [
      { id: '1', transactionDate: '2026-07-01', label: 'x' },
    ];
    const sections = buildDaySections(lines, new Map(), 'DD-MMM-YYYY');
    expect(sections).toHaveLength(1);
    expect(sections[0]?.totals).toEqual(emptyLedgerPeriodTotals());
  });
});

describe('buildGroupedDaySections', () => {
  it('puts title + amount on the first day of each non-empty group', () => {
    const sections = buildGroupedDaySections(
      [
        {
          key: 'paid',
          title: 'Paid',
          totalMinor: 3_000_00,
          lines: [
            { id: 'p1', transactionDate: '2026-04-02' },
            { id: 'p2', transactionDate: '2026-03-20' },
          ],
        },
        {
          key: 'charges',
          title: 'Cycle charges',
          totalMinor: -7_000_00,
          lines: [{ id: 'c1', transactionDate: '2026-03-10' }],
        },
        {
          key: 'empty',
          title: 'Empty',
          totalMinor: 0,
          lines: [],
        },
      ],
      new Map(),
      'DD-MMM-YYYY',
    );

    expect(sections).toHaveLength(3);
    expect(sections[0]?.groupLabel).toBe('Paid');
    expect(sections[0]?.groupAmountMinor).toBe(3_000_00);
    expect(sections[1]?.groupLabel).toBeUndefined();
    expect(sections[1]?.groupAmountMinor).toBeUndefined();
    expect(sections[2]?.groupLabel).toBe('Cycle charges');
    expect(sections[2]?.groupAmountMinor).toBe(-7_000_00);
  });
});
