/**
 * Storage → domain inputs for Cards tab (credit-card status).
 * Read-only; no statement tables. Maps accounts + txs, then pure domain builds.
 *
 * Hub load uses one multi-account **slim** transaction query (status fields only).
 * Statement context loads ledger once and derives status from the same walk.
 */

import {
  buildCreditCardStatus,
  type CreditCardStatusAccountInput,
  type CreditCardStatusResult,
  type CreditCardStatusTxInput,
} from '@/domain/creditCardStatus';
import { loadAndApplyCashbackCapsToCreditCardStatus } from '@/features/cashbackCap';
import { resolveRewardPointValuePaise } from '@/features/rewardConversion';
import {
  DEFAULT_DATE_DISPLAY_FORMAT,
  DEFAULT_FY_START_MONTH,
  todayIsoLocal,
  type DateDisplayFormat,
} from '@/domain/dates';
import {
  DEFAULT_AMOUNT_DISPLAY_FORMAT,
  type AmountDisplayFormat,
} from '@/domain/money';

import type { Account } from './accounts';
import type { AppDatabase } from './db';
import { getUserProfile } from './profile';
import {
  getAccountLedger,
  type AccountLedger,
  type Transaction,
} from './transactions';

type AccountRow = {
  id: string;
  user_id: string;
  name: string;
  type: string | null;
  is_credit_card?: number | null;
  opening_balance_minor: number;
  opening_as_of_date: string;
  credit_limit_minor: number | null;
  billing_cycle_day: number | null;
  payment_due_day: number | null;
  minimum_balance_minor?: number | null;
  color_hex: string | null;
  icon: string | null;
  sort_order: number | null;
  reward_point_value_paise?: number | null;
  is_archived: number;
  created_at: string;
  updated_at: string;
};

/** Slim columns for credit-card status engine (no tags / sms / masters). */
type StatusTxRow = {
  id: string;
  transaction_date: string;
  type: 'income' | 'expense' | 'transfer';
  expense_amount_minor: number;
  income_amount_minor: number;
  transfer_amount_minor: number;
  outflow_account_id: string | null;
  inflow_account_id: string | null;
  cashback_percent_bp: number;
  reward_point_value_paise: number;
};

