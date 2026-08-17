/**
 * Analysis aggregation — pure domain functions that consume AnalysisLine[] +
 * window config and produce view models. No storage or UI imports.
 */

import { cashbackAmountMinor, classifyReportingFlow } from '@/domain/money';

import type { AnalysisGrain, AnalysisPeriod, AnalysisWindow } from './periods';
import {
  ANALYSIS_NONE_SUBCATEGORY_ID,
  analysisCashflowNetMinor,
  analysisDateInRange,
  analysisDateOnly,
  analysisLineAggregateCashflowMinor,
  analysisLineCashflowMinor,
  analysisLineMatchesFlow,
  computeTransferTotals,
  type AnalysisFlow,
  type AnalysisLine,
} from './lines';

/** Category reports ignore transfers (no category). `all` = I + E + Inv. */
function linesForCategoryFlow(
  lines: readonly AnalysisLine[],
  flow: AnalysisFlow,
): AnalysisLine[] {
  if (flow === 'transfer') return [];
  return lines.filter((l) => {
    if (l.type === 'transfer') return false;
    return analysisLineMatchesFlow(l, flow);
  });
}

// ── Category Matrix ──────────────────────────────────────────────────────

export type CategoryMatrixRow = {
  categoryId: string;
  categoryName: string;
  categoryIcon: string | null;
  /** Per period (index 0 = newest); length matches window.periodCount. */
  amounts: number[];
  rowTotal: number;
  subRows: SubCategoryMatrixRow[];
};

export type SubCategoryMatrixRow = {
  subcategoryId: string;
  subcategoryName: string;
  subcategoryIcon: string | null;
  amounts: number[];
  rowTotal: number;
};

/**
 * Build the category × period matrix for a given flow
 * (expense | income | investment | all). Filters via shared classifier.
 * `all` mixes I / E / Inv (transfers have no category).
 */
export function buildCategoryMatrix(
  lines: readonly AnalysisLine[],
  window: AnalysisWindow,
  flow: AnalysisFlow,
): CategoryMatrixRow[] {
  const periodCount = window.periods.length;
  const relevant = linesForCategoryFlow(lines, flow);

  // Group by category
  const catMap = new Map<string, {
    categoryId: string;
    categoryName: string;
    categoryIcon: string | null;
    periodAmounts: number[];
    subs: Map<string, {
      subcategoryId: string;
      subcategoryName: string;
      subcategoryIcon: string | null;
      periodAmounts: number[];
    }>;
  }>();

  for (const line of relevant) {
    const catId = line.categoryId ?? '__others__';
    const catName = line.categoryName ?? 'Others';
    const catIcon = line.categoryIcon;

    let cat = catMap.get(catId);
    if (!cat) {
      cat = {
        categoryId: catId,
        categoryName: catName,
        categoryIcon: catIcon,
        periodAmounts: zeros(periodCount),
        subs: new Map(),
      };
      catMap.set(catId, cat);
    }

    // Bucket by period — Global cash-flow polarity (expense spend −, refund +).
    const cf = analysisLineAggregateCashflowMinor(line);
    for (let i = 0; i < periodCount; i++) {
      if (inPeriod(line.transactionDate, window.periods[i]!)) {
        cat.periodAmounts[i]! += cf;
        break;
      }
    }

    // Subcategory — unsubbed lines go to a synthetic “No subcategory” bucket
    // so parent total always equals sum of sub rows when expanded.
    const subId = line.subcategoryId ?? ANALYSIS_NONE_SUBCATEGORY_ID;
    const subName = line.subcategoryId
      ? (line.subcategoryName ?? '')
      : ANALYSIS_NONE_SUBCATEGORY_NAME;
    let sub = cat.subs.get(subId);
    if (!sub) {
      sub = {
        subcategoryId: subId,
        subcategoryName: subName,
        subcategoryIcon: line.subcategoryId ? line.subcategoryIcon : null,
        periodAmounts: zeros(periodCount),
      };
      cat.subs.set(subId, sub);
    } else if (line.subcategoryId && !sub.subcategoryIcon && line.subcategoryIcon) {
      sub.subcategoryIcon = line.subcategoryIcon;
    }
    for (let i = 0; i < periodCount; i++) {
      if (inPeriod(line.transactionDate, window.periods[i]!)) {
        sub.periodAmounts[i]! += cf;
        break;
      }
    }
  }

  // Convert to rows — keep non-zero nets (refund-only categories stay visible).
  const rows: CategoryMatrixRow[] = [];
  for (const cat of catMap.values()) {
    const total = sumAmounts(cat.periodAmounts);
    const hasActivity = cat.periodAmounts.some((a) => a !== 0);
    const subRows: SubCategoryMatrixRow[] = [];
    for (const sub of cat.subs.values()) {
      const subTotal = sumAmounts(sub.periodAmounts);
      if (subTotal !== 0) {
        subRows.push({
          subcategoryId: sub.subcategoryId,
          subcategoryName: sub.subcategoryName,
          subcategoryIcon: sub.subcategoryIcon,
          amounts: sub.periodAmounts,
          rowTotal: subTotal,
        });
      }
    }

    if (hasActivity) {
      rows.push({
        categoryId: cat.categoryId,
        categoryName: cat.categoryName,
        categoryIcon: cat.categoryIcon,
        amounts: cat.periodAmounts,
        rowTotal: total,
        subRows,
      });
    }
  }

  // Largest |newest period| first (refund nets still rank by size).
  rows.sort(
    (a, b) => Math.abs(b.amounts[0] ?? 0) - Math.abs(a.amounts[0] ?? 0),
  );
  for (const row of rows) {
    row.subRows.sort(
      (a, b) => Math.abs(b.amounts[0] ?? 0) - Math.abs(a.amounts[0] ?? 0),
    );
  }

  return rows;
}

