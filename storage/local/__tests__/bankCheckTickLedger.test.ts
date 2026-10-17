/**
 * The Bank check tick is read-time only.
 * A matching saved day ticks the top row of that calendar day, or the top row
 * of the latest earlier day when the bank day has no transaction. The shared
 * hand flag is never written, and deleting / restaling the day removes only
 * the Bank check reason.
 */

import { showsReconciledTick } from '@/domain/bankCheck';

import type { Account } from '../accounts';
import {
  readAccountLedgerMemoryCache,
  writeAccountLedgerMemoryCache,
} from '../accountLedgerMemoryCache';
import {
  deleteBankCheckDay,
  insertBankCheckDay,
  saveBankCheckDay,
} from '../bankCheckDays';
import type { AppDatabase } from '../db';
import { setTransactionReconciled } from '../transactionCrud';
import { listHomeAccountMoneyData } from '../transactionHomeMoney';
import { getAccountLedger, type AccountLedger } from '../transactionLedger';

jest.mock('expo-crypto', () => {
  let n = 0;
  return {
    randomUUID: jest.fn(() => {
      n += 1;
      return `bank-day-${n}`;
    }),
  };
});

type Row = Record<string, unknown>;

const userId = 'user-1';

function account(id: string, openingMinor: number): Account {
  return {
    id,
    userId,
    name: id,
    type: 'Bank',
    isCreditCard: false,
    openingBalanceMinor: openingMinor,
    openingAsOfDate: '2026-08-01',
    creditLimitMinor: null,
    billingCycleDay: null,
    paymentDueDay: null,
    minimumBalanceMinor: null,
    colorHex: null,
    icon: null,
    sortOrder: 0,
    rewardPointValuePaise: 100,
    isArchived: false,
    createdAt: 't',
    updatedAt: 't',
  };
}

/** Raw DB row for the fake (getAccount maps it). */
function accountRow(id: string, openingMinor: number): Row {
  return {
    id,
    user_id: userId,
    name: id,
    type: 'Bank',
    is_credit_card: 0,
    opening_balance_minor: openingMinor,
    opening_as_of_date: '2026-08-01',
    credit_limit_minor: null,
    billing_cycle_day: null,
    payment_due_day: null,
    color_hex: null,
    icon: null,
    sort_order: 0,
    reward_point_value_paise: 100,
    is_archived: 0,
    created_at: 't',
    updated_at: 't',
  };
}

function txnRow(partial: Row & { id: string; transaction_date: string }): Row {
  return {
    user_id: userId,
    display_id: partial.id,
    transaction_time: null,
    sort_key: 1,
    type: 'expense',
    income_amount_minor: 0,
    expense_amount_minor: 0,
    transfer_amount_minor: 0,
    outflow_account_id: 'bank',
    inflow_account_id: null,
    category_id: null,
    subcategory_id: null,
    payment_mode_id: null,
    payee_id: null,
    remarks: null,
    cashback_percent_bp: 0,
    cashback_rate_set: 0,
    reward_point_value_paise: 100,
    linked_transaction_id: null,
    is_reconciled: 0,
    status: 'manual',
    sms_body: null,
    recurring_template_id: null,
    created_at: `${partial.transaction_date}T00:00:00.000Z`,
    updated_at: 't',
    ...partial,
  };
}

function dayRow(
  id: string,
  accountId: string,
  checkDate: string,
  amountMinor: number,
): Row {
  return {
    id,
    user_id: userId,
    account_id: accountId,
    check_date: checkDate,
    amount_minor: amountMinor,
    created_at: 't',
    updated_at: 't',
  };
}

