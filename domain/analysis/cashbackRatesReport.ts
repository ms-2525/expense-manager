/**
 * Cashback rates report — which % was used, how many times, by
 * category/subcategory and payee × account. Amounts stay on the earn report.
 */

import {
  ANALYSIS_NONE_LABELS,
  ANALYSIS_NONE_SUBCATEGORY_NAME,
  linesInAnalysisWindow,
} from '@/domain/analysis/aggregation';
import type { AnalysisWindow } from '@/domain/analysis/periods';
import {
  ANALYSIS_NONE_SUBCATEGORY_ID,
  analysisDateInRange,
  type AnalysisLine,
} from '@/domain/analysis/lines';

/** Synthetic id for “No payee” (not a master id). */
export const ANALYSIS_NONE_PAYEE_ID = '__none__';

export type CashbackRatesAccountCol = {
  id: string;
  name: string;
  icon: string | null;
};

export type CashbackRateUsage = {
  percentBp: number;
  txnCount: number;
};

export type CashbackRatesCell = {
  accountId: string;
  rates: CashbackRateUsage[];
  /** Non-transfer window txns on this account in the row’s bucket (incl. 0%). */
  totalTxnCount: number;
};

export type CashbackRatesColumn = {
  accountId: string;
  accountName: string;
  accountIcon: string | null;
};

export type CashbackRatesSubRow = {
  subcategoryId: string;
  subcategoryName: string;
  subcategoryIcon: string | null;
  cells: CashbackRatesCell[];
};

export type CashbackRatesCategoryRow = {
  categoryId: string;
  categoryName: string;
  categoryIcon: string | null;
  cells: CashbackRatesCell[];
  subRows: CashbackRatesSubRow[];
};

export type CashbackRatesPayeeRow = {
  payeeId: string;
  payeeName: string;
  payeeIcon: string | null;
  cells: CashbackRatesCell[];
};

export type CashbackRatesReport = {
  columns: CashbackRatesColumn[];
  categoryRows: CashbackRatesCategoryRow[];
  payeeRows: CashbackRatesPayeeRow[];
};

export type CashbackRateLineFilter = {
  accountIds: readonly string[];
  /** Exact % tap. `null` = row tap (cashback and 0% spends). */
  percentBp: number | null;
  startIso: string;
  endIso: string;
  categoryId?: string | null;
  subcategoryId?: string | null;
  payeeId?: string | null;
};

type RateMap = Map<number, number>;
type CountMap = Map<string, number>;

function addRate(map: RateMap, percentBp: number): void {
  map.set(percentBp, (map.get(percentBp) ?? 0) + 1);
}

function addCount(map: CountMap, accountId: string): void {
  map.set(accountId, (map.get(accountId) ?? 0) + 1);
}

function usagesFrom(map: RateMap): CashbackRateUsage[] {
  return [...map.entries()]
    .map(([percentBp, txnCount]) => ({ percentBp, txnCount }))
    .sort((a, b) => {
      if (b.percentBp !== a.percentBp) return b.percentBp - a.percentBp;
      return b.txnCount - a.txnCount;
    });
}

function emptyRateMap(): RateMap {
  return new Map();
}

function cellsFromAccountMaps(
  columns: readonly CashbackRatesColumn[],
  byAccount: Map<string, RateMap>,
  totalsByAccount: CountMap,
): CashbackRatesCell[] {
  return columns.map((col) => ({
    accountId: col.accountId,
    rates: usagesFrom(byAccount.get(col.accountId) ?? emptyRateMap()),
    totalTxnCount: totalsByAccount.get(col.accountId) ?? 0,
  }));
}

function cashbackCountInCell(cell: CashbackRatesCell): number {
  return cell.rates.reduce((sum, rate) => sum + rate.txnCount, 0);
}

/** First-column caption: cashback txns of all spends on the visible columns. */
export function cashbackRatesRowTxnCounts(
  cells: readonly CashbackRatesCell[],
): { cashbackTxnCount: number; totalTxnCount: number } {
  return cells.reduce(
    (acc, cell) => ({
      cashbackTxnCount: acc.cashbackTxnCount + cashbackCountInCell(cell),
      totalTxnCount: acc.totalTxnCount + cell.totalTxnCount,
    }),
    { cashbackTxnCount: 0, totalTxnCount: 0 },
  );
}

function nameSort(a: string, b: string): number {
  return a.localeCompare(b, undefined, { sensitivity: 'base' });
}

function qualifyingLines(
  lines: readonly AnalysisLine[],
  window: AnalysisWindow,
): AnalysisLine[] {
  const inWin = linesInAnalysisWindow(lines, window);
  const seen = new Set<string>();
  const out: AnalysisLine[] = [];
  for (const line of inWin) {
    if (line.type === 'transfer') continue;
    if (line.cashbackPercentBp == null || line.cashbackPercentBp <= 0) continue;
    if (line.accountId == null || line.accountId === '') continue;
    if (seen.has(line.transactionId)) continue;
    seen.add(line.transactionId);
    out.push(line);
  }
  return out;
}