// ── Hub category tree (Analysis overview · this period) ──────────────────

export type HubSubCategoryRow = {
  subcategoryId: string;
  subcategoryName: string;
  subcategoryIcon: string | null;
  amountMinor: number;
};

export type HubCategoryRow = {
  categoryId: string;
  categoryName: string;
  categoryIcon: string | null;
  /** Newest period amount. */
  amountMinor: number;
  /** Prior period amount (0 when window has only one period). */
  priorAmountMinor: number;
  subs: HubSubCategoryRow[];
};

/**
 * Flatten a multi-period matrix into hub list rows for the newest period.
 * Keeps categories with amount in the newest column only; subs sorted desc.
 */
export function hubCategoryRowsFromMatrix(
  matrix: readonly CategoryMatrixRow[],
): HubCategoryRow[] {
  const rows: HubCategoryRow[] = [];
  for (const cat of matrix) {
    const amountMinor = cat.amounts[0] ?? 0;
    // Non-zero only — net refunds (negative form) still appear.
    if (amountMinor === 0) continue;
    const subs = cat.subRows
      .map((s) => ({
        subcategoryId: s.subcategoryId,
        subcategoryName: s.subcategoryName,
        subcategoryIcon: s.subcategoryIcon,
        amountMinor: s.amounts[0] ?? 0,
      }))
      .filter((s) => s.amountMinor !== 0)
      .sort((a, b) => Math.abs(b.amountMinor) - Math.abs(a.amountMinor));
    rows.push({
      categoryId: cat.categoryId,
      categoryName: cat.categoryName,
      categoryIcon: cat.categoryIcon,
      amountMinor,
      priorAmountMinor: cat.amounts[1] ?? 0,
      subs,
    });
  }
  rows.sort((a, b) => Math.abs(b.amountMinor) - Math.abs(a.amountMinor));
  return rows;
}

// ── Trend Series ─────────────────────────────────────────────────────────

export type TrendSeriesPoint = {
  label: string;
  incomeMinor: number;
  expenseMinor: number;
  investmentMinor: number;
  transferMinor: number;
};

/**
 * Build trend bar series for I+E+Inv+T across the last-4 window.
 * Always shows series via shared totals SSOT.
 * All-accounts transfer = 0 rule applied here via accountId param.
 */
export function buildTrendSeries(
  lines: readonly AnalysisLine[],
  window: AnalysisWindow,
  accountId: string | null,
): TrendSeriesPoint[] {
  return window.periods.map((period) => {
    const periodLines = lines.filter((l) => inPeriod(l.transactionDate, period));
    const totals = computeTransferTotals(periodLines, accountId);
    return {
      label: period.label,
      incomeMinor: totals.incomeMinor,
      expenseMinor: totals.expenseMinor,
      investmentMinor: totals.investmentMinor,
      transferMinor: totals.transferMinor,
    };
  });
}

