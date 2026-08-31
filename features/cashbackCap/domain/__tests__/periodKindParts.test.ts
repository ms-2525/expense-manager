import {
  decodeCashbackCapPeriodKind,
  encodeCashbackCapPeriodKind,
  formatCashbackCapPeriodKindLabel,
  formatCashbackCapPeriodParts,
  snapCashbackCapPeriodMonths,
  validCashbackCapPeriodMonths,
} from '../periodKindParts';

describe('cashback cap period kind parts', () => {
  it('round-trips every stored period kind', () => {
    const kinds = [
      'statement_month',
      'statement_quarter',
      'calendar_half',
      'fy_quarter',
    ] as const;
    for (const kind of kinds) {
      const parts = decodeCashbackCapPeriodKind(kind);
      expect(encodeCashbackCapPeriodKind(parts.anchor, parts.months)).toBe(
        kind,
      );
    }
  });

  it('FY allows 3 and 6 months only', () => {
    expect(validCashbackCapPeriodMonths('fy')).toEqual([3, 6]);
    expect(encodeCashbackCapPeriodKind('fy', 1)).toBeNull();
    expect(encodeCashbackCapPeriodKind('fy', 12)).toBeNull();
  });

  it('snaps invalid months to the first allowed value for the anchor', () => {
    expect(snapCashbackCapPeriodMonths('fy', 12)).toBe(3);
    expect(snapCashbackCapPeriodMonths('calendar', 5)).toBe(1);
  });

  it('formats anchor + month count for list labels', () => {
    expect(formatCashbackCapPeriodParts('statement', 1)).toBe(
      'Statement cycle · 1 month',
    );
    expect(formatCashbackCapPeriodParts('statement', 3)).toBe(
      'Statement cycle · 3 months',
    );
    expect(formatCashbackCapPeriodParts('calendar', 12)).toBe(
      'Calendar · 12 months',
    );
    expect(formatCashbackCapPeriodKindLabel('fy_half')).toBe(
      'Financial year (FY) · 6 months',
    );
  });
});
