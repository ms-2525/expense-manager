/**
 * Investments report — investment-category matrix views (outflow / inflow / net).
 * Uses the same CategoryMatrixRow shape as Categories; presentation-only split.
 */

import type { AnalysisLine } from './lines';
import {
  analysisLineAggregateCashflowMinor,
  analysisLineMatchesFlow,
} from './lines';
import type { AnalysisWindow } from './periods';
import {
  buildCategoryMatrix,
  linesInAnalysisWindow,
  type CategoryMatrixRow,
  type SubCategoryMatrixRow,
} from './aggregation';

export type InvestmentMatrixView = 'outflows' | 'inflows' | 'net';

export type InvestmentInflowOutflowTotals = {
  /** Sum of positive cash-flow on investment lines in the window. */
  inflowMinor: number;
  /** Sum of negative cash-flow on investment lines in the window. */
  outflowMinor: number;
};

function pickAmountForView(amount: number, view: InvestmentMatrixView): number {
  if (view === 'net') return amount;
  if (view === 'outflows') return amount < 0 ? amount : 0;
  return amount > 0 ? amount : 0;
}

function mapSubRow(
  sub: SubCategoryMatrixRow,
  view: InvestmentMatrixView,
): SubCategoryMatrixRow | null {
  const amounts = sub.amounts.map((a) => pickAmountForView(a, view));
  const rowTotal = sumAmounts(amounts);
  if (rowTotal === 0) return null;
  return { ...sub, amounts, rowTotal };
}

/**
 * Filter investment lines for matrix view — bucket at line level so mixed
 * outflow + refund in one month split correctly across pills.
 */
export function filterAnalysisLinesForInvestmentView(
  lines: readonly AnalysisLine[],
  view: InvestmentMatrixView,
): AnalysisLine[] {
  const inv = lines.filter((l) => analysisLineMatchesFlow(l, 'investment'));
  if (view === 'net') return inv;
  return inv.filter((l) => {
    const cf = analysisLineAggregateCashflowMinor(l);
    if (view === 'outflows') return cf < 0;
    return cf > 0;
  });
}

/**
 * Split signed investment matrix cells by outflow-only, inflow-only, or net.
 * Prefer {@link buildInvestmentCategoryMatrix} — aggregates lines first.
 */
export function transformCategoryMatrixForInvestmentView(
  matrix: readonly CategoryMatrixRow[],
  view: InvestmentMatrixView,
): CategoryMatrixRow[] {
  if (view === 'net') return matrix.slice();

  const rows: CategoryMatrixRow[] = [];
  for (const row of matrix) {
    const amounts = row.amounts.map((a) => pickAmountForView(a, view));
    const subRows = row.subRows
      .map((sub) => mapSubRow(sub, view))
      .filter((s): s is SubCategoryMatrixRow => s != null);
    const rowTotal = sumAmounts(amounts);
    const hasActivity = rowTotal !== 0 || subRows.length > 0;
    if (!hasActivity) continue;
    rows.push({ ...row, amounts, rowTotal, subRows });
  }
  return rows;
}

/** Window totals for investment KPI strip (all periods in the matrix window). */
export function computeInvestmentInflowOutflowTotals(
  lines: readonly AnalysisLine[],
  window: AnalysisWindow,
): InvestmentInflowOutflowTotals {
  let inflowMinor = 0;
  let outflowMinor = 0;
  for (const line of linesInAnalysisWindow(lines, window)) {
    if (!analysisLineMatchesFlow(line, 'investment')) continue;
    const cf = analysisLineAggregateCashflowMinor(line);
    if (cf > 0) inflowMinor += cf;
    else if (cf < 0) outflowMinor += cf;
  }
  return { inflowMinor, outflowMinor };
}

/** Investment-only category matrix for the active view pill. */
export function buildInvestmentCategoryMatrix(
  lines: readonly AnalysisLine[],
  window: AnalysisWindow,
  view: InvestmentMatrixView,
): CategoryMatrixRow[] {
  const filtered = filterAnalysisLinesForInvestmentView(lines, view);
  return buildCategoryMatrix(filtered, window, 'investment');
}

function sumAmounts(arr: readonly number[]): number {
  let t = 0;
  for (const v of arr) t += v;
  return t;
}
