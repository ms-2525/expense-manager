/**
 * Catch-up + Excel import day-header type counts.
 * Labels match month-hub Exp / Inv / Inc / Trf. Zero types are omitted
 * so a single expense does not read as "E 1 Inv 0 I 0 T 0 · 1".
 */

import type { LedgerPeriodTotals } from '@/domain/money';

export type LedgerDayTypeCountKey =
  | 'expense'
  | 'investment'
  | 'income'
  | 'transfer'
  | 'total';

export type LedgerDayTypeCountSegment = {
  key: LedgerDayTypeCountKey;
  /** Empty on the trailing day total. */
  label: string;
  count: number;
};

type TypeCountBucket = Exclude<LedgerDayTypeCountKey, 'total'>;

const TYPE_COUNT_BUCKETS: {
  key: TypeCountBucket;
  label: string;
  field: keyof Pick<
    LedgerPeriodTotals,
    'expenseCount' | 'investmentCount' | 'incomeCount' | 'transferCount'
  >;
}[] = [
  { key: 'expense', label: 'Exp', field: 'expenseCount' },
  { key: 'investment', label: 'Inv', field: 'investmentCount' },
  { key: 'income', label: 'Inc', field: 'incomeCount' },
  { key: 'transfer', label: 'Trf', field: 'transferCount' },
];

const TYPE_SPOKEN: Record<TypeCountBucket, [one: string, many: string]> = {
  expense: ['expense', 'expenses'],
  investment: ['investment', 'investments'],
  income: ['income', 'income'],
  transfer: ['transfer', 'transfers'],
};

export function ledgerDayTypeCountSegments(
  totals: Pick<
    LedgerPeriodTotals,
    | 'expenseCount'
    | 'investmentCount'
    | 'incomeCount'
    | 'transferCount'
    | 'netCount'
  >,
): LedgerDayTypeCountSegment[] {
  const present = TYPE_COUNT_BUCKETS.flatMap((bucket) => {
    const count = totals[bucket.field];
    return count > 0
      ? [{ key: bucket.key, label: bucket.label, count }]
      : [];
  });

  if (present.length === 0) {
    return [{ key: 'total', label: '', count: totals.netCount }];
  }
  if (present.length === 1) {
    return present;
  }
  return [
    ...present,
    { key: 'total', label: '', count: totals.netCount },
  ];
}

export function ledgerDayTypeCountSpokenLabel(
  segments: LedgerDayTypeCountSegment[],
): string {
  const types = segments.filter(
    (segment): segment is LedgerDayTypeCountSegment & { key: TypeCountBucket } =>
      segment.key !== 'total',
  );
  if (types.length === 0) {
    const count = segments[0]?.count ?? 0;
    return count === 1 ? '1 item' : `${count} items`;
  }
  const parts = types.map((segment) => {
    const [one, many] = TYPE_SPOKEN[segment.key];
    return `${segment.count} ${segment.count === 1 ? one : many}`;
  });
  if (types.length === 1) {
    return parts[0]!;
  }
  const total = segments.find((segment) => segment.key === 'total')?.count;
  if (total == null) {
    return parts.join(', ');
  }
  return `${parts.join(', ')}, ${total} items`;
}
