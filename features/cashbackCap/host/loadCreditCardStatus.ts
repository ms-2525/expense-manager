/**
 * Async load + apply for credit-card status (storage host hook).
 */

import type {
  CreditCardStatusResult,
  CreditCardStatusTxInput,
} from '@/domain/creditCardStatus';
import type { AppDatabase } from '@/storage/local/dbWrite';

import {
  listCashbackCapPeriodOverrides,
  listCashbackCapRulesForAccount,
} from '../storage/store';
import { applyCashbackCapsToCreditCardStatus } from './creditCardStatus';

export async function loadAndApplyCashbackCapsToCreditCardStatus(args: {
  db: AppDatabase;
  userId: string;
  accountId: string;
  billingCycleDay: number | null;
  fyStartMonth: number;
  todayIso: string;
  status: CreditCardStatusResult;
  txs: readonly CreditCardStatusTxInput[];
}): Promise<CreditCardStatusResult> {
  const [rules, overrides] = await Promise.all([
    listCashbackCapRulesForAccount(args.db, args.userId, args.accountId),
    listCashbackCapPeriodOverrides(args.db, args.userId),
  ]);
  if (rules.length === 0) return args.status;
  return applyCashbackCapsToCreditCardStatus({
    status: args.status,
    accountId: args.accountId,
    billingCycleDay: args.billingCycleDay,
    txs: args.txs,
    rules,
    overrides,
    fyStartMonth: args.fyStartMonth,
    todayIso: args.todayIso,
  });
}
