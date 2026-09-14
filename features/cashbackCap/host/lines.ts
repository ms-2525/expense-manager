/**
 * Map ledger / analysis rows into cap lines.
 */

import type { AnalysisLine } from '@/domain/analysis/lines';
import { signedCashbackAmountMinor } from '@/domain/money';
import type { CreditCardStatusTxInput } from '@/domain/creditCardStatus';
import { readStoredCashbackPercentBp } from '@/domain/money/cashback';
import { resolveRewardPointValuePaise } from '@/features/rewardConversion';

import type { CashbackCapLine } from '../domain';

export function cashbackCapLineFromAnalysisLine(
  line: AnalysisLine,
): CashbackCapLine | null {
  if (line.type === 'transfer') return null;
  const accountId = line.accountId;
  if (!accountId) return null;
  const percentBp = line.cashbackPercentBp;
  const cashbackMinor = signedCashbackAmountMinor(
    line.amountMinor,
    percentBp ?? 0,
    line.type,
    resolveRewardPointValuePaise(line.rewardPointValuePaise),
  );
  return {
    accountId,
    transactionDate: line.transactionDate,
    percentBp,
    cashbackMinor,
  };
}

export function cashbackCapLinesFromAnalysis(
  lines: readonly AnalysisLine[],
): CashbackCapLine[] {
  const out: CashbackCapLine[] = [];
  const seen = new Set<string>();
  for (const line of lines) {
    if (seen.has(line.transactionId)) continue;
    seen.add(line.transactionId);
    const mapped = cashbackCapLineFromAnalysisLine(line);
    if (mapped) out.push(mapped);
  }
  return out;
}

export function cashbackCapLineFromStatusTx(
  tx: CreditCardStatusTxInput,
  accountId: string,
  rateSet?: number | null,
): CashbackCapLine | null {
  const percentBp = readStoredCashbackPercentBp(
    tx.cashbackPercentBp,
    rateSet ?? (tx.cashbackPercentBp > 0 ? 1 : 0),
  );
  if (percentBp == null) return null;
  const amount =
    tx.type === 'expense'
      ? tx.expenseAmountMinor
      : tx.type === 'income'
        ? tx.incomeAmountMinor
        : tx.transferAmountMinor;
  const cashbackMinor = signedCashbackAmountMinor(
    amount,
    percentBp,
    tx.type,
    resolveRewardPointValuePaise(tx.rewardPointValuePaise),
  );
  return {
    accountId,
    transactionDate: tx.transactionDate,
    percentBp,
    cashbackMinor,
  };
}

export function cashbackCapLinesFromStatusTxs(
  txs: readonly CreditCardStatusTxInput[],
  accountId: string,
): CashbackCapLine[] {
  return txs
    .map((tx) => cashbackCapLineFromStatusTx(tx, accountId))
    .filter((line): line is CashbackCapLine => line != null);
}
