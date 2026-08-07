/**
 * Analysis aggregation — pure domain functions that consume AnalysisLine[] +
 * window config and produce view models. No storage or UI imports.
 */

import type { AnalysisGrain, AnalysisPeriod, AnalysisWindow } from './periods';
import { computeTransferTotals, type AnalysisLine } from './lines';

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
 * Build the category × period matrix for a given flow (expense | income).
 * Filters lines to the given flow type, groups by category/subcategory,
 * and buckets amounts into window periods. Categories without any
 * non-zero amounts across all periods are excluded.
 */
export function buildCategoryMatrix(
  lines: readonly AnalysisLine[],
  window: AnalysisWindow,
  flow: 'expense' | 'income',
): CategoryMatrixRow[] {
  const periodCount = window.periods.length;
  const relevant = lines.filter((l) => l.type === flow);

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

    // Bucket by period
    for (let i = 0; i < periodCount; i++) {
      if (inPeriod(line.transactionDate, window.periods[i]!)) {
        cat.periodAmounts[i]! += line.amountMinor;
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
          subcategoryIcon: line.subcategoryIcon,
          periodAmounts: zeros(periodCount),
        };
        cat.subs.set(line.subcategoryId, sub);
      } else if (!sub.subcategoryIcon && line.subcategoryIcon) {
        sub.subcategoryIcon = line.subcategoryIcon;
      }
      for (let i = 0; i < periodCount; i++) {
        if (inPeriod(line.transactionDate, window.periods[i]!)) {
          sub.periodAmounts[i]! += line.amountMinor;
          break;
        }
      }
    }
  }

  // Convert to rows
  const rows: CategoryMatrixRow[] = [];
  for (const cat of catMap.values()) {
    const total = sumAmounts(cat.periodAmounts);
    const subRows: SubCategoryMatrixRow[] = [];
    for (const sub of cat.subs.values()) {
      const subTotal = sumAmounts(sub.periodAmounts);
      if (subTotal > 0) {
        subRows.push({
          subcategoryId: sub.subcategoryId,
          subcategoryName: sub.subcategoryName,
          subcategoryIcon: sub.subcategoryIcon,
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
  rows.sort((a, b) => (b.amounts[0] ?? 0) - (a.amounts[0] ?? 0));
  for (const row of rows) {
    row.subRows.sort((a, b) => (b.amounts[0] ?? 0) - (a.amounts[0] ?? 0));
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
    if (amountMinor <= 0) continue;
    const subs = cat.subRows
      .map((s) => ({
        subcategoryId: s.subcategoryId,
        subcategoryName: s.subcategoryName,
        subcategoryIcon: s.subcategoryIcon,
        amountMinor: s.amounts[0] ?? 0,
      }))
      .filter((s) => s.amountMinor > 0)
      .sort((a, b) => b.amountMinor - a.amountMinor);
    rows.push({
      categoryId: cat.categoryId,
      categoryName: cat.categoryName,
      categoryIcon: cat.categoryIcon,
      amountMinor,
      priorAmountMinor: cat.amounts[1] ?? 0,
      subs,
    });
  }
  rows.sort((a, b) => b.amountMinor - a.amountMinor);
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
  if (!latest || !prior) return [];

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

// ── Field rankings (tags / payees / payment modes) ────────────────────────

export type FieldRankEntry = {
  name: string;
  amountMinor: number;
};

/**
 * Rank tags by total amount across the window for a given I/E flow.
 * Transfers are excluded (no meaningful tag spend for T).
 */
export function buildTagRankings(
  lines: readonly AnalysisLine[],
  flow: 'expense' | 'income',
): FieldRankEntry[] {
  const map = new Map<string, number>();
  for (const l of lines) {
    if (l.type !== flow) continue;
    for (const t of l.tagNames) {
      map.set(t, (map.get(t) ?? 0) + l.amountMinor);
    }
  }
  return Array.from(map.entries())
    .map(([name, amountMinor]) => ({ name, amountMinor }))
    .sort((a, b) => b.amountMinor - a.amountMinor);
}

/**
 * Rank payees or payment modes by total amount for a given I/E flow.
 */
export function buildNameFieldRankings(
  lines: readonly AnalysisLine[],
  field: 'payeeName' | 'paymentModeName',
  flow: 'expense' | 'income',
): FieldRankEntry[] {
  const map = new Map<string, number>();
  for (const l of lines) {
    if (l.type !== flow) continue;
    const key = l[field];
    if (!key) continue;
    map.set(key, (map.get(key) ?? 0) + l.amountMinor);
  }
  return Array.from(map.entries())
    .map(([name, amountMinor]) => ({ name, amountMinor }))
    .sort((a, b) => b.amountMinor - a.amountMinor);
}

// ── Top spends ───────────────────────────────────────────────────────────

/**
 * Largest expense transactions in the newest period (by amount, desc).
 */
export function buildTopSpends(
  lines: readonly AnalysisLine[],
  newestPeriod: AnalysisPeriod,
  limit = 10,
): AnalysisLine[] {
  return lines
    .filter(
      (l) =>
        l.type === 'expense' &&
        inPeriod(l.transactionDate, newestPeriod),
    )
    .slice()
    .sort((a, b) => b.amountMinor - a.amountMinor)
    .slice(0, limit);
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
  const start = window.periods[window.periods.length - 1].startIso;
  const end = window.periods[0].endIso;
  const seen = new Set<string>();
  const out: AnalysisLine[] = [];
  for (const l of lines) {
    if (l.type !== 'transfer') continue;
    if (l.transactionDate < start || l.transactionDate > end) continue;
    if (seen.has(l.transactionId)) continue;
    seen.add(l.transactionId);
    out.push(l);
  }
  out.sort((a, b) => {
    if (a.transactionDate !== b.transactionDate) {
      return a.transactionDate < b.transactionDate ? 1 : -1;
    }
    return a.transactionId < b.transactionId ? 1 : -1;
  });
  return out;
}

// ── Helpers ──────────────────────────────────────────────────────────────

function inPeriod(isoDate: string, period: AnalysisPeriod): boolean {
  return isoDate >= period.startIso && isoDate <= period.endIso;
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
