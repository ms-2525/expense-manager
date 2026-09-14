/**
 * Cashback rates report — which % was used, how many times, by
 * category/subcategory and payee × account. Amounts stay on the earn report.
 */

import {
  ANALYSIS_NONE_LABELS,
  ANALYSIS_NONE_SUBCATEGORY_NAME,
  cashbackEffectiveBp,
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

/** Synthetic id for “No payment mode” (not a master id). */
export const ANALYSIS_NONE_PAYMENT_MODE_ID = '__no_payment_mode__';

export type CashbackRatesAccountCol = {
  id: string;
  name: string;
  icon: string | null;
};

export type CashbackRateUsage = {
  percentBp: number;
  /** Resolved paise per point (100 = ₹1.00) — the other half of the pair. */
  rewardPointValuePaise: number;
  txnCount: number;
};

export type CashbackRatesCell = {
  accountId: string;
  rates: CashbackRateUsage[];
  /** Non-transfer window txns on this account in the row’s bucket (incl. 0%). */
  totalTxnCount: number;
  /** Blank-rate txns (card statement doorway). Omitted when 0. */
  noRateTxnCount?: number;
};

/** Card statement → Cashback rates matrix label for blank % spends. */
export const CASHBACK_RATES_NO_RATE_LABEL = 'No Cashback Rate';

export type BuildCashbackRatesReportOptions = {
  /** Card statement doorway — per category/sub “No Cashback Rate” counts. */
  includeNoRateByCategory?: boolean;
  /** With includeNoRateByCategory, always show this account column. */
  pinnedAccountId?: string | null;
  /**
   * Flag on: `%` desc → effective desc → count desc. Omit / false: today's
   * `%` desc then count. The UI host reads the feature flag.
   */
  rewardConversionSort?: boolean;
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

export type CashbackRatesModeRow = {
  paymentModeId: string;
  paymentModeName: string;
  cells: CashbackRatesCell[];
};

export type CashbackRatesPayeeRow = {
  payeeId: string;
  payeeName: string;
  payeeIcon: string | null;
  cells: CashbackRatesCell[];
  modeRows: CashbackRatesModeRow[];
};

export type CashbackRatesReport = {
  columns: CashbackRatesColumn[];
  categoryRows: CashbackRatesCategoryRow[];
  payeeRows: CashbackRatesPayeeRow[];
};

export type CashbackRateLineFilter = {
  accountIds: readonly string[];
  /** Exact % tap. `null` = row tap (cashback and explicit 0%; not blank). */
  percentBp: number | null;
  /** Exact pair tap — with `percentBp`, match this point value too. */
  rewardPointValuePaise?: number;
  /** Blank % only — not explicit 0%. */
  noRateOnly?: boolean;
  startIso: string;
  endIso: string;
  categoryId?: string | null;
  subcategoryId?: string | null;
  payeeId?: string | null;
  paymentModeId?: string | null;
};

type RateMap = Map<string, CashbackRateUsage>;
type CountMap = Map<string, number>;

function rateMapKey(percentBp: number, rewardPointValuePaise: number): string {
  return `${percentBp}|${rewardPointValuePaise}`;
}

function addRate(
  map: RateMap,
  percentBp: number,
  rewardPointValuePaise: number,
): void {
  const key = rateMapKey(percentBp, rewardPointValuePaise);
  const prev = map.get(key);
  if (prev) {
    prev.txnCount += 1;
    return;
  }
  map.set(key, { percentBp, rewardPointValuePaise, txnCount: 1 });
}

function addCount(map: CountMap, accountId: string): void {
  map.set(accountId, (map.get(accountId) ?? 0) + 1);
}

function usagesFrom(
  map: RateMap,
  rewardConversionSort: boolean,
): CashbackRateUsage[] {
  return [...map.values()].sort((a, b) => {
    if (b.percentBp !== a.percentBp) return b.percentBp - a.percentBp;
    if (rewardConversionSort) {
      const aEffective = cashbackEffectiveBp(
        a.percentBp,
        a.rewardPointValuePaise,
      );
      const bEffective = cashbackEffectiveBp(
        b.percentBp,
        b.rewardPointValuePaise,
      );
      if (bEffective !== aEffective) return bEffective - aEffective;
    }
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
  rewardConversionSort: boolean,
  noRateByAccount?: CountMap,
): CashbackRatesCell[] {
  return columns.map((col) => {
    const noRateTxnCount = noRateByAccount?.get(col.accountId) ?? 0;
    return {
      accountId: col.accountId,
      rates: usagesFrom(
        byAccount.get(col.accountId) ?? emptyRateMap(),
        rewardConversionSort,
      ),
      totalTxnCount: totalsByAccount.get(col.accountId) ?? 0,
      ...(noRateTxnCount > 0 ? { noRateTxnCount } : {}),
    };
  });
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
    if (line.cashbackPercentBp == null) continue;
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
  options?: BuildCashbackRatesReportOptions,
): CashbackRatesReport {
  const includeNoRate = options?.includeNoRateByCategory === true;
  const pinnedAccountId = options?.pinnedAccountId?.trim() || null;
  const rewardConversionSort = options?.rewardConversionSort === true;

  const qualified = qualifyingLines(lines, window);
  const usedIds = new Set(qualified.map((l) => l.accountId as string));
  let columns: CashbackRatesColumn[] = accounts
    .filter((a) => usedIds.has(a.id))
    .map((a) => ({
      accountId: a.id,
      accountName: a.name,
      accountIcon: a.icon,
    }));

  if (
    includeNoRate &&
    pinnedAccountId != null &&
    !columns.some((c) => c.accountId === pinnedAccountId)
  ) {
    const pinned = accounts.find((a) => a.id === pinnedAccountId);
    if (pinned) {
      columns = [
        ...columns,
        {
          accountId: pinned.id,
          accountName: pinned.name,
          accountIcon: pinned.icon,
        },
      ];
    }
  }

  type SubAcc = Map<string, RateMap>;
  type SubBucket = {
    subcategoryId: string;
    subcategoryName: string;
    subcategoryIcon: string | null;
    byAccount: SubAcc;
    totalsByAccount: CountMap;
    noRateByAccount: CountMap;
  };
  type CatBucket = {
    categoryId: string;
    categoryName: string;
    categoryIcon: string | null;
    byAccount: Map<string, RateMap>;
    totalsByAccount: CountMap;
    noRateByAccount: CountMap;
    subs: Map<string, SubBucket>;
  };
  type PayeeBucket = {
    payeeId: string;
    payeeName: string;
    payeeIcon: string | null;
    byAccount: Map<string, RateMap>;
    totalsByAccount: CountMap;
    modes: Map<
      string,
      {
        paymentModeId: string;
        paymentModeName: string;
        byAccount: SubAcc;
        totalsByAccount: CountMap;
      }
    >;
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

  const ensureCategory = (line: AnalysisLine): CatBucket => {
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
        noRateByAccount: new Map(),
        subs: new Map(),
      };
      cats.set(catId, cat);
    } else if (!cat.categoryIcon && line.categoryIcon) {
      cat.categoryIcon = line.categoryIcon;
    }
    return cat;
  };

  const ensureSub = (cat: CatBucket, line: AnalysisLine): SubBucket => {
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
        noRateByAccount: new Map(),
      };
      cat.subs.set(subId, sub);
    } else if (line.subcategoryId && !sub.subcategoryIcon && line.subcategoryIcon) {
      sub.subcategoryIcon = line.subcategoryIcon;
    }
    return sub;
  };

  for (const line of qualified) {
    const percentBp = line.cashbackPercentBp;
    if (percentBp == null) continue;
    const accountId = line.accountId as string;
    const value = line.rewardPointValuePaise;
    const cat = ensureCategory(line);
    addRate(accountRates(cat.byAccount, accountId), percentBp, value);

    const sub = ensureSub(cat, line);
    addRate(accountRates(sub.byAccount, accountId), percentBp, value);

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
        modes: new Map(),
      };
      payees.set(payeeId, payee);
    }
    addRate(accountRates(payee.byAccount, accountId), percentBp, value);

    const modeId = line.paymentModeId ?? ANALYSIS_NONE_PAYMENT_MODE_ID;
    const modeName = line.paymentModeId
      ? (line.paymentModeName ?? '')
      : ANALYSIS_NONE_LABELS.paymentMode;
    let mode = payee.modes.get(modeId);
    if (!mode) {
      mode = {
        paymentModeId: modeId,
        paymentModeName: modeName,
        byAccount: new Map(),
        totalsByAccount: new Map(),
      };
      payee.modes.set(modeId, mode);
    }
    addRate(accountRates(mode.byAccount, accountId), percentBp, value);
  }

  const columnIds = new Set(columns.map((c) => c.accountId));
  if (includeNoRate) {
    const seenNoRate = new Set<string>();
    for (const line of linesInAnalysisWindow(lines, window)) {
      if (line.type === 'transfer') continue;
      if (line.cashbackPercentBp !== null) continue;
      const accountId = line.accountId;
      if (accountId == null || accountId === '') continue;
      if (pinnedAccountId != null && accountId !== pinnedAccountId) continue;
      if (pinnedAccountId == null && !columnIds.has(accountId)) continue;
      if (seenNoRate.has(line.transactionId)) continue;
      seenNoRate.add(line.transactionId);

      const cat = ensureCategory(line);
      addCount(cat.noRateByAccount, accountId);
      const sub = ensureSub(cat, line);
      addCount(sub.noRateByAccount, accountId);
    }
  }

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
    if (payee) {
      addCount(payee.totalsByAccount, accountId);
      const mode = payee.modes.get(
        line.paymentModeId ?? ANALYSIS_NONE_PAYMENT_MODE_ID,
      );
      if (mode) addCount(mode.totalsByAccount, accountId);
    }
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
            rewardConversionSort,
            includeNoRate ? sub.noRateByAccount : undefined,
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
        cells: cellsFromAccountMaps(
          columns,
          cat.byAccount,
          cat.totalsByAccount,
          rewardConversionSort,
          includeNoRate ? cat.noRateByAccount : undefined,
        ),
        subRows,
      };
    })
    .sort((a, b) => nameSort(a.categoryName, b.categoryName));

  const payeeRows: CashbackRatesPayeeRow[] = [...payees.values()]
    .map((p) => {
      const modeRows: CashbackRatesModeRow[] = [...p.modes.values()]
        .map((mode) => ({
          paymentModeId: mode.paymentModeId,
          paymentModeName: mode.paymentModeName,
          cells: cellsFromAccountMaps(
            columns,
            mode.byAccount,
            mode.totalsByAccount,
            rewardConversionSort,
          ),
        }))
        .sort((a, b) => {
          const aNone = a.paymentModeId === ANALYSIS_NONE_PAYMENT_MODE_ID;
          const bNone = b.paymentModeId === ANALYSIS_NONE_PAYMENT_MODE_ID;
          if (aNone !== bNone) return aNone ? 1 : -1;
          return nameSort(a.paymentModeName, b.paymentModeName);
        });
      return {
        payeeId: p.payeeId,
        payeeName: p.payeeName,
        payeeIcon: p.payeeIcon,
        cells: cellsFromAccountMaps(
          columns,
          p.byAccount,
          p.totalsByAccount,
          rewardConversionSort,
        ),
        modeRows,
      };
    })
    .sort((a, b) => {
      const aNone = a.payeeId === ANALYSIS_NONE_PAYEE_ID;
      const bNone = b.payeeId === ANALYSIS_NONE_PAYEE_ID;
      if (aNone !== bNone) return aNone ? 1 : -1;
      return nameSort(a.payeeName, b.payeeName);
    });

  return { columns, categoryRows, payeeRows };
}