function createDb(args: { accounts: Row[]; txns: Row[]; days?: Row[] }) {
  const txns = args.txns.map((row) => ({ ...row }));
  const days = (args.days ?? []).map((row) => ({ ...row }));
  let inTxn = false;

  const db = {
    isInTransactionSync: () => inTxn,
    async execAsync(sql: string) {
      if (sql.startsWith('BEGIN')) inTxn = true;
      else if (sql === 'COMMIT' || sql === 'ROLLBACK') inTxn = false;
    },
    async getFirstAsync<T>(sql: string, ...params: unknown[]): Promise<T | null> {
      if (sql.includes('FROM accounts')) {
        const row = args.accounts.find(
          (a) => params.includes(a.id) && params.includes(a.user_id),
        );
        return (row as T) ?? null;
      }
      if (sql.includes('FROM bank_check_days')) {
        if (sql.includes('check_date = ?')) {
          const [uid, accountId, checkDate] = params;
          return (
            (days.find(
              (d) =>
                d.user_id === uid &&
                d.account_id === accountId &&
                d.check_date === checkDate,
            ) as T) ?? null
          );
        }
        if (sql.includes('id = ?')) {
          const [uid, id] = params;
          return (
            (days.find((d) => d.user_id === uid && d.id === id) as T) ?? null
          );
        }
      }
      if (sql.includes('FROM transactions') && sql.includes('id = ?')) {
        const [id, uid] = params;
        return (
          (txns.find((t) => t.id === id && t.user_id === uid) as T) ?? null
        );
      }
      return null;
    },
    async getAllAsync<T>(sql: string, ...params: unknown[]): Promise<T[]> {
      if (sql.includes('FROM bank_check_days')) {
        const [uid, accountId] = params;
        const scoped = sql.includes('account_id = ?')
          ? days.filter(
              (d) => d.user_id === uid && d.account_id === accountId,
            )
          : days.filter((d) => d.user_id === uid);
        return scoped as T[];
      }
      if (sql.includes('FROM transactions')) {
        if (sql.includes('linked_transaction_id IS NOT NULL')) return [];
        if (sql.includes('outflow_account_id = ?')) {
          const [, accountId] = params;
          return txns.filter(
            (t) =>
              t.user_id === params[0] &&
              (t.outflow_account_id === accountId ||
                t.inflow_account_id === accountId),
          ) as T[];
        }
        const [uid] = params;
        return txns.filter((t) => t.user_id === uid) as T[];
      }
      if (sql.includes('FROM accounts')) return args.accounts as T[];
      return [];
    },
    async runAsync(sql: string, ...params: unknown[]) {
      if (sql.startsWith('INSERT INTO bank_check_days')) {
        const [id, uid, accountId, checkDate, amountMinor, createdAt, updatedAt] =
          params;
        days.push({
          id,
          user_id: uid,
          account_id: accountId,
          check_date: checkDate,
          amount_minor: amountMinor,
          created_at: createdAt,
          updated_at: updatedAt,
        });
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.startsWith('UPDATE bank_check_days')) {
        const [checkDate, amountMinor, updatedAt, uid, id] = params;
        const row = days.find((d) => d.user_id === uid && d.id === id);
        if (!row) return { changes: 0, lastInsertRowId: 0 };
        row.check_date = checkDate;
        row.amount_minor = amountMinor;
        row.updated_at = updatedAt;
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.startsWith('DELETE FROM bank_check_days')) {
        const [uid, id] = params;
        const before = days.length;
        for (let i = days.length - 1; i >= 0; i -= 1) {
          if (days[i]!.user_id === uid && days[i]!.id === id) days.splice(i, 1);
        }
        return { changes: before - days.length, lastInsertRowId: 0 };
      }
      if (sql.startsWith('UPDATE transactions SET is_reconciled')) {
        const [isReconciled, updatedAt, id, uid] = params;
        const row = txns.find((t) => t.id === id && t.user_id === uid);
        if (!row) return { changes: 0, lastInsertRowId: 0 };
        row.is_reconciled = isReconciled;
        row.updated_at = updatedAt;
        return { changes: 1, lastInsertRowId: 0 };
      }
      throw new Error(`Unhandled SQL: ${sql}`);
    },
  };

  return { db: db as unknown as AppDatabase, txns, days };
}

async function ledgerFor(db: AppDatabase, accountId: string) {
  const ledger = await getAccountLedger(db, userId, accountId);
  if (!ledger) throw new Error('Ledger missing');
  return ledger;
}