// ── Compare Periods ──────────────────────────────────────────────────────

export type CompareRow = {
  name: string;
  kind: 'income' | 'expense' | 'investment' | 'transfer' | 'net' | 'category';
  p1Minor: number;
  p2Minor: number;
  netMinor: number;
  categoryIcon?: string | null;
};

/**
 * Build compare rows for two selected periods from the window.
 * Returns the summary rows (I, E, Inv, T, Net) + lifestyle category spend rows.
 */
export function buildCompareRows(
  lines: readonly AnalysisLine[],
  window: AnalysisWindow,
  p1Index: number,
  p2Index: number,
  accountId: string | null,
): CompareRow[] {
  const p1Period = window.periods[p1Index];
  const p2Period = window.periods[p2Index];

  const p1Lines = lines.filter((l) => inPeriod(l.transactionDate, p1Period));
  const p2Lines = lines.filter((l) => inPeriod(l.transactionDate, p2Period));

  const p1Totals = computeTransferTotals(p1Lines, accountId);
  const p2Totals = computeTransferTotals(p2Lines, accountId);

  // Lifestyle expense only in category breakdown (investment is its own row).
  const p1ExpenseLines = p1Lines.filter((l) =>
    analysisLineMatchesFlow(l, 'expense'),
  );
  const p2ExpenseLines = p2Lines.filter((l) =>
    analysisLineMatchesFlow(l, 'expense'),
  );

  // Totals are already Global cash-flow signed (spend −, refund +).
  const p1Net = analysisCashflowNetMinor(p1Totals);
  const p2Net = analysisCashflowNetMinor(p2Totals);

  const rows: CompareRow[] = [
    {
      name: 'Income',
      kind: 'income',
      p1Minor: p1Totals.incomeMinor,
      p2Minor: p2Totals.incomeMinor,
      netMinor: p1Totals.incomeMinor - p2Totals.incomeMinor,
    },
    {
      name: 'Expense',
      kind: 'expense',
      p1Minor: p1Totals.expenseMinor,
      p2Minor: p2Totals.expenseMinor,
      netMinor: p1Totals.expenseMinor - p2Totals.expenseMinor,
    },
    {
      name: 'Investment',
      kind: 'investment',
      p1Minor: p1Totals.investmentMinor,
      p2Minor: p2Totals.investmentMinor,
      netMinor: p1Totals.investmentMinor - p2Totals.investmentMinor,
    },
    {
      name: 'Transfer',
      kind: 'transfer',
      p1Minor: p1Totals.transferMinor,
      p2Minor: p2Totals.transferMinor,
      netMinor: p1Totals.transferMinor - p2Totals.transferMinor,
    },
    {
      name: 'Net cash flow',
      kind: 'net',
      p1Minor: p1Net,
      p2Minor: p2Net,
      netMinor: p1Net - p2Net,
    },
  ];

  // Category lifestyle-expense side-by-side (cash-flow signed)
  const catMap = new Map<string, { name: string; icon: string | null; p1: number; p2: number }>();
  for (const l of p1ExpenseLines) {
    const key = l.categoryId ?? '__others__';
    const entry = catMap.get(key) ?? { name: l.categoryName ?? 'Others', icon: l.categoryIcon, p1: 0, p2: 0 };
    entry.p1 += analysisLineAggregateCashflowMinor(l);
    catMap.set(key, entry);
  }
  for (const l of p2ExpenseLines) {
    const key = l.categoryId ?? '__others__';
    const entry = catMap.get(key);
    const cf = analysisLineAggregateCashflowMinor(l);
    if (entry) {
      entry.p2 += cf;
    } else {
      catMap.set(key, { name: l.categoryName ?? 'Others', icon: l.categoryIcon, p1: 0, p2: cf });
    }
  }

  for (const [, cat] of catMap) {
    rows.push({
      name: cat.name,
      kind: 'category',
      categoryIcon: cat.icon,
      p1Minor: cat.p1,
      p2Minor: cat.p2,
      netMinor: cat.p1 - cat.p2,
    });
  }

  return rows;
}

// ── Calendar Day Cells ───────────────────────────────────────────────────

