/**
 * F5 — One shared credit-card fixture through getAccountLedger AND
 * buildCreditCardStatus. Documents the sign the code actually uses.
 * In-memory SQL stand-in; does not invent a second polarity.
 */

import { buildCreditCardStatus } from '@/domain/creditCardStatus';

import { mapTxToStatusInput } from '../creditCardStatus';
import type { AppDatabase } from '../db';
import { getAccountLedger } from '../transactionLedger';

type Row = Record<string, unknown>;

/** Post-v19 stored opening: cash-flow signed (negative = debt). */
const OPENING_CASHFLOW_MINOR = -50_000;
const EXPENSE_MINOR = 2_000;
const PAYMENT_MINOR = 1_500;
/** Ledger running cash-flow after both txs. */
const EXPECTED_LEDGER_CASHFLOW_MINOR = -50_500;
/** Cards hub outstanding: positive debt (−cash-flow). */
const EXPECTED_OUTSTANDING_MINOR = 50_500;

function createMemoryDb() {
  const accounts: Row[] = [
    {
      id: 'card-1',
      user_id: 'user-1',
      name: 'Axis',
      type: 'Credit card',
      is_credit_card: 1,
      opening_balance_minor: OPENING_CASHFLOW_MINOR,
      opening_as_of_date: '2026-01-01',
      credit_limit_minor: 100_000,
      billing_cycle_day: 13,
      payment_due_day: 18,
      color_hex: null,
      icon: null,
      sort_order: 0,
      is_archived: 0,
      created_at: 't',
      updated_at: 't',
    },
    {
      id: 'bank-1',
      user_id: 'user-1',
      name: 'HDFC',
      type: 'Bank',
      is_credit_card: 0,
      opening_balance_minor: 0,
      opening_as_of_date: '2026-01-01',
      credit_limit_minor: null,
      billing_cycle_day: null,
      payment_due_day: null,
      color_hex: null,
      icon: null,
      sort_order: 1,
      is_archived: 0,
      created_at: 't',
      updated_at: 't',
    },
  ];
  const transactions: Row[] = [
    {
      id: 'tx-exp',
      user_id: 'user-1',
      display_id: 'T-000001',
      transaction_date: '2026-01-20',
      transaction_time: null,
      sort_key: 1,
      type: 'expense',
      income_amount_minor: 0,
      expense_amount_minor: EXPENSE_MINOR,
      transfer_amount_minor: 0,
      outflow_account_id: 'card-1',
      inflow_account_id: null,
      category_id: null,
      subcategory_id: null,
      payment_mode_id: null,
      payee_id: null,
      remarks: null,
      cashback_percent_bp: 0,
      cashback_rate_set: 0,
      linked_transaction_id: null,
      is_reconciled: 0,
      status: 'manual',
      sms_body: null,
      recurring_template_id: null,
      created_at: 't',
      updated_at: 't',
    },
    {
      id: 'tx-pay',
      user_id: 'user-1',
      display_id: 'T-000002',
      transaction_date: '2026-02-20',
      transaction_time: null,
      sort_key: 1,
      type: 'transfer',
      income_amount_minor: 0,
      expense_amount_minor: 0,
      transfer_amount_minor: PAYMENT_MINOR,
      outflow_account_id: 'bank-1',
      inflow_account_id: 'card-1',
      category_id: null,
      subcategory_id: null,
      payment_mode_id: null,
      payee_id: null,
      remarks: null,
      cashback_percent_bp: 0,
      cashback_rate_set: 0,
      linked_transaction_id: null,
      is_reconciled: 0,
      status: 'manual',
      sms_body: null,
      recurring_template_id: null,
      created_at: 't',
      updated_at: 't',
    },
  ];

  const db = {
    async getFirstAsync<T>(sql: string, ...params: unknown[]): Promise<T | null> {
      if (sql.includes('FROM accounts a') && sql.includes('WHERE a.id')) {
        const [accountId, userId] = params as [string, string];
        const row = accounts.find(
          (a) => a.id === accountId && a.user_id === userId,
        );
        return (row as T) ?? null;
      }
      return null;
    },
    async getAllAsync<T>(sql: string, ...params: unknown[]): Promise<T[]> {
      if (sql.includes('FROM transaction_tags')) {
        return [] as T[];
      }
      if (sql.includes('FROM transaction_attachments')) {
        return [] as T[];
      }
      if (
        sql.includes('FROM transactions') &&
        sql.includes('linked_transaction_id IS NOT NULL')
      ) {
        return [] as T[];
      }
      if (sql.includes('FROM accounts') && sql.includes('IN (')) {
        const userId = params[0] as string;
        const ids = params.slice(1) as string[];
        return accounts
          .filter((a) => a.user_id === userId && ids.includes(a.id as string))
          .map((a) => ({
            id: a.id,
            name: a.name,
            icon: a.icon,
            type: a.type,
            is_archived: a.is_archived ?? 0,
          })) as T[];
      }
      if (
        sql.includes('FROM transactions') &&
        (sql.includes('outflow_account_id') || sql.includes('inflow_account_id'))
      ) {
        const [userId, accountId] = params as [string, string];
        return transactions.filter(
          (t) =>
            t.user_id === userId &&
            (t.outflow_account_id === accountId ||
              t.inflow_account_id === accountId),
        ) as T[];
      }
      return [] as T[];
    },
  };

  return { db: db as unknown as AppDatabase };
}

describe('credit-card ledger vs Cards hub sign (F5)', () => {
  /**
   * Product sign the code uses (v19 + domain engine):
   * - SQLite `opening_balance_minor` is cash-flow signed: negative = debt.
   * - `getAccountLedger.currentBalanceMinor` keeps that cash-flow running total.
   * - `buildCreditCardStatus.outstandingMinor` is positive debt (−cash-flow).
   * - `outstandingDisplayMinor` equals the ledger current balance.
   */
  it('same fixture: ledger cash-flow equals Cards outstandingDisplay', async () => {
    const { db } = createMemoryDb();
    const ledger = await getAccountLedger(db, 'user-1', 'card-1');
    expect(ledger).not.toBeNull();
    expect(ledger!.openingBalanceMinor).toBe(OPENING_CASHFLOW_MINOR);
    expect(ledger!.currentBalanceMinor).toBe(EXPECTED_LEDGER_CASHFLOW_MINOR);

    const status = buildCreditCardStatus(
      {
        id: ledger!.account.id,
        name: ledger!.account.name,
        icon: ledger!.account.icon,
        isArchived: ledger!.account.isArchived,
        openingBalanceMinor: ledger!.account.openingBalanceMinor,
        openingAsOfDate: ledger!.account.openingAsOfDate,
        creditLimitMinor: ledger!.account.creditLimitMinor,
        billingCycleDay: ledger!.account.billingCycleDay,
        paymentDueDay: ledger!.account.paymentDueDay,
      },
      ledger!.lines.map(mapTxToStatusInput),
      '2026-03-20',
    );

    expect(status.outstandingMinor).toBe(EXPECTED_OUTSTANDING_MINOR);
    expect(status.outstandingDisplayMinor).toBe(EXPECTED_LEDGER_CASHFLOW_MINOR);
    expect(status.outstandingDisplayMinor).toBe(ledger!.currentBalanceMinor);
    expect(status.outstandingMinor).toBe(-ledger!.currentBalanceMinor);
  });
});