/**
 * Category/sub and payee × account rate map for the analysis window.
 * Columns = accounts that used a cashback % (order follows `accounts`).
 */
export function buildCashbackRatesReport(
  lines: readonly AnalysisLine[],
  window: AnalysisWindow,
  accounts: readonly CashbackRatesAccountCol[],
): CashbackRatesReport {
  const qualified = qualifyingLines(lines, window);
  const usedIds = new Set(qualified.map((l) => l.accountId as string));
  const columns: CashbackRatesColumn[] = accounts
    .filter((a) => usedIds.has(a.id))
    .map((a) => ({
      accountId: a.id,
      accountName: a.name,
      accountIcon: a.icon,
    }));

  type SubAcc = Map<string, RateMap>;
  type CatBucket = {
    categoryId: string;
    categoryName: string;
    categoryIcon: string | null;
    byAccount: Map<string, RateMap>;
    totalsByAccount: CountMap;
    subs: Map<
      string,
      {
        subcategoryId: string;
        subcategoryName: string;
        subcategoryIcon: string | null;
        byAccount: SubAcc;
        totalsByAccount: CountMap;
      }
    >;
  };
  type PayeeBucket = {
    payeeId: string;
    payeeName: string;
    payeeIcon: string | null;
    byAccount: Map<string, RateMap>;
    totalsByAccount: CountMap;
  };

  const cats = new Map<string, CatBucket>();
  const payees = new Map<string, PayeeBucket>();

  const accountRates = (byAccount: Map<string, RateMap>, accountId: string) => {
    let map = byAccount.get(accountId);
    if (!map) {
      map = emptyRateMap();
      byAccount.set(accountId, map);
    }
    return map;
  };

  for (const line of qualified) {
    const percentBp = line.cashbackPercentBp;
    if (percentBp == null || percentBp <= 0) continue;
    const accountId = line.accountId as string;
    const catId = line.categoryId ?? '__others__';
    const catName = line.categoryName ?? 'Others';
    let cat = cats.get(catId);
    if (!cat) {
      cat = {
        categoryId: catId,
        categoryName: catName,
        categoryIcon: line.categoryIcon,
        byAccount: new Map(),
        totalsByAccount: new Map(),
        subs: new Map(),
      };
      cats.set(catId, cat);
    } else if (!cat.categoryIcon && line.categoryIcon) {
      cat.categoryIcon = line.categoryIcon;
    }
    addRate(accountRates(cat.byAccount, accountId), percentBp);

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
        byAccount: new Map(),
        totalsByAccount: new Map(),
      };
      cat.subs.set(subId, sub);
    } else if (line.subcategoryId && !sub.subcategoryIcon && line.subcategoryIcon) {
      sub.subcategoryIcon = line.subcategoryIcon;
    }
    addRate(accountRates(sub.byAccount, accountId), percentBp);

    const payeeId = line.payeeId ?? ANALYSIS_NONE_PAYEE_ID;
    const payeeName = line.payeeId
      ? (line.payeeName ?? '')
      : ANALYSIS_NONE_LABELS.payee;
    let payee = payees.get(payeeId);
    if (!payee) {
      payee = {
        payeeId,
        payeeName,
        payeeIcon: null,
        byAccount: new Map(),
        totalsByAccount: new Map(),
      };
      payees.set(payeeId, payee);
    }
    addRate(accountRates(payee.byAccount, accountId), percentBp);
  }

  const columnIds = new Set(columns.map((c) => c.accountId));
  const seenTotal = new Set<string>();
  for (const line of linesInAnalysisWindow(lines, window)) {
    if (line.type === 'transfer') continue;
    const accountId = line.accountId;
    if (accountId == null || accountId === '' || !columnIds.has(accountId)) {
      continue;
    }
    if (seenTotal.has(line.transactionId)) continue;
    seenTotal.add(line.transactionId);

    const cat = cats.get(line.categoryId ?? '__others__');
    if (cat) {
      addCount(cat.totalsByAccount, accountId);
      const sub = cat.subs.get(
        line.subcategoryId ?? ANALYSIS_NONE_SUBCATEGORY_ID,
      );
      if (sub) addCount(sub.totalsByAccount, accountId);
    }
    const payee = payees.get(line.payeeId ?? ANALYSIS_NONE_PAYEE_ID);
    if (payee) addCount(payee.totalsByAccount, accountId);
  }

  const categoryRows: CashbackRatesCategoryRow[] = [...cats.values()]
    .map((cat) => {
      const subRows: CashbackRatesSubRow[] = [...cat.subs.values()]
        .map((sub) => ({
          subcategoryId: sub.subcategoryId,
          subcategoryName: sub.subcategoryName,
          subcategoryIcon: sub.subcategoryIcon,
          cells: cellsFromAccountMaps(
            columns,
            sub.byAccount,
            sub.totalsByAccount,
          ),
        }))
        .sort((a, b) => {
          const aNone = a.subcategoryId === ANALYSIS_NONE_SUBCATEGORY_ID;
          const bNone = b.subcategoryId === ANALYSIS_NONE_SUBCATEGORY_ID;
          if (aNone !== bNone) return aNone ? 1 : -1;
          return nameSort(a.subcategoryName, b.subcategoryName);
        });
      return {
        categoryId: cat.categoryId,
        categoryName: cat.categoryName,
        categoryIcon: cat.categoryIcon,
        cells: cellsFromAccountMaps(columns, cat.byAccount, cat.totalsByAccount),
        subRows,
      };
    })
    .sort((a, b) => nameSort(a.categoryName, b.categoryName));

  const payeeRows: CashbackRatesPayeeRow[] = [...payees.values()]
    .map((p) => ({
      payeeId: p.payeeId,
      payeeName: p.payeeName,
      payeeIcon: p.payeeIcon,
      cells: cellsFromAccountMaps(columns, p.byAccount, p.totalsByAccount),
    }))
    .sort((a, b) => {
      const aNone = a.payeeId === ANALYSIS_NONE_PAYEE_ID;
      const bNone = b.payeeId === ANALYSIS_NONE_PAYEE_ID;
      if (aNone !== bNone) return aNone ? 1 : -1;
      return nameSort(a.payeeName, b.payeeName);
    });

  return { columns, categoryRows, payeeRows };
}

