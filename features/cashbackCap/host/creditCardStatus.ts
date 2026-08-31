/**
 * Apply caps to credit-card status cycle cashback totals.
 */

import type {
  CreditCardStatusResult,
  CreditCardStatusTxInput,
} from '@/domain/creditCardStatus';

import { applyCashbackCaps } from '../domain';
import type { CashbackCapPeriodOverride, CashbackCapRule } from '../domain';
import { cashbackCapLinesFromStatusTxs } from './lines';

export function applyCashbackCapsToCreditCardStatus(args: {
  status: CreditCardStatusResult;
  accountId: string;
  billingCycleDay: number | null;
  txs: readonly CreditCardStatusTxInput[];
  rules: readonly CashbackCapRule[];
  overrides: readonly CashbackCapPeriodOverride[];
  fyStartMonth: number;
  todayIso: string;
}): CreditCardStatusResult {
  if (args.rules.length === 0) return args.status;

  const billingMap = new Map<string, number | null>([
    [args.accountId, args.billingCycleDay],
  ]);
  const capLines = cashbackCapLinesFromStatusTxs(args.txs, args.accountId);

  const cycles = args.status.cycles.map((cycle) => {
    const capped = applyCashbackCaps({
      lines: capLines,
      rules: args.rules,
      overrides: args.overrides,
      accountBillingDays: billingMap,
      fyStartMonth: args.fyStartMonth,
      windowStartIso: cycle.periodStartIso,
      windowEndIso: cycle.periodEndIso,
      asOfIso: args.todayIso,
      capToday: cycle.isOpen,
    });
    return { ...cycle, cashbackMinor: capped.netTotalMinor };
  });

  return { ...args.status, cycles };
}
