/**
 * Home / Settings money aggregates: balances, period I/E/T lines, last txn dates.
 * One full-user money-column scan; callers request only what they need.
 */

import {
  computeRunningBalances,
  signedDeltaForAccount,
  type LedgerDeltaInput,
} from '@/domain/money';
import type { TransactionType } from '@/domain/transactions';

import type { Account } from './accounts';
import type { AppDatabase } from './db';
import { TX_ORDER } from './transactionTypes';

/** One account’s signed line for Home period I/E/Inv/T aggregation. */
export type AccountPeriodStatLine = {
  accountId: string;
  type: TransactionType;
  deltaMinor: number;
  transactionDate: string;
  /** Live category investment flag (expense); false when missing / income / transfer. */
  categoryIsInvestment: boolean;
  transactionId?: string;
};

export type HomeAccountMoneyData = {
  balancesById: Map<string, number>;
  periodStatLines: AccountPeriodStatLine[];
  /** Newest ledger line’s date per account (same pass as balances). */
  lastTxnDateById: Map<string, string>;
  /** Whether that newest line is reconciled (Home Last-txn green). */
  lastTxnReconciledById: Map<string, boolean>;
};

type AccountMoneyNeeds = {
  balances: boolean;
  periodLines: boolean;
  lastDates: boolean;
};

/**
 * Slim columns for money aggregates (balances / period / last-date).
 * Omits tags, sms_body, masters FKs unused by Home/Settings balance math.
 */
export const TX_MONEY_SELECT = `
  SELECT id, transaction_date, transaction_time, sort_key, created_at,
         type, income_amount_minor, expense_amount_minor, transfer_amount_minor,
         outflow_account_id, inflow_account_id, category_id, is_reconciled
  FROM transactions
`;

export type TxMoneyRow = {
  id: string;
  transaction_date: string;
  transaction_time: string | null;
  sort_key: number;
  created_at: string;
  type: TransactionType;
  income_amount_minor: number;
  expense_amount_minor: number;
  transfer_amount_minor: number;
  outflow_account_id: string | null;
  inflow_account_id: string | null;
  category_id: string | null;
  is_reconciled: number;
};

export function moneyRowToDelta(row: TxMoneyRow): LedgerDeltaInput {
  return {
    id: row.id,
    transactionDate: row.transaction_date,
    transactionTime: row.transaction_time,
    sortKey: row.sort_key,
    createdAt: row.created_at,
    type: row.type,
    incomeAmountMinor: row.income_amount_minor,
    expenseAmountMinor: row.expense_amount_minor,
    transferAmountMinor: row.transfer_amount_minor,
    outflowAccountId: row.outflow_account_id,
    inflowAccountId: row.inflow_account_id,
  };
}

async function loadUserMoneyRows(
  db: AppDatabase,
  userId: string,
): Promise<TxMoneyRow[]> {
  return db.getAllAsync<TxMoneyRow>(
    `${TX_MONEY_SELECT} WHERE user_id = ? ${TX_ORDER}`,
    userId,
  );
}

/**
 * Walk user txs once. Callers request only what they need so Settings
 * balance cards do not allocate period lines, and vice versa.
 */
function aggregateAccountMoneyFromRows(
  rows: TxMoneyRow[],
  accounts: Account[],
  needs: AccountMoneyNeeds,
  investmentByCategoryId: ReadonlyMap<string, boolean> = new Map(),
): HomeAccountMoneyData {
  const balancesById = new Map<string, number>();
  const periodStatLines: AccountPeriodStatLine[] = [];
  const lastTxnDateById = new Map<string, string>();
  const lastTxnReconciledById = new Map<string, boolean>();

  if (accounts.length === 0) {
    return {
      balancesById,
      periodStatLines,
      lastTxnDateById,
      lastTxnReconciledById,
    };
  }

  const byId = new Map(accounts.map((a) => [a.id, a]));
  /** Ledger-order deltas per account — only when balances are requested. */
  const deltasByAccount = needs.balances
    ? new Map<string, LedgerDeltaInput[]>()
    : null;

  for (const row of rows) {
    const delta = moneyRowToDelta(row);
    const categoryIsInvestment =
      delta.type === 'expense' &&
      row.category_id != null &&
      investmentByCategoryId.get(row.category_id) === true;
    const seen = new Set<string>();
    for (const accountId of [delta.outflowAccountId, delta.inflowAccountId]) {
      if (!accountId || seen.has(accountId)) continue;
      seen.add(accountId);
      const account = byId.get(accountId);
      if (!account) continue;

      if (deltasByAccount) {
        let bucket = deltasByAccount.get(accountId);
        if (!bucket) {
          bucket = [];
          deltasByAccount.set(accountId, bucket);
        }
        bucket.push(delta);
      }

      if (needs.periodLines) {
        periodStatLines.push({
          accountId,
          type: delta.type,
          deltaMinor: signedDeltaForAccount(delta, accountId),
          transactionDate: delta.transactionDate,
          categoryIsInvestment,
          transactionId: row.id,
        });
      }

      if (needs.lastDates) {
        // Rows are TX_ORDER ASC — last write per account is the newest line
        // (date + time + sort_key + created_at), not max(date) alone.
        lastTxnDateById.set(accountId, delta.transactionDate);
        lastTxnReconciledById.set(accountId, row.is_reconciled === 1);
      }
    }
  }

  if (deltasByAccount) {
    for (const account of accounts) {
      const relevant = deltasByAccount.get(account.id) ?? [];
      const { currentBalanceMinor } = computeRunningBalances(
        account.openingBalanceMinor,
        account.id,
        relevant,
      );
      balancesById.set(account.id, currentBalanceMinor);
    }
  }

  return {
    balancesById,
    periodStatLines,
    lastTxnDateById,
    lastTxnReconciledById,
  };
}