function rowHasRates(cells: readonly CashbackRatesCell[]): boolean {
  return cells.some(
    (c) => c.rates.length > 0 || (c.noRateTxnCount ?? 0) > 0,
  );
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
    .map((row) => {
      const cells = sliceCells(row.cells);
      const modeRows = row.modeRows
        .map((mode) => ({ ...mode, cells: sliceCells(mode.cells) }))
        .filter((mode) => rowHasRates(mode.cells));
      return { ...row, cells, modeRows };
    })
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
    if (filter.noRateOnly) {
      if (line.cashbackPercentBp !== null) continue;
    } else if (filter.percentBp != null) {
      if (line.cashbackPercentBp !== filter.percentBp) continue;
      if (
        filter.rewardPointValuePaise != null &&
        line.rewardPointValuePaise !== filter.rewardPointValuePaise
      ) {
        continue;
      }
    } else if (line.cashbackPercentBp == null) {
      // Row tap = cashback + explicit 0%, never blank %.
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
    if (filter.paymentModeId != null && filter.paymentModeId !== '') {
      if (filter.paymentModeId === ANALYSIS_NONE_PAYMENT_MODE_ID) {
        if (line.paymentModeId != null && line.paymentModeId !== '') continue;
      } else if (line.paymentModeId !== filter.paymentModeId) {
        continue;
      }
    }
    if (seen.has(line.transactionId)) continue;
    seen.add(line.transactionId);
    out.push(line);
  }
  return out;
}
