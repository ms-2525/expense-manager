/**
 * Cashback-rates matrix row box. Sticky label column and account cells are
 * separate trees — both sides must use this exact `height`.
 *
 * Matches `amountCell` pad + `rateStack` gap + `rateHit` (pad + pct line).
 * A constant pad (old `space[16] + n × 22`) ran short once three % lines
 * stacked, so the data column grew and column 1 ended above column 2.
 */

import type { CashbackRateUsage, CashbackRatesCell } from '@/domain/analysis';
import { cashbackRatesCellSublabel } from '@/features/rewardConversion';
import { space } from '@/ui/theme/tokens';

import { ANALYSIS_MATRIX_ROW_H } from './analysisMatrixChrome';

export const CASHBACK_RATES_RATE_LINE_H = 22;
export const CASHBACK_RATES_CELL_PAD_V = space[6];
export const CASHBACK_RATES_STACK_GAP = space[4];

function rateLineCount(rate: CashbackRateUsage): number {
  return cashbackRatesCellSublabel(
    rate.percentBp,
    rate.rewardPointValuePaise,
  ) != null
    ? 2
    : 1;
}

export function cashbackRatesCellLineCount(
  cell: CashbackRatesCell,
  countNoRate: boolean,
): number {
  const noRateLines =
    countNoRate && (cell.noRateTxnCount ?? 0) > 0 ? 2 : 0;
  const rateLines = cell.rates.reduce((n, rate) => n + rateLineCount(rate), 0);
  if (rateLines === 0 && noRateLines === 0) return 1;
  return rateLines + noRateLines;
}

export function cashbackRatesRowHeightForLineCount(lines: number): number {
  const n = Math.max(1, lines);
  return Math.max(
    ANALYSIS_MATRIX_ROW_H,
    CASHBACK_RATES_CELL_PAD_V * 2 +
      n * CASHBACK_RATES_RATE_LINE_H +
      (n - 1) * CASHBACK_RATES_STACK_GAP,
  );
}

export function cashbackRatesRowHeight(
  cells: readonly CashbackRatesCell[],
  countNoRate: boolean,
): number {
  const lines = Math.max(
    1,
    ...cells.map((cell) => cashbackRatesCellLineCount(cell, countNoRate)),
  );
  return cashbackRatesRowHeightForLineCount(lines);
}