async function loadInvestmentFlagsByCategoryId(
  db: AppDatabase,
  userId: string,
  categoryIds: string[],
): Promise<Map<string, boolean>> {
  const map = new Map<string, boolean>();
  const ids = [...new Set(categoryIds.filter(Boolean))];
  if (ids.length === 0) return map;
  const placeholders = ids.map(() => '?').join(', ');
  const rows = await db.getAllAsync<{ id: string; is_investment: number }>(
    `SELECT id, is_investment FROM categories
     WHERE user_id = ? AND id IN (${placeholders})`,
    userId,
    ...ids,
  );
  for (const r of rows) {
    map.set(r.id, r.is_investment === 1);
  }
  return map;
}

/**
 * Single SQLite read → current balances + period stat lines (Home).
 */
export async function listHomeAccountMoneyData(
  db: AppDatabase,
  userId: string,
  accounts: Account[],
): Promise<HomeAccountMoneyData> {
  if (accounts.length === 0) {
    return {
      balancesById: new Map(),
      periodStatLines: [],
      lastTxnDateById: new Map(),
      lastTxnReconciledById: new Map(),
    };
  }
  const rows = await loadUserMoneyRows(db, userId);
  const investmentByCategoryId = await loadInvestmentFlagsByCategoryId(
    db,
    userId,
    rows
      .filter((r) => r.type === 'expense' && r.category_id)
      .map((r) => r.category_id as string),
  );
  return aggregateAccountMoneyFromRows(
    rows,
    accounts,
    {
      balances: true,
      periodLines: true,
      lastDates: true,
    },
    investmentByCategoryId,
  );
}

/**
 * Current balances only (Settings account cards). Skips period-line work.
 */
export async function listAccountCurrentBalances(
  db: AppDatabase,
  userId: string,
  accounts: Account[],
): Promise<Map<string, number>> {
  if (accounts.length === 0) return new Map();
  const rows = await loadUserMoneyRows(db, userId);
  return aggregateAccountMoneyFromRows(rows, accounts, {
    balances: true,
    periodLines: false,
    lastDates: false,
  }).balancesById;
}

/**
 * Settings accounts: balances + last txn date in one full-user scan.
 */
export async function listAccountBalancesAndLastDates(
  db: AppDatabase,
  userId: string,
  accounts: Account[],
): Promise<{
  balancesById: Map<string, number>;
  lastTxnDateById: Map<string, string>;
}> {
  if (accounts.length === 0) {
    return { balancesById: new Map(), lastTxnDateById: new Map() };
  }
  const rows = await loadUserMoneyRows(db, userId);
  const money = aggregateAccountMoneyFromRows(rows, accounts, {
    balances: true,
    periodLines: false,
    lastDates: true,
  });
  return {
    balancesById: money.balancesById,
    lastTxnDateById: money.lastTxnDateById,
  };
}

/**
 * Period I/E/T lines only. Skips running-balance work.
 * Prefer {@link listHomeAccountMoneyData} when balances are needed too.
 * UI filters by selected period ISO range.
 */
export async function listAccountPeriodStatLines(
  db: AppDatabase,
  userId: string,
  accounts: Account[],
): Promise<AccountPeriodStatLine[]> {
  if (accounts.length === 0) return [];
  const rows = await loadUserMoneyRows(db, userId);
  return aggregateAccountMoneyFromRows(rows, accounts, {
    balances: false,
    periodLines: true,
    lastDates: false,
  }).periodStatLines;
}
