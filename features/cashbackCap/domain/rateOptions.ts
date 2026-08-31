/**
 * Cashback % chips for cap rules — same scope rules as transaction form /
 * CashbackRatesApply (`filterMastersForScope`).
 */

import {
  filterMastersForScope,
  type MasterScope,
} from '@/domain/masters';

export type CashbackCapRateOption = {
  id: string;
  accountId: string | null;
  percentBp: number;
};

/** Account-wise → that card's rates only; Global → shared null-account rows. */
export function cashbackCapRateOptionsForAccount(
  rates: readonly CashbackCapRateOption[],
  scope: MasterScope,
  accountId: string,
): CashbackCapRateOption[] {
  const scoped = filterMastersForScope([...rates], scope, accountId);
  const seen = new Set<number>();
  const out: CashbackCapRateOption[] = [];
  for (const rate of scoped) {
    if (seen.has(rate.percentBp)) continue;
    seen.add(rate.percentBp);
    out.push(rate);
  }
  return out.sort((a, b) => a.percentBp - b.percentBp);
}