function lineById(ledger: AccountLedger, id: string) {
  const line = ledger.lines.find((l) => l.id === id);
  if (!line) throw new Error(`Line ${id} missing`);
  return line;
}

describe('account ledger Bank check tick', () => {
  it('ticks only the top row of the matching day', async () => {
    const { db } = createDb({
      accounts: [accountRow('bank', 100_000)],
      txns: [
        txnRow({
          id: 'early',
          transaction_date: '2026-08-10',
          transaction_time: '09:00',
          expense_amount_minor: 10_000,
        }),
        txnRow({
          id: 'late',
          transaction_date: '2026-08-10',
          transaction_time: '18:00',
          expense_amount_minor: 20_000,
          sort_key: 2,
        }),
      ],
      days: [dayRow('day-1', 'bank', '2026-08-10', 70_000)],
    });

    const ledger = await ledgerFor(db, 'bank');
    expect(lineById(ledger, 'late').bankCheckTick).toBe(true);
    expect(lineById(ledger, 'early').bankCheckTick).toBe(false);
  });

  it('does not tick transactions on earlier days', async () => {
    const { db } = createDb({
      accounts: [accountRow('bank', 100_000)],
      txns: [
        txnRow({
          id: 'older',
          transaction_date: '2026-08-05',
          expense_amount_minor: 5_000,
        }),
        txnRow({
          id: 'day-top',
          transaction_date: '2026-08-10',
          expense_amount_minor: 10_000,
        }),
      ],
      days: [dayRow('day-1', 'bank', '2026-08-10', 85_000)],
    });

    const ledger = await ledgerFor(db, 'bank');
    expect(lineById(ledger, 'day-top').bankCheckTick).toBe(true);
    expect(lineById(ledger, 'older').bankCheckTick).toBe(false);
  });

  it('ticks the latest earlier row when that calendar day has no transaction', async () => {
    const { db } = createDb({
      accounts: [accountRow('bank', 100_000)],
      txns: [
        txnRow({
          id: 'older',
          transaction_date: '2026-08-05',
          expense_amount_minor: 5_000,
        }),
      ],
      days: [dayRow('day-1', 'bank', '2026-08-09', 95_000)],
    });

    const ledger = await ledgerFor(db, 'bank');
    expect(lineById(ledger, 'older').bankCheckTick).toBe(true);
    expect(lineById(ledger, 'older').isReconciled).toBe(false);
  });

  it('keeps 10 Oct ticked from a 17 Oct bank day and leaves 20 Oct unticked', async () => {
    const { db } = createDb({
      accounts: [accountRow('bank', 100_000)],
      txns: [
        txnRow({
          id: 'oct10',
          transaction_date: '2026-10-10',
          expense_amount_minor: 10_000,
        }),
        txnRow({
          id: 'oct20',
          transaction_date: '2026-10-20',
          expense_amount_minor: 1_000,
        }),
      ],
      days: [dayRow('day-1', 'bank', '2026-10-17', 90_000)],
    });

    const ledger = await ledgerFor(db, 'bank');
    expect(lineById(ledger, 'oct10').bankCheckTick).toBe(true);
    expect(lineById(ledger, 'oct20').bankCheckTick).toBe(false);
    expect(lineById(ledger, 'oct10').isReconciled).toBe(false);
    expect(lineById(ledger, 'oct20').isReconciled).toBe(false);
  });

  it.each([89_999, 90_001])(
    'ticks nothing when the saved amount is off by one paisa (%s)',
    async (amountMinor) => {
      const { db } = createDb({
        accounts: [accountRow('bank', 100_000)],
        txns: [
          txnRow({
            id: 'only',
            transaction_date: '2026-08-10',
            expense_amount_minor: 10_000,
          }),
        ],
        days: [dayRow('day-1', 'bank', '2026-08-10', amountMinor)],
      });

      const ledger = await ledgerFor(db, 'bank');
      expect(lineById(ledger, 'only').bankCheckTick).toBe(false);
    },
  );

  it('shows the tick only on the account whose day matched (transfer)', async () => {
    const transfer = txnRow({
      id: 'shared',
      transaction_date: '2026-08-10',
      type: 'transfer',
      transfer_amount_minor: 50_000,
      outflow_account_id: 'bank',
      inflow_account_id: 'cash',
    });
    const { db } = createDb({
      accounts: [accountRow('bank', 100_000), accountRow('cash', 20_000)],
      txns: [transfer],
      days: [dayRow('day-1', 'bank', '2026-08-10', 50_000)],
    });

    const bankLedger = await ledgerFor(db, 'bank');
    const cashLedger = await ledgerFor(db, 'cash');
    expect(lineById(bankLedger, 'shared').bankCheckTick).toBe(true);
    expect(lineById(cashLedger, 'shared').bankCheckTick).toBe(false);
  });

  it('never writes the shared hand flag when a day matches', async () => {
    const { db, txns } = createDb({
      accounts: [accountRow('bank', 100_000)],
      txns: [
        txnRow({
          id: 'only',
          transaction_date: '2026-08-10',
          expense_amount_minor: 10_000,
        }),
      ],
      days: [dayRow('day-1', 'bank', '2026-08-10', 90_000)],
    });

    const ledger = await ledgerFor(db, 'bank');
    expect(lineById(ledger, 'only').bankCheckTick).toBe(true);
    expect(lineById(ledger, 'only').isReconciled).toBe(false);
    expect(txns[0]!.is_reconciled).toBe(0);
  });

  it('keeps a hand tick when the bank day is deleted', async () => {
    const { db } = createDb({
      accounts: [accountRow('bank', 100_000)],
      txns: [
        txnRow({
          id: 'hand',
          transaction_date: '2026-08-10',
          expense_amount_minor: 10_000,
          is_reconciled: 1,
        }),
      ],
      days: [dayRow('day-1', 'bank', '2026-08-10', 90_000)],
    });

    const before = await ledgerFor(db, 'bank');
    expect(lineById(before, 'hand').isReconciled).toBe(true);
    expect(lineById(before, 'hand').bankCheckTick).toBe(true);

    await deleteBankCheckDay(db, userId, 'day-1');

    const after = await ledgerFor(db, 'bank');
    expect(lineById(after, 'hand').isReconciled).toBe(true);
    expect(lineById(after, 'hand').bankCheckTick).toBe(false);
  });

  it('removes only the Bank check tick when the amount stops matching', async () => {
    const { db } = createDb({
      accounts: [accountRow('bank', 100_000)],
      txns: [
        txnRow({
          id: 'only',
          transaction_date: '2026-08-10',
          expense_amount_minor: 10_000,
        }),
      ],
      days: [dayRow('day-1', 'bank', '2026-08-10', 90_000)],
    });

    await saveBankCheckDay(db, userId, {
      accountId: 'bank',
      checkDate: '2026-08-10',
      amountMinor: 90_001,
      editingId: 'day-1',
    });

    const ledger = await ledgerFor(db, 'bank');
    expect(lineById(ledger, 'only').bankCheckTick).toBe(false);
  });

  it('keeps a hand tick when the amount stops matching', async () => {
    const { db } = createDb({
      accounts: [accountRow('bank', 100_000)],
      txns: [
        txnRow({
          id: 'hand',
          transaction_date: '2026-08-10',
          expense_amount_minor: 10_000,
          is_reconciled: 1,
        }),
      ],
      days: [dayRow('day-1', 'bank', '2026-08-10', 90_000)],
    });

    await saveBankCheckDay(db, userId, {
      accountId: 'bank',
      checkDate: '2026-08-10',
      amountMinor: 90_001,
      editingId: 'day-1',
    });

    const ledger = await ledgerFor(db, 'bank');
    expect(lineById(ledger, 'hand').isReconciled).toBe(true);
    expect(lineById(ledger, 'hand').bankCheckTick).toBe(false);
  });

  it('keeps the tick while another saved day still matches it', async () => {
    const { db } = createDb({
      accounts: [accountRow('bank', 100_000)],
      txns: [
        txnRow({
          id: 'aug10',
          transaction_date: '2026-08-10',
          expense_amount_minor: 10_000,
        }),
        txnRow({
          id: 'aug12',
          transaction_date: '2026-08-12',
          expense_amount_minor: 20_000,
        }),
      ],
      days: [
        dayRow('day-10', 'bank', '2026-08-10', 90_000),
        dayRow('day-12', 'bank', '2026-08-12', 70_000),
      ],
    });

    const before = await ledgerFor(db, 'bank');
    expect(lineById(before, 'aug10').bankCheckTick).toBe(true);
    expect(lineById(before, 'aug12').bankCheckTick).toBe(true);

    await deleteBankCheckDay(db, userId, 'day-10');

    const after = await ledgerFor(db, 'bank');
    expect(lineById(after, 'aug10').bankCheckTick).toBe(false);
    expect(lineById(after, 'aug12').bankCheckTick).toBe(true);
  });

  it('leaves the hand tick visible after the owner unticks it, when a day matches', async () => {
    const { db } = createDb({
      accounts: [accountRow('bank', 100_000)],
      txns: [
        txnRow({
          id: 'hand',
          transaction_date: '2026-08-10',
          expense_amount_minor: 10_000,
          is_reconciled: 1,
        }),
      ],
      days: [dayRow('day-1', 'bank', '2026-08-10', 90_000)],
    });

    await setTransactionReconciled(db, userId, 'hand', false);

    const ledger = await ledgerFor(db, 'bank');
    const line = lineById(ledger, 'hand');
    expect(line.isReconciled).toBe(false);
    expect(line.bankCheckTick).toBe(true);
    expect(showsReconciledTick(line.isReconciled, line.bankCheckTick)).toBe(
      true,
    );
  });

  it('with no saved days keeps today’s hand-tick behaviour exactly', async () => {
    const transfer = txnRow({
      id: 'hand-transfer',
      transaction_date: '2026-08-10',
      type: 'transfer',
      transfer_amount_minor: 20_000,
      outflow_account_id: 'bank',
      inflow_account_id: 'cash',
      is_reconciled: 1,
    });
    const { db } = createDb({
      accounts: [accountRow('bank', 100_000), accountRow('cash', 20_000)],
      txns: [transfer],
    });

    const bankLedger = await ledgerFor(db, 'bank');
    const cashLedger = await ledgerFor(db, 'cash');
    expect(lineById(bankLedger, 'hand-transfer').isReconciled).toBe(true);
    expect(lineById(cashLedger, 'hand-transfer').isReconciled).toBe(true);
    expect(lineById(bankLedger, 'hand-transfer').bankCheckTick).toBe(false);
    expect(lineById(cashLedger, 'hand-transfer').bankCheckTick).toBe(false);
  });

  it('drops ledger and Home paints when a day is written or deleted', async () => {
    const { db } = createDb({
      accounts: [accountRow('bank', 100_000)],
      txns: [
        txnRow({ id: 'only', transaction_date: '2026-08-10' }),
      ],
    });
    const seedPaint = () => {
      writeAccountLedgerMemoryCache(userId, 'bank', {
        ledger: {
          account: account('bank', 0),
          lines: [],
          currentBalanceMinor: 0,
          openingBalanceMinor: 0,
        },
        currencySymbol: '₹',
        dateDisplayFormat: 'DD-MM-YYYY',
        amountDisplayFormat: 'indian',
        fyStartMonth: 4,
      });
    };

    seedPaint();
    expect(readAccountLedgerMemoryCache(userId, 'bank')).not.toBeNull();
    await insertBankCheckDay(db, userId, {
      accountId: 'bank',
      checkDate: '2026-08-10',
      amountMinor: 100_000,
    });
    expect(readAccountLedgerMemoryCache(userId, 'bank')).toBeNull();

    seedPaint();
    await saveBankCheckDay(db, userId, {
      accountId: 'bank',
      checkDate: '2026-08-10',
      amountMinor: 1,
    });
    expect(readAccountLedgerMemoryCache(userId, 'bank')).toBeNull();

    seedPaint();
    await deleteBankCheckDay(db, userId, 'bank-day-1');
    expect(readAccountLedgerMemoryCache(userId, 'bank')).toBeNull();
  });
});

