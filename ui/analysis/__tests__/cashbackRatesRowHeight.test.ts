import type { CashbackRatesCell } from '@/domain/analysis';

import { ANALYSIS_MATRIX_ROW_H } from '../analysisMatrixChrome';
import {
  CASHBACK_RATES_CELL_PAD_V,
  CASHBACK_RATES_RATE_LINE_H,
  CASHBACK_RATES_STACK_GAP,
  cashbackRatesCellLineCount,
  cashbackRatesRowHeight,
  cashbackRatesRowHeightForLineCount,
} from '../cashbackRatesRowHeight';

function cell(partial: Partial<CashbackRatesCell> = {}): CashbackRatesCell {
  return {
    accountId: 'a1',
    rates: [],
    totalTxnCount: 0,
    ...partial,
  };
}

describe('cashbackRatesRowHeightForLineCount', () => {
  it.each([
    [0, ANALYSIS_MATRIX_ROW_H],
    [1, ANALYSIS_MATRIX_ROW_H],
    [
      2,
      CASHBACK_RATES_CELL_PAD_V * 2 +
        2 * CASHBACK_RATES_RATE_LINE_H +
        CASHBACK_RATES_STACK_GAP,
    ],
    [
      3,
      CASHBACK_RATES_CELL_PAD_V * 2 +
        3 * CASHBACK_RATES_RATE_LINE_H +
        2 * CASHBACK_RATES_STACK_GAP,
    ],
  ])('line count %i uses pad + lines + gaps, never the old constant pad', (lines, expected) => {
    expect(cashbackRatesRowHeightForLineCount(lines)).toBe(expected);
    expect(expected).toBeGreaterThanOrEqual(ANALYSIS_MATRIX_ROW_H);
    if (lines === 3) {
      // Old formula `16 + n×22` was 82 — 4px short of the real stack.
      expect(expected).toBe(86);
      expect(expected).not.toBe(16 + 3 * 22);
    }
  });
});

describe('cashbackRatesCellLineCount', () => {
  it('counts an empty cell as one placeholder line', () => {
    expect(cashbackRatesCellLineCount(cell(), false)).toBe(1);
  });

  it('counts each plain % as one line', () => {
    expect(
      cashbackRatesCellLineCount(
        cell({
          rates: [
            { percentBp: 500, rewardPointValuePaise: 100, txnCount: 2 },
            { percentBp: 100, rewardPointValuePaise: 100, txnCount: 1 },
          ],
        }),
        false,
      ),
    ).toBe(2);
  });

  it('counts No Cashback Rate as two lines (label may wrap)', () => {
    expect(
      cashbackRatesCellLineCount(cell({ noRateTxnCount: 4 }), true),
    ).toBe(2);
  });

  it('ignores blank-rate counts when the doorway is off', () => {
    expect(
      cashbackRatesCellLineCount(cell({ noRateTxnCount: 4 }), false),
    ).toBe(1);
  });
});

describe('cashbackRatesRowHeight', () => {
  it('uses the tallest cell in the row', () => {
    const short = cell({
      rates: [{ percentBp: 500, rewardPointValuePaise: 100, txnCount: 1 }],
    });
    const tall = cell({
      rates: [
        { percentBp: 500, rewardPointValuePaise: 100, txnCount: 1 },
        { percentBp: 200, rewardPointValuePaise: 100, txnCount: 1 },
        { percentBp: 100, rewardPointValuePaise: 100, txnCount: 1 },
      ],
    });
    expect(cashbackRatesRowHeight([short, tall], false)).toBe(
      cashbackRatesRowHeightForLineCount(3),
    );
  });
});