export type CalendarDayCell = {
  day: number;
  isEmpty: boolean;
  isToday: boolean;
  /** Net cash flow for the day (+ inflow / − outflow). */
  netMinor: number;
  /** Sum of positive cash-flow contributions. */
  inflowMinor: number;
  /** Sum of absolute values of negative cash-flow contributions. */
  outflowMinor: number;
  /** Cash-flow-signed income (type view). */
  incomeMinor: number;
  /** Cash-flow-signed lifestyle expense — excludes investment (type view). */
  expenseMinor: number;
  /** Cash-flow-signed investment (type view). */
  investmentMinor: number;
};

/**
 * Build day cells for a monthly cash-flow calendar (independent of grain).
 * Amounts use {@link analysisLineCashflowMinor} so expense refunds are inflows.
 * Type buckets (income / expense / investment) use the same cash-flow polarity
 * as Home / Analysis via {@link classifyReportingFlow}. Transfers never enter
 * type buckets (they only move cash-flow when an account is selected).
 * Month = 1-12. Returns array of 35-42 cells with leading empties.
 *
 * @param accountId Portfolio (`null`) zeros transfer cash-flow; single account
 *   signs transfer out/in for that account.
 */
export function buildCalendarDayCells(
  lines: readonly AnalysisLine[],
  year: number,
  month: number,
  todayIso: string,
  accountId: string | null = null,
): CalendarDayCell[] {
  const firstDay = new Date(year, month - 1, 1);
  const daysInMonth = new Date(year, month, 0).getDate();
  // day of week: 0=Sun, 1=Mon, ..., 6=Sat → convert to Mon=0 start
  const startDow = (firstDay.getDay() + 6) % 7;

  const emptyFlow = () => ({
    net: 0,
    inflow: 0,
    outflow: 0,
    income: 0,
    expense: 0,
    investment: 0,
  });
  type DayFlow = ReturnType<typeof emptyFlow>;
  const emptyCell = (
    day: number,
    isEmpty: boolean,
    isToday: boolean,
    flow?: DayFlow,
  ): CalendarDayCell => ({
    day,
    isEmpty,
    isToday,
    netMinor: flow?.net ?? 0,
    inflowMinor: flow?.inflow ?? 0,
    outflowMinor: flow?.outflow ?? 0,
    incomeMinor: flow?.income ?? 0,
    expenseMinor: flow?.expense ?? 0,
    investmentMinor: flow?.investment ?? 0,
  });
  const cells: CalendarDayCell[] = [];

  // Leading empties
  for (let i = 0; i < startDow; i++) {
    cells.push(emptyCell(0, true, false));
  }

  // Day rollup (date-only keys — never compare full timestamps).
  const monthPrefix = `${pad4(year)}-${pad2(month)}-`;
  const dayMap = new Map<string, DayFlow>();
  for (const line of lines) {
    const key = analysisDateOnly(line.transactionDate);
    if (!key.startsWith(monthPrefix)) continue;
    const signed = analysisLineCashflowMinor(line, accountId);
    const flow = classifyReportingFlow(
      line.type,
      line.categoryIsInvestment === true,
    );
    const typeCf =
      flow === 'transfer' ? 0 : analysisLineAggregateCashflowMinor(line);
    if (signed === 0 && typeCf === 0) continue;
    const entry = dayMap.get(key) ?? emptyFlow();
    entry.net += signed;
    if (signed > 0) entry.inflow += signed;
    else if (signed < 0) entry.outflow += -signed;
    if (flow === 'income') entry.income += typeCf;
    else if (flow === 'expense') entry.expense += typeCf;
    else if (flow === 'investment') entry.investment += typeCf;
    dayMap.set(key, entry);
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${pad4(year)}-${pad2(month)}-${pad2(d)}`;
    cells.push(emptyCell(d, false, iso === todayIso, dayMap.get(iso)));
  }

  return cells;
}

// ── Top Category Rankings ────────────────────────────────────────────────

export type CategoryRankEntry = {
  categoryId: string;
  categoryName: string;
  categoryIcon: string | null;
  amountMinor: number;
};

/**
 * Top 5 category spend/income for the newest period.
 */
export function buildTopCategoryRankings(
  lines: readonly AnalysisLine[],
  newestPeriod: AnalysisPeriod,
  flow: AnalysisFlow,
): CategoryRankEntry[] {
  const relevant = linesForCategoryFlow(lines, flow).filter((l) =>
    inPeriod(l.transactionDate, newestPeriod),
  );
  const catMap = new Map<string, CategoryRankEntry>();

  for (const line of relevant) {
    const key = line.categoryId ?? '__others__';
    const cf = analysisLineAggregateCashflowMinor(line);
    const entry = catMap.get(key);
    if (entry) {
      entry.amountMinor += cf;
    } else {
      catMap.set(key, {
        categoryId: key,
        categoryName: line.categoryName ?? 'Others',
        categoryIcon: line.categoryIcon,
        amountMinor: cf,
      });
    }
  }

  return Array.from(catMap.values())
    .filter((e) => e.amountMinor !== 0)
    .sort((a, b) => Math.abs(b.amountMinor) - Math.abs(a.amountMinor))
    .slice(0, 5);
}

// ── Top Changes vs Prior Period ──────────────────────────────────────────

/**
 * Top 5 categories by absolute change (newest vs prior period).
 */
export function buildTopChanges(
  lines: readonly AnalysisLine[],
  window: AnalysisWindow,
  flow: AnalysisFlow,
): (CategoryRankEntry & { priorAmountMinor: number; deltaMinor: number })[] {
  const latest = window.periods[0];
  const prior = window.periods[1];
  if (!latest || !prior) return [];

  const latestMap = new Map<string, number>();
  const priorMap = new Map<string, number>();
  const nameMap = new Map<string, { name: string; icon: string | null; id: string }>();

  for (const line of linesForCategoryFlow(lines, flow)) {
    const key = line.categoryId ?? '__others__';
    if (!nameMap.has(key)) {
      nameMap.set(key, { name: line.categoryName ?? 'Others', icon: line.categoryIcon, id: key });
    }
    const cf = analysisLineAggregateCashflowMinor(line);
    if (inPeriod(line.transactionDate, latest)) {
      latestMap.set(key, (latestMap.get(key) ?? 0) + cf);
    }
    if (inPeriod(line.transactionDate, prior)) {
      priorMap.set(key, (priorMap.get(key) ?? 0) + cf);
    }
  }

  const changes: (CategoryRankEntry & { priorAmountMinor: number; deltaMinor: number })[] = [];
  for (const [key, info] of nameMap) {
    const current = latestMap.get(key) ?? 0;
    const previous = priorMap.get(key) ?? 0;
    const delta = current - previous;
    changes.push({
      categoryId: info.id,
      categoryName: info.name,
      categoryIcon: info.icon,
      amountMinor: current,
      priorAmountMinor: previous,
      deltaMinor: delta,
    });
  }

  return changes
    .sort((a, b) => Math.abs(b.deltaMinor) - Math.abs(a.deltaMinor))
    .slice(0, 5);
}

// ── Field rankings (tags / payees / payment modes) ────────────────────────

export type FieldRankEntry = {
  name: string;
  amountMinor: number;
};

/** Display labels for unassigned buckets in the breakdown report. */
export const ANALYSIS_NONE_LABELS = {
  payee: 'No payee',
  paymentMode: 'No payment mode',
  tags: 'No tags',
} as const;

/** Display label for {@link ANALYSIS_NONE_SUBCATEGORY_ID} matrix rows. */
export const ANALYSIS_NONE_SUBCATEGORY_NAME = 'No subcategory';

// Re-export filter id so UI can import from aggregation with labels.
export { ANALYSIS_NONE_SUBCATEGORY_ID } from './lines';

function sortFieldRanks(map: Map<string, number>): FieldRankEntry[] {
  return Array.from(map.entries())
    .map(([name, amountMinor]) => ({ name, amountMinor }))
    .filter((r) => r.amountMinor !== 0)
    .sort((a, b) => Math.abs(b.amountMinor) - Math.abs(a.amountMinor));
}

/**
 * Rank tags by total amount across the window for a given I/E flow.
 * Transfers are excluded (no meaningful tag spend for T).
 * When `includeEmpty` is true, lines with zero tags contribute to “No tags”.
 */
export function buildTagRankings(
  lines: readonly AnalysisLine[],
  flow: AnalysisFlow,
  options?: { includeEmpty?: boolean },
): FieldRankEntry[] {
  const map = new Map<string, number>();
  const emptyLabel = ANALYSIS_NONE_LABELS.tags;
  for (const l of lines) {
    if (!analysisLineMatchesFlow(l, flow)) continue;
    const cf = analysisLineAggregateCashflowMinor(l);
    if (l.tagNames.length === 0) {
      if (options?.includeEmpty) {
        map.set(emptyLabel, (map.get(emptyLabel) ?? 0) + cf);
      }
      continue;
    }
    for (const t of l.tagNames) {
      const name = t.trim();
      if (!name) continue;
      map.set(name, (map.get(name) ?? 0) + cf);
    }
  }
  return sortFieldRanks(map);
}

/**
 * Rank payees or payment modes by total amount for a given I/E flow.
 * When `includeEmpty` is true, missing values go to “No payee” / “No payment mode”.
 * Amounts are Global cash-flow signed.
 */
export function buildNameFieldRankings(
  lines: readonly AnalysisLine[],
  field: 'payeeName' | 'paymentModeName',
  flow: AnalysisFlow,
  options?: { includeEmpty?: boolean },
): FieldRankEntry[] {
  const map = new Map<string, number>();
  const emptyLabel =
    field === 'payeeName'
      ? ANALYSIS_NONE_LABELS.payee
      : ANALYSIS_NONE_LABELS.paymentMode;
  for (const l of lines) {
    if (!analysisLineMatchesFlow(l, flow)) continue;
    const cf = analysisLineAggregateCashflowMinor(l);
    const raw = l[field];
    const key = raw?.trim() ? raw.trim() : null;
    if (!key) {
      if (options?.includeEmpty) {
        map.set(emptyLabel, (map.get(emptyLabel) ?? 0) + cf);
      }
      continue;
    }
    map.set(key, (map.get(key) ?? 0) + cf);
  }
  return sortFieldRanks(map);
}

// ── Top transactions ─────────────────────────────────────────────────────

/**
 * Largest transactions of the given type in the newest period (by amount, desc).
 */
export function buildTopTransactions(
  lines: readonly AnalysisLine[],
  newestPeriod: AnalysisPeriod,
  flow: AnalysisFlow,
  limit = 10,
): AnalysisLine[] {
  return lines
    .filter(
      (l) =>
        analysisLineMatchesFlow(l, flow) &&
        l.amountMinor !== 0 &&
        inPeriod(l.transactionDate, newestPeriod),
    )
    .slice()
    // Largest |form amount| first so refunds rank by size with spends.
    .sort((a, b) => {
      const byMag = Math.abs(b.amountMinor) - Math.abs(a.amountMinor);
      if (byMag !== 0) return byMag;
      return b.transactionDate.localeCompare(a.transactionDate);
    })
    .slice(0, limit);
}

/** @deprecated Prefer {@link buildTopTransactions} with flow. */
export function buildTopSpends(
  lines: readonly AnalysisLine[],
  newestPeriod: AnalysisPeriod,
  limit = 10,
): AnalysisLine[] {
  return buildTopTransactions(lines, newestPeriod, 'expense', limit);
}

// ── Cashback report ──────────────────────────────────────────────────────

export type CashbackReportRow = {
  line: AnalysisLine;
  /** Absolute cashback magnitude in minor units (display earn amount). */
  cashbackMinor: number;
  percentBp: number;
};

/**
 * Cashback earn rolled up by rate only.
 * Same % on multiple accounts (account-wise masters) → one row.
 */
export type CashbackByRateRow = {
  percentBp: number;
  cashbackMinor: number;
  txnCount: number;
};

export type CashbackReport = {
  /** Sum of cashbackMinor across all qualifying lines (before limit). */
  totalCashbackMinor: number;
  /** Count of txns with cashback in the window (before limit). */
  txnCount: number;
  /**
   * Totals by cashback % (key = percentBp only — not account).
   * Largest earn first; ties prefer higher %.
   */
  byRate: CashbackByRateRow[];
  /** Largest cashback first (capped). */
  rows: CashbackReportRow[];
};

/**
 * Transactions with a cashback rate in the analysis window, ranked by
 * cashback amount. Uses domain {@link cashbackAmountMinor} (not stored ₹).
 * Transfers never earn cashback.
 *
 * {@link CashbackReport.byRate} groups by rate only so account-wise cashback
 * masters with the same % still appear as a single total.
 */
export function buildCashbackReport(
  lines: readonly AnalysisLine[],
  window: AnalysisWindow,
  limit = 40,
): CashbackReport {
  const inWin = linesInAnalysisWindow(lines, window);
  const rows: CashbackReportRow[] = [];
  // Dedupe by transactionId so dual-line loads never double-count earn.
  const seenTxn = new Set<string>();
  for (const line of inWin) {
    if (line.type === 'transfer') continue;
    if (line.cashbackPercentBp <= 0) continue;
    if (seenTxn.has(line.transactionId)) continue;
    const cashbackMinor = cashbackAmountMinor(
      line.amountMinor,
      line.cashbackPercentBp,
    );
    // Include refunds (negative cashback) so totals are net earn, not gross-only.
    if (cashbackMinor === 0) continue;
    seenTxn.add(line.transactionId);
    rows.push({
      line,
      cashbackMinor,
      percentBp: line.cashbackPercentBp,
    });
  }
  // Largest |earn| first (refunds rank with spends by magnitude).
  rows.sort((a, b) => {
    const byMag = Math.abs(b.cashbackMinor) - Math.abs(a.cashbackMinor);
    if (byMag !== 0) return byMag;
    return b.line.transactionDate.localeCompare(a.line.transactionDate);
  });
  const totalCashbackMinor = rows.reduce((s, r) => s + r.cashbackMinor, 0);
  const txnCount = rows.length;

  // Rate rollup: percentBp only (account-wise same % → single bucket).
  const byRateMap = new Map<number, CashbackByRateRow>();
  for (const r of rows) {
    const prev = byRateMap.get(r.percentBp);
    if (prev) {
      prev.cashbackMinor += r.cashbackMinor;
      prev.txnCount += 1;
    } else {
      byRateMap.set(r.percentBp, {
        percentBp: r.percentBp,
        cashbackMinor: r.cashbackMinor,
        txnCount: 1,
      });
    }
  }
  const byRate = [...byRateMap.values()].sort((a, b) => {
    const byMag = Math.abs(b.cashbackMinor) - Math.abs(a.cashbackMinor);
    if (byMag !== 0) return byMag;
    return b.percentBp - a.percentBp;
  });

  return {
    totalCashbackMinor,
    txnCount,
    byRate,
    rows: rows.slice(0, Math.max(0, limit)),
  };
}

// ── Transfer list ────────────────────────────────────────────────────────

/**
 * Transfer lines in the window (newest date first). Deduped by transactionId
 * so dual-account awareness does not list the same move twice.
 */
export function buildTransferList(
  lines: readonly AnalysisLine[],
  window: AnalysisWindow,
): AnalysisLine[] {
  const start = window.periods[window.periods.length - 1]!.startIso;
  const end = window.periods[0]!.endIso;
  const seen = new Set<string>();
  const out: AnalysisLine[] = [];
  for (const l of lines) {
    if (l.type !== 'transfer') continue;
    if (!analysisDateInRange(l.transactionDate, start, end)) continue;
    if (seen.has(l.transactionId)) continue;
    seen.add(l.transactionId);
    out.push(l);
  }
  out.sort((a, b) => {
    const da = analysisDateOnly(a.transactionDate);
    const db = analysisDateOnly(b.transactionDate);
    if (da !== db) {
      return da < db ? 1 : -1;
    }
    return a.transactionId < b.transactionId ? 1 : -1;
  });
  return out;
}

/**
 * Lines whose date falls in the inclusive span of the analysis window
 * (oldest period start → newest period end). Use for rankings so extra
 * calendar-month load does not inflate payee/tag/mode totals.
 */
export function linesInAnalysisWindow(
  lines: readonly AnalysisLine[],
  window: AnalysisWindow,
): AnalysisLine[] {
  if (window.periods.length === 0) return [];
  const start = window.periods[window.periods.length - 1]!.startIso;
  const end = window.periods[0]!.endIso;
  return lines.filter((l) =>
    analysisDateInRange(l.transactionDate, start, end),
  );
}

// ── Helpers ──────────────────────────────────────────────────────────────

function inPeriod(isoDate: string, period: AnalysisPeriod): boolean {
  return analysisDateInRange(isoDate, period.startIso, period.endIso);
}

function zeros(n: number): number[] {
  return Array.from({ length: n }, () => 0);
}

function sumAmounts(arr: readonly number[]): number {
  let t = 0;
  for (const v of arr) t += v;
  return t;
}

function pad2(n: number): string {
  return n.toString().padStart(2, '0');
}

function pad4(n: number): string {
  return n.toString().padStart(4, '0');
}