describe('Home last-transaction tick', () => {
  const accounts = [account('bank', 100_000), account('cash', 20_000)];

  function transferRow(isReconciled: number) {
    return txnRow({
      id: 'last-transfer',
      transaction_date: '2026-08-10',
      type: 'transfer',
      transfer_amount_minor: 50_000,
      outflow_account_id: 'bank',
      inflow_account_id: 'cash',
      is_reconciled: isReconciled,
    });
  }

  it('shows a hand-ticked transfer on both accounts when no days are saved', async () => {
    const { db } = createDb({ accounts, txns: [transferRow(1)] });
    const money = await listHomeAccountMoneyData(db, userId, accounts);
    expect(money.lastTxnReconciledById.get('bank')).toBe(true);
    expect(money.lastTxnReconciledById.get('cash')).toBe(true);
  });

  it('lights the tick only on the account whose bank day matched', async () => {
    const { db } = createDb({
      accounts,
      txns: [transferRow(0)],
      days: [dayRow('day-1', 'bank', '2026-08-10', 50_000)],
    });
    const money = await listHomeAccountMoneyData(db, userId, accounts);
    expect(money.lastTxnReconciledById.get('bank')).toBe(true);
    expect(money.lastTxnReconciledById.get('cash')).toBe(false);
  });

  it('turns the tick off again when the saved amount stops matching', async () => {
    const { db } = createDb({
      accounts,
      txns: [transferRow(0)],
      days: [dayRow('day-1', 'bank', '2026-08-10', 50_001)],
    });
    const money = await listHomeAccountMoneyData(db, userId, accounts);
    expect(money.lastTxnReconciledById.get('bank')).toBe(false);
    expect(money.lastTxnReconciledById.get('cash')).toBe(false);
  });

  it('does not tick when the newest row is not the top row of the saved day', async () => {
    const { db } = createDb({
      accounts: [accountRow('bank', 100_000)],
      txns: [
        txnRow({
          id: 'aug10',
          transaction_date: '2026-08-10',
          expense_amount_minor: 10_000,
        }),
        txnRow({
          id: 'aug12-late',
          transaction_date: '2026-08-12',
          transaction_time: '18:00',
          expense_amount_minor: 20_000,
        }),
      ],
      // Aug 12 balance is 70,000 but the saved amount matches Aug 10 instead;
      // the newest row (aug12-late) must not borrow that tick.
      days: [dayRow('day-1', 'bank', '2026-08-10', 90_000)],
    });
    const money = await listHomeAccountMoneyData(db, userId, [
      account('bank', 100_000),
    ]);
    expect(money.lastTxnReconciledById.get('bank')).toBe(false);
  });

  it('lights Home when the newest row is the one an empty later bank day ticks', async () => {
    const { db } = createDb({
      accounts: [accountRow('bank', 100_000)],
      txns: [
        txnRow({
          id: 'oct10',
          transaction_date: '2026-10-10',
          expense_amount_minor: 10_000,
        }),
      ],
      days: [dayRow('day-1', 'bank', '2026-10-17', 90_000)],
    });
    const money = await listHomeAccountMoneyData(db, userId, [
      account('bank', 100_000),
    ]);
    expect(money.lastTxnReconciledById.get('bank')).toBe(true);
  });

  it('leaves Home unticked when a transaction is added after the bank day', async () => {
    const { db } = createDb({
      accounts: [accountRow('bank', 100_000)],
      txns: [
        txnRow({
          id: 'oct10',
          transaction_date: '2026-10-10',
          expense_amount_minor: 10_000,
        }),
        txnRow({
          id: 'oct20',
          transaction_date: '2026-10-20',
          expense_amount_minor: 1_000,
        }),
      ],
      days: [dayRow('day-1', 'bank', '2026-10-17', 90_000)],
    });
    const money = await listHomeAccountMoneyData(db, userId, [
      account('bank', 100_000),
    ]);
    expect(money.lastTxnReconciledById.get('bank')).toBe(false);
  });
});
