/**
 * Split cap period UI: months (1–12 preset) × anchor (statement / calendar / FY).
 * Maps to stored `CashbackCapPeriodKind` enum — no schema change.
 */

import type { CashbackCapPeriodKind } from './types';

export type CashbackCapPeriodAnchor = 'statement' | 'calendar' | 'fy';

export const CASHBACK_CAP_PERIOD_ANCHORS: readonly CashbackCapPeriodAnchor[] = [
  'statement',
  'calendar',
  'fy',
] as const;

const ANCHOR_LABELS: Record<CashbackCapPeriodAnchor, string> = {
  statement: 'Statement cycle',
  calendar: 'Calendar',
  fy: 'Financial year (FY)',
};

/** Months that encode to a stored period kind for each anchor. */
const VALID_MONTHS: Record<CashbackCapPeriodAnchor, readonly number[]> = {
  statement: [1, 3, 6, 12],
  calendar: [1, 3, 6, 12],
  fy: [3, 6],
};

const ENCODE: Record<
  CashbackCapPeriodAnchor,
  Partial<Record<number, CashbackCapPeriodKind>>
> = {
  statement: {
    1: 'statement_month',
    3: 'statement_quarter',
    6: 'statement_half',
    12: 'statement_year',
  },
  calendar: {
    1: 'calendar_month',
    3: 'calendar_quarter',
    6: 'calendar_half',
    12: 'calendar_year',
  },
  fy: {
    3: 'fy_quarter',
    6: 'fy_half',
  },
};

const DECODE: Record<
  CashbackCapPeriodKind,
  { anchor: CashbackCapPeriodAnchor; months: number }
> = {
  statement_month: { anchor: 'statement', months: 1 },
  statement_quarter: { anchor: 'statement', months: 3 },
  statement_half: { anchor: 'statement', months: 6 },
  statement_year: { anchor: 'statement', months: 12 },
  calendar_month: { anchor: 'calendar', months: 1 },
  calendar_quarter: { anchor: 'calendar', months: 3 },
  calendar_half: { anchor: 'calendar', months: 6 },
  calendar_year: { anchor: 'calendar', months: 12 },
  fy_quarter: { anchor: 'fy', months: 3 },
  fy_half: { anchor: 'fy', months: 6 },
};

export function formatCashbackCapPeriodAnchor(
  anchor: CashbackCapPeriodAnchor,
): string {
  return ANCHOR_LABELS[anchor];
}

export function cashbackCapPeriodAnchorOptions(): {
  value: CashbackCapPeriodAnchor;
  label: string;
}[] {
  return CASHBACK_CAP_PERIOD_ANCHORS.map((value) => ({
    value,
    label: ANCHOR_LABELS[value],
  }));
}

export function validCashbackCapPeriodMonths(
  anchor: CashbackCapPeriodAnchor,
): readonly number[] {
  return VALID_MONTHS[anchor];
}

export function snapCashbackCapPeriodMonths(
  anchor: CashbackCapPeriodAnchor,
  months: number,
): number {
  const allowed = validCashbackCapPeriodMonths(anchor);
  if (allowed.includes(months)) return months;
  return allowed[0] ?? 1;
}

export function encodeCashbackCapPeriodKind(
  anchor: CashbackCapPeriodAnchor,
  months: number,
): CashbackCapPeriodKind | null {
  return ENCODE[anchor][months] ?? null;
}

export function decodeCashbackCapPeriodKind(
  kind: CashbackCapPeriodKind,
): { anchor: CashbackCapPeriodAnchor; months: number } {
  return DECODE[kind];
}

const MONTH_LABELS: Partial<Record<number, string>> = {
  1: '1 · Month',
  3: '3 · Quarter',
  6: '6 · Half-year',
  12: '12 · Year',
};

export function cashbackCapPeriodMonthOptions(
  anchor: CashbackCapPeriodAnchor,
): { value: string; label: string }[] {
  return validCashbackCapPeriodMonths(anchor).map((m) => ({
    value: String(m),
    label: MONTH_LABELS[m] ?? String(m),
  }));
}

export function formatCashbackCapPeriodParts(
  anchor: CashbackCapPeriodAnchor,
  months: number,
): string {
  const anchorLabel = ANCHOR_LABELS[anchor];
  const unit = months === 1 ? 'month' : 'months';
  return `${anchorLabel} · ${months} ${unit}`;
}

/** Stored enum → list/editor label with anchor + month count. */
export function formatCashbackCapPeriodKindLabel(
  kind: CashbackCapPeriodKind,
): string {
  const { anchor, months } = decodeCashbackCapPeriodKind(kind);
  return formatCashbackCapPeriodParts(anchor, months);
}
