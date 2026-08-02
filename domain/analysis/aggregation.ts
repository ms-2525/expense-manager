/**
 * Analysis aggregation — pure domain functions that consume AnalysisLine[] +
 * window config and produce view models. No storage or UI imports.
 */

import type { AnalysisGrain, AnalysisPeriod, AnalysisWindow } from './periods';
import { computeTransferTotals, emptyAnalysisTotals, type AnalysisLine, type AnalysisTotals } from './lines';

// ── Category Matrix ──────────────────────────────────────────────────────

export type CategoryMatrixRow = {
  categoryId: string;
  categoryName: string;
  categoryIcon: string | null;
  amounts: [number, number, number, number]; // per period, 0 = newest
  rowTotal: number;
  subRows: SubCategoryMatrixRow[];
};

export type SubCategoryMatrixRow = {
  subcategoryId: string;
  subcategoryName: string;
  amounts: [number, number, number, number];
  rowTotal: number;
};

/**
 * Build the category × period matrix for a given flow (expense | income).
 * Filters lines to the given flow type, groups by category/subcategory,
 * and buckets amounts into the 4 periods. Categories without any
 * non-zero amounts across all periods are excluded.
 */
export function buildCategoryMatrix(
  lines: readonly AnalysisLine[],
  window: AnalysisWindow,
  flow: 'expense' | 'income',
): CategoryMatrixRow[] {
  const relevant = lines.filter((l) => l.type === flow);

  // Group by category
  const catMap = new Map<string, {
    categoryId: string;
    categoryName: string;
    categoryIcon: string | null;
    periodAmounts: [number, number, number, number];
    subs: Map<string, {
      subcategoryId: string;
      subcategoryName: string;
      periodAmounts: [number, number, number, number];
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
        periodAmounts: [0, 0, 0, 0],
        subs: new Map(),
      };
      catMap.set(catId, cat);
    }

    // Bucket by period
    for (let i = 0; i < window.periods.length; i++) {
      if (inPeriod(line.transactionDate, window.periods[i])) {
        cat.periodAmounts[i] += line.amountMinor;
        break;
      }
    }

    // Subcategory
    if (line.subcategoryId) {
      let sub = cat.subs.get(line.subcategoryId);
      if (!sub) {
        sub = {
          subcategoryId: line.subcategoryId,
          subcategoryName: line.subcategoryName ?? '',
          periodAmounts: [0, 0, 0, 0],
        };
        cat.subs.set(line.subcategoryId, sub);
      }
      for (let i = 0; i < window.periods.length; i++) {
        if (inPeriod(line.transactionDate, window.periods[i])) {
          sub.periodAmounts[i] += line.amountMinor;
          break;
        }
      }
    }
  }

  // Convert to rows
  const rows: CategoryMatrixRow[] = [];
  for (const cat of catMap.values()) {
    const total = sum4(cat.periodAmounts);
    const subRows: SubCategoryMatrixRow[] = [];
    for (const sub of cat.subs.values()) {
      const subTotal = sum4(sub.periodAmounts);
      if (subTotal > 0) {
        subRows.push({
          subcategoryId: sub.subcategoryId,
          subcategoryName: sub.subcategoryName,
          amounts: sub.periodAmounts,
          rowTotal: subTotal,
        });
      }
    }

    if (total > 0) {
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

  // Sort by newest period amount descending
  rows.sort((a, b) => b.amounts[0] - a.amounts[0]);
  for (const row of rows) {
    row.subRows.sort((a, b) => b.amounts[0] - a.amounts[0]);
  }

  return rows;
}

// ── Trend Series ─────────────────────────────────────────────────────────

export type TrendSeriesPoint = {
  label: string;
  incomeMinor: number;
  expenseMinor: number;
  transferMinor: number;
};

/**
 * Build trend bar series for I+E+T across the last-4 window.
 * Always shows all three series; no type filter duplication.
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
      transferMinor: totals.transferMinor,
    };
  });
}

// ── Compare Periods ──────────────────────────────────────────────────────

export type CompareRow = {
  name: string;
  kind: 'income' | 'expense' | 'transfer' | 'net' | 'category';
  p1Minor: number;
  p2Minor: number;
  netMinor: number;
  categoryIcon?: string | null;
};

/**
 * Build compare rows for two selected periods from the window.
 * Returns the summary rows (I, E, T, Net) + category spend rows.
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

  const p1ExpenseLines = p1Lines.filter((l) => l.type === 'expense');
  const p2ExpenseLines = p2Lines.filter((l) => l.type === 'expense');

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
      name: 'Transfer',
      kind: 'transfer',
      p1Minor: p1Totals.transferMinor,
      p2Minor: p2Totals.transferMinor,
      netMinor: p1Totals.transferMinor - p2Totals.transferMinor,
    },
    {
      name: 'Net (I − E)',
      kind: 'net',
      p1Minor: p1Totals.incomeMinor - p1Totals.expenseMinor,
      p2Minor: p2Totals.incomeMinor - p2Totals.expenseMinor,
      netMinor:
        (p1Totals.incomeMinor - p1Totals.expenseMinor) -
        (p2Totals.incomeMinor - p2Totals.expenseMinor),
    },
  ];

  // Category expense side-by-side
  const catMap = new Map<string, { name: string; icon: string | null; p1: number; p2: number }>();
  for (const l of p1ExpenseLines) {
    const key = l.categoryId ?? '__others__';
    const entry = catMap.get(key) ?? { name: l.categoryName ?? 'Others', icon: l.categoryIcon, p1: 0, p2: 0 };
    entry.p1 += l.amountMinor;
    catMap.set(key, entry);
  }
  for (const l of p2ExpenseLines) {
    const key = l.categoryId ?? '__others__';
    const entry = catMap.get(key);
    if (entry) {
      entry.p2 += l.amountMinor;
    } else {
      catMap.set(key, { name: l.categoryName ?? 'Others', icon: l.categoryIcon, p1: 0, p2: l.amountMinor });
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
  incomeMinor: number;
  expenseMinor: number;
  transferMinor: number;
};

/**
 * Build day cells for a monthly cash-flow calendar (independent of grain).
 * Month = 1-12. Returns array of 35-42 cells with leading empties.
 */
export function buildCalendarDayCells(
  lines: readonly AnalysisLine[],
  year: number,
  month: number,
  todayIso: string,
): CalendarDayCell[] {
  const firstDay = new Date(year, month - 1, 1);
  const daysInMonth = new Date(year, month, 0).getDate();
  // day of week: 0=Sun, 1=Mon, ..., 6=Sat → convert to Mon=0 start
  const startDow = (firstDay.getDay() + 6) % 7;

  const cells: CalendarDayCell[] = [];

  // Leading empties
  for (let i = 0; i < startDow; i++) {
    cells.push({ day: 0, isEmpty: true, isToday: false, incomeMinor: 0, expenseMinor: 0, transferMinor: 0 });
  }

  // Day rollup
  const dayMap = new Map<string, { income: number; expense: number; transfer: number }>();
  for (const line of lines) {
    const key = line.transactionDate.slice(0, 10);
    if (!key.startsWith(`${pad4(year)}-${pad2(month)}-`)) continue;
    const entry = dayMap.get(key) ?? { income: 0, expense: 0, transfer: 0 };
    if (line.type === 'income') entry.income += line.amountMinor;
    else if (line.type === 'expense') entry.expense += line.amountMinor;
    else entry.transfer += line.amountMinor;
    dayMap.set(key, entry);
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${pad4(year)}-${pad2(month)}-${pad2(d)}`;
    const flow = dayMap.get(iso);
    cells.push({
      day: d,
      isEmpty: false,
      isToday: iso === todayIso,
      incomeMinor: flow?.income ?? 0,
      expenseMinor: flow?.expense ?? 0,
      transferMinor: flow?.transfer ?? 0,
    });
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
  flow: 'expense' | 'income',
): CategoryRankEntry[] {
  const relevant = lines.filter((l) => l.type === flow && inPeriod(l.transactionDate, newestPeriod));
  const catMap = new Map<string, CategoryRankEntry>();

  for (const line of relevant) {
    const key = line.categoryId ?? '__others__';
    const entry = catMap.get(key);
    if (entry) {
      entry.amountMinor += line.amountMinor;
    } else {
      catMap.set(key, {
        categoryId: key,
        categoryName: line.categoryName ?? 'Others',
        categoryIcon: line.categoryIcon,
        amountMinor: line.amountMinor,
      });
    }
  }

  return Array.from(catMap.values())
    .sort((a, b) => b.amountMinor - a.amountMinor)
    .slice(0, 5);
}

// ── Top Changes vs Prior Period ──────────────────────────────────────────

/**
 * Top 5 categories by absolute change (newest vs prior period).
 */
export function buildTopChanges(
  lines: readonly AnalysisLine[],
  window: AnalysisWindow,
  flow: 'expense' | 'income',
): (CategoryRankEntry & { priorAmountMinor: number; deltaMinor: number })[] {
  const latest = window.periods[0];
  const prior = window.periods[1];

  const latestMap = new Map<string, number>();
  const priorMap = new Map<string, number>();
  const nameMap = new Map<string, { name: string; icon: string | null; id: string }>();

  for (const line of lines) {
    if (line.type !== flow) continue;
    const key = line.categoryId ?? '__others__';
    if (!nameMap.has(key)) {
      nameMap.set(key, { name: line.categoryName ?? 'Others', icon: line.categoryIcon, id: key });
    }
    if (inPeriod(line.transactionDate, latest)) {
      latestMap.set(key, (latestMap.get(key) ?? 0) + line.amountMinor);
    }
    if (inPeriod(line.transactionDate, prior)) {
      priorMap.set(key, (priorMap.get(key) ?? 0) + line.amountMinor);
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

// ── Helpers ──────────────────────────────────────────────────────────────

function inPeriod(isoDate: string, period: AnalysisPeriod): boolean {
  return isoDate >= period.startIso && isoDate <= period.endIso;
}

function sum4(arr: [number, number, number, number]): number {
  return arr[0] + arr[1] + arr[2] + arr[3];
}

function pad2(n: number): string {
  return n.toString().padStart(2, '0');
}

function pad4(n: number): string {
  return n.toString().padStart(4, '0');
}
