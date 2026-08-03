/**
 * Storage → domain inputs for Cards tab (credit-card status).
 * Read-only; no statement tables. Maps accounts + txs, then pure domain builds.
 */

import {
  buildCreditCardStatus,
  type CreditCardStatusAccountInput,
  type CreditCardStatusResult,
  type CreditCardStatusTxInput,
} from '@/domain/creditCardStatus';
import {
  DEFAULT_DATE_DISPLAY_FORMAT,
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
  listTransactionsForAccount,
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
  color_hex: string | null;
  icon: string | null;
  sort_order: number | null;
  is_archived: number;
  created_at: string;
  updated_at: string;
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
    colorHex: row.color_hex,
    icon: row.icon,
    sortOrder: row.sort_order,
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
  tx: Transaction,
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
    cashbackPercentBp: tx.cashbackPercentBp,
  };
}

export type CreditCardStatusLoadResult = {
  cards: CreditCardStatusResult[];
  currencySymbol: string;
  dateDisplayFormat: DateDisplayFormat;
  amountDisplayFormat: AmountDisplayFormat;
  todayIso: string;
};

/**
 * Load all credit cards + ledger, build domain status snapshots.
 * Incomplete cards still included (hub badge row).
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

  const cards: CreditCardStatusResult[] = [];
  for (const account of accounts) {
    const txs = await listTransactionsForAccount(db, userId, account.id);
    cards.push(
      buildCreditCardStatus(
        mapAccountToStatusInput(account),
        txs.map(mapTxToStatusInput),
        todayIso,
      ),
    );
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

  const [txs, profile] = await Promise.all([
    listTransactionsForAccount(db, userId, account.id),
    getUserProfile(db, userId),
  ]);

  return {
    status: buildCreditCardStatus(
      mapAccountToStatusInput(account),
      txs.map(mapTxToStatusInput),
      todayIso,
    ),
    currencySymbol: profile?.currencySymbol ?? '₹',
    dateDisplayFormat: profile?.dateDisplayFormat ?? DEFAULT_DATE_DISPLAY_FORMAT,
    amountDisplayFormat:
      profile?.amountDisplayFormat ?? DEFAULT_AMOUNT_DISPLAY_FORMAT,
    todayIso,
  };
}