function mapAccountRow(row: AccountRow): Account {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    type: row.type,
    isCreditCard: row.is_credit_card === 1,
    openingBalanceMinor: row.opening_balance_minor,
    openingAsOfDate: row.opening_as_of_date,
    creditLimitMinor: row.credit_limit_minor,
    billingCycleDay: row.billing_cycle_day,
    paymentDueDay: row.payment_due_day,
    minimumBalanceMinor: row.minimum_balance_minor ?? null,
    colorHex: row.color_hex,
    icon: row.icon,
    sortOrder: row.sort_order,
    rewardPointValuePaise: resolveRewardPointValuePaise(
      row.reward_point_value_paise,
    ),
    isArchived: row.is_archived === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Credit-card behaviour accounts: active first (sort order), then archived.
 * Includes archived so Cards hub can show a collapsed Archive section.
 */
export async function listCreditCardAccounts(
  db: AppDatabase,
  userId: string,
): Promise<Account[]> {
  const rows = await db.getAllAsync<AccountRow>(
    `SELECT a.*,
       COALESCE(t.is_credit_card, 0) AS is_credit_card
     FROM accounts a
     LEFT JOIN account_types t
       ON t.user_id = a.user_id AND t.name = a.type
     WHERE a.user_id = ?
       AND COALESCE(t.is_credit_card, 0) = 1
     ORDER BY
       a.is_archived ASC,
       CASE WHEN a.sort_order IS NULL THEN 1 ELSE 0 END,
       a.sort_order ASC,
       lower(a.name) ASC`,
    userId,
  );
  return rows.map(mapAccountRow);
}

export function mapAccountToStatusInput(
  account: Account,
): CreditCardStatusAccountInput {
  return {
    id: account.id,
    name: account.name,
    icon: account.icon,
    isArchived: account.isArchived,
    openingBalanceMinor: account.openingBalanceMinor,
    openingAsOfDate: account.openingAsOfDate,
    creditLimitMinor: account.creditLimitMinor,
    billingCycleDay: account.billingCycleDay,
    paymentDueDay: account.paymentDueDay,
  };
}

export function mapTxToStatusInput(
  tx: Pick<
    Transaction,
    | 'id'
    | 'transactionDate'
    | 'type'
    | 'expenseAmountMinor'
    | 'incomeAmountMinor'
    | 'transferAmountMinor'
    | 'outflowAccountId'
    | 'inflowAccountId'
    | 'cashbackPercentBp'
    | 'rewardPointValuePaise'
  >,
): CreditCardStatusTxInput {
  return {
    id: tx.id,
    transactionDate: tx.transactionDate,
    type: tx.type,
    expenseAmountMinor: tx.expenseAmountMinor,
    incomeAmountMinor: tx.incomeAmountMinor,
    transferAmountMinor: tx.transferAmountMinor,
    outflowAccountId: tx.outflowAccountId,
    inflowAccountId: tx.inflowAccountId,
    cashbackPercentBp: tx.cashbackPercentBp ?? 0,
    rewardPointValuePaise: resolveRewardPointValuePaise(
      tx.rewardPointValuePaise,
    ),
  };
}

function mapStatusTxRow(row: StatusTxRow): CreditCardStatusTxInput {
  return {
    id: row.id,
    transactionDate: row.transaction_date,
    type: row.type,
    expenseAmountMinor: row.expense_amount_minor,
    incomeAmountMinor: row.income_amount_minor,
    transferAmountMinor: row.transfer_amount_minor,
    outflowAccountId: row.outflow_account_id,
    inflowAccountId: row.inflow_account_id,
    cashbackPercentBp: row.cashback_percent_bp,
    rewardPointValuePaise: resolveRewardPointValuePaise(
      row.reward_point_value_paise,
    ),
  };
}

/**
 * One multi-account slim read of status-relevant transaction columns.
 * Rows touching any listed account id (outflow or inflow).
 */
async function loadStatusTxsForAccounts(
  db: AppDatabase,
  userId: string,
  accountIds: readonly string[],
): Promise<Map<string, CreditCardStatusTxInput[]>> {
  const byAccount = new Map<string, CreditCardStatusTxInput[]>();
  for (const id of accountIds) {
    byAccount.set(id, []);
  }
  if (accountIds.length === 0) return byAccount;

  const placeholders = accountIds.map(() => '?').join(',');
  const rows = await db.getAllAsync<StatusTxRow>(
    `SELECT id, transaction_date, type,
            expense_amount_minor, income_amount_minor, transfer_amount_minor,
            outflow_account_id, inflow_account_id, cashback_percent_bp,
            reward_point_value_paise
     FROM transactions
     WHERE user_id = ?
       AND (
         outflow_account_id IN (${placeholders})
         OR inflow_account_id IN (${placeholders})
       )
     ORDER BY transaction_date ASC,
              CASE WHEN transaction_time IS NULL THEN 0 ELSE 1 END,
              transaction_time ASC,
              sort_key ASC,
              created_at ASC`,
    userId,
    ...accountIds,
    ...accountIds,
  );

  const idSet = new Set(accountIds);
  for (const row of rows) {
    const tx = mapStatusTxRow(row);
    const seen = new Set<string>();
    for (const accountId of [tx.outflowAccountId, tx.inflowAccountId]) {
      if (!accountId || !idSet.has(accountId) || seen.has(accountId)) continue;
      seen.add(accountId);
      byAccount.get(accountId)!.push(tx);
    }
  }
  return byAccount;
}

export type CreditCardStatusLoadResult = {
  cards: CreditCardStatusResult[];
  currencySymbol: string;
  dateDisplayFormat: DateDisplayFormat;
  amountDisplayFormat: AmountDisplayFormat;
  todayIso: string;
};

/**
 * Load all credit cards + slim ledgers, build domain status snapshots.
 * Incomplete cards still included (hub badge row).
 * Single multi-account query — not sequential full-history wide reads.
 */
export async function loadCreditCardStatusList(
  db: AppDatabase,
  userId: string,
  todayIso: string = todayIsoLocal(),
): Promise<CreditCardStatusLoadResult> {
  const [accounts, profile] = await Promise.all([
    listCreditCardAccounts(db, userId),
    getUserProfile(db, userId),
  ]);

  const txsByAccount = await loadStatusTxsForAccounts(
    db,
    userId,
    accounts.map((a) => a.id),
  );

  const cards: CreditCardStatusResult[] = [];
  const fyStartMonth = profile?.fyStartMonth ?? DEFAULT_FY_START_MONTH;
  for (const account of accounts) {
    const txs = txsByAccount.get(account.id) ?? [];
    let status = buildCreditCardStatus(
      mapAccountToStatusInput(account),
      txs,
      todayIso,
    );
    status = await loadAndApplyCashbackCapsToCreditCardStatus({
      db,
      userId,
      accountId: account.id,
      billingCycleDay: account.billingCycleDay,
      fyStartMonth,
      todayIso,
      status,
      txs,
    });
    cards.push(status);
  }

  return {
    cards,
    currencySymbol: profile?.currencySymbol ?? '₹',
    dateDisplayFormat: profile?.dateDisplayFormat ?? DEFAULT_DATE_DISPLAY_FORMAT,
    amountDisplayFormat:
      profile?.amountDisplayFormat ?? DEFAULT_AMOUNT_DISPLAY_FORMAT,
    todayIso,
  };
}

/**
 * One account’s status for detail. Returns null if not found or not a card.
 * Slim single-account status columns (no tags / sms body).
 */
export async function loadCreditCardStatusForAccount(
  db: AppDatabase,
  userId: string,
  accountId: string,
  todayIso: string = todayIsoLocal(),
): Promise<{
  status: CreditCardStatusResult;
  currencySymbol: string;
  dateDisplayFormat: DateDisplayFormat;
  amountDisplayFormat: AmountDisplayFormat;
  todayIso: string;
} | null> {
  const accounts = await listCreditCardAccounts(db, userId);
  const account = accounts.find((a) => a.id === accountId);
  if (!account) return null;

  const [txsByAccount, profile] = await Promise.all([
    loadStatusTxsForAccounts(db, userId, [account.id]),
    getUserProfile(db, userId),
  ]);

  const txs = txsByAccount.get(account.id) ?? [];
  const fyStartMonth = profile?.fyStartMonth ?? DEFAULT_FY_START_MONTH;
  let status = buildCreditCardStatus(
    mapAccountToStatusInput(account),
    txs,
    todayIso,
  );
  status = await loadAndApplyCashbackCapsToCreditCardStatus({
    db,
    userId,
    accountId: account.id,
    billingCycleDay: account.billingCycleDay,
    fyStartMonth,
    todayIso,
    status,
    txs,
  });

  return {
    status,
    currencySymbol: profile?.currencySymbol ?? '₹',
    dateDisplayFormat: profile?.dateDisplayFormat ?? DEFAULT_DATE_DISPLAY_FORMAT,
    amountDisplayFormat:
      profile?.amountDisplayFormat ?? DEFAULT_AMOUNT_DISPLAY_FORMAT,
    todayIso,
  };
}

export type CreditCardStatementContext = {
  ledger: AccountLedger;
  status: CreditCardStatusResult;
  currencySymbol: string;
  dateDisplayFormat: DateDisplayFormat;
  amountDisplayFormat: AmountDisplayFormat;
  todayIso: string;
};

/**
 * One coordinated load for statement UI: full ledger presentation + status
 * derived from the same transaction walk (no second history query).
 * Returns null if account missing or not a credit card.
 */
export async function loadCreditCardStatementContext(
  db: AppDatabase,
  userId: string,
  accountId: string,
  todayIso: string = todayIsoLocal(),
): Promise<CreditCardStatementContext | null> {
  // Single full-account transaction walk (ledger) → status from same lines.
  const [ledger, profile] = await Promise.all([
    getAccountLedger(db, userId, accountId),
    getUserProfile(db, userId),
  ]);
  if (!ledger || !ledger.account.isCreditCard) return null;

  const txs = ledger.lines.map(mapTxToStatusInput);
  const fyStartMonth = profile?.fyStartMonth ?? DEFAULT_FY_START_MONTH;
  let status = buildCreditCardStatus(
    mapAccountToStatusInput(ledger.account),
    txs,
    todayIso,
  );
  status = await loadAndApplyCashbackCapsToCreditCardStatus({
    db,
    userId,
    accountId: ledger.account.id,
    billingCycleDay: ledger.account.billingCycleDay,
    fyStartMonth,
    todayIso,
    status,
    txs,
  });

  return {
    ledger,
    status,
    currencySymbol: profile?.currencySymbol ?? '₹',
    dateDisplayFormat: profile?.dateDisplayFormat ?? DEFAULT_DATE_DISPLAY_FORMAT,
    amountDisplayFormat:
      profile?.amountDisplayFormat ?? DEFAULT_AMOUNT_DISPLAY_FORMAT,
    todayIso,
  };
}