function rowHasRates(cells: readonly CashbackRatesCell[]): boolean {
  return cells.some((c) => c.rates.length > 0);
}

/**
 * One-account slice for Account-wise stacked layout.
 * Drops rows that have no rates on that account.
 */
export function cashbackRatesReportForAccount(
  report: CashbackRatesReport,
  accountId: string,
): CashbackRatesReport {
  const columns = report.columns.filter((c) => c.accountId === accountId);
  const sliceCells = (cells: readonly CashbackRatesCell[]) =>
    cells.filter((c) => c.accountId === accountId);

  const categoryRows = report.categoryRows
    .map((row) => {
      const cells = sliceCells(row.cells);
      const subRows = row.subRows
        .map((sub) => ({ ...sub, cells: sliceCells(sub.cells) }))
        .filter((sub) => rowHasRates(sub.cells));
      return { ...row, cells, subRows };
    })
    .filter((row) => rowHasRates(row.cells));

  const payeeRows = report.payeeRows
    .map((row) => ({ ...row, cells: sliceCells(row.cells) }))
    .filter((row) => rowHasRates(row.cells));

  return { columns, categoryRows, payeeRows };
}

function matchesNoneId(id: string | null | undefined, noneId: string): boolean {
  return id == null || id === '' || id === noneId;
}

/**
 * Rebuild the transaction sheet for a tapped rate cell.
 * Dedupe by transactionId (same rule as the matrix).
 */
export function filterAnalysisLinesForCashbackRate(
  lines: readonly AnalysisLine[],
  filter: CashbackRateLineFilter,
): AnalysisLine[] {
  const seen = new Set<string>();
  const out: AnalysisLine[] = [];
  for (const line of lines) {
    if (line.type === 'transfer') continue;
    if (
      filter.percentBp != null &&
      line.cashbackPercentBp !== filter.percentBp
    ) {
      continue;
    }
    const accountId = line.accountId;
    if (accountId == null || !filter.accountIds.includes(accountId)) continue;
    if (
      !analysisDateInRange(line.transactionDate, filter.startIso, filter.endIso)
    ) {
      continue;
    }
    if (filter.payeeId != null && filter.payeeId !== '') {
      if (filter.payeeId === ANALYSIS_NONE_PAYEE_ID) {
        if (!matchesNoneId(line.payeeId, ANALYSIS_NONE_PAYEE_ID)) continue;
      } else if (line.payeeId !== filter.payeeId) {
        continue;
      }
    }
    if (filter.categoryId != null && filter.categoryId !== '') {
      const catId = line.categoryId ?? '__others__';
      if (catId !== filter.categoryId) continue;
    }
    if (filter.subcategoryId != null && filter.subcategoryId !== '') {
      if (filter.subcategoryId === ANALYSIS_NONE_SUBCATEGORY_ID) {
        if (line.subcategoryId != null && line.subcategoryId !== '') continue;
      } else if (line.subcategoryId !== filter.subcategoryId) {
        continue;
      }
    }
    if (seen.has(line.transactionId)) continue;
    seen.add(line.transactionId);
    out.push(line);
  }
  return out;
}
