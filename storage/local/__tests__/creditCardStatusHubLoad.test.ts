/**
 * Cards hub / detail / statement storage load: SQLite stand-in → domain.
 * Domain engine itself is tested in domain/creditCardStatus.
 */

import { buildCreditCardStatus } from '@/domain/creditCardStatus';
import { DEFAULT_DATE_DISPLAY_FORMAT } from '@/domain/dates';
import { DEFAULT_AMOUNT_DISPLAY_FORMAT } from '@/domain/money';
import { loadAndApplyCashbackCapsToCreditCardStatus } from '@/features/cashbackCap';

import type { Account } from '../accounts';
import {
  listCreditCardAccounts,
  loadCreditCardStatementContext,
  loadCreditCardStatusForAccount,
  loadCreditCardStatusList,
  mapAccountToStatusInput,
  mapTxToStatusInput,
} from '../creditCardStatus';
import type { AppDatabase } from '../db';
import { getAccountLedger } from '../transactions';
import type { AccountLedger, AccountLedgerLine } from '../transactionLedger';

jest.mock('@/features/cashbackCap', () => ({
  loadAndApplyCashbackCapsToCreditCardStatus: jest.fn(async ({ status }) => status),
}));

jest.mock('../transactions', () => {
  const actual = jest.requireActual('../transactions') as typeof import('../transactions');
  return { ...actual, getAccountLedger: jest.fn() };
});

type Row = Record<string, unknown>;

const USER_ID = 'user-1';
const TODAY_ISO = '2026-03-20';

/** Post-v19 stored opening: cash-flow signed (negative = debt). F5 fixture. */
const OPENING_CASHFLOW_MINOR = -50_000;
const EXPENSE_MINOR = 2_000;
const PAYMENT_MINOR = 1_500;
const EXPECTED_OUTSTANDING_MINOR = 50_500;
const EXPECTED_LEDGER_CASHFLOW_MINOR = -50_500;

const DEFAULT_ACCOUNT_TYPES: Row[] = [
  { user_id: USER_ID, name: 'Credit card', is_credit_card: 1 },
  { user_id: USER_ID, name: 'Bank', is_credit_card: 0 },
];

function accountRow(
  overrides: Partial<Row> & { id: string; name: string },
): Row {
  return {
    user_id: USER_ID,
    type: 'Credit card',
    opening_balance_minor: 0,
    opening_as_of_date: '2026-01-01',
    credit_limit_minor: 100_000,
    billing_cycle_day: 13,
    payment_due_day: 18,
    color_hex: null,
    icon: null,
    sort_order: 0,
    reward_point_value_paise: 100,
    is_archived: 0,
    created_at: 't',
    updated_at: 't',
    ...overrides,
  };
}

function txRow(overrides: Partial<Row> & { id: string }): Row {
  return {
    user_id: USER_ID,
    transaction_date: '2026-01-20',
    type: 'expense',
    expense_amount_minor: 0,
    income_amount_minor: 0,
    transfer_amount_minor: 0,
    outflow_account_id: null,
    inflow_account_id: null,
    cashback_percent_bp: 0,
    reward_point_value_paise: 100,
    transaction_time: null,
    sort_key: 1,
    created_at: 't',
    ...overrides,
  };
}

function f5CardRow(): Row {
  return accountRow({
    id: 'card-1',
    name: 'Axis',
    opening_balance_minor: OPENING_CASHFLOW_MINOR,
  });
}

function f5TxRows(): Row[] {
  return [
    txRow({
      id: 'tx-exp',
      type: 'expense',
      transaction_date: '2026-01-20',
      expense_amount_minor: EXPENSE_MINOR,
      outflow_account_id: 'card-1',
    }),
    txRow({
      id: 'tx-pay',
      type: 'transfer',
      transaction_date: '2026-02-20',
      transfer_amount_minor: PAYMENT_MINOR,
      outflow_account_id: 'bank-1',
      inflow_account_id: 'card-1',
    }),
  ];
}

function isCreditCardSql(sql: string): boolean {
  return (
    sql.includes('COALESCE(t.is_credit_card') ||
    sql.includes('is_credit_card, 0) = 1')
  );
}

function creditCardFlag(row: Row, accountTypes: Row[]): number {
  const typeRow = accountTypes.find(
    (t) => t.user_id === row.user_id && t.name === row.type,
  );
  if (typeRow) return Number(typeRow.is_credit_card ?? 0);
  return Number(row.is_credit_card ?? 0);
}

function compareCreditCardListOrder(a: Row, b: Row): number {
  const archA = Number(a.is_archived ?? 0);
  const archB = Number(b.is_archived ?? 0);
  if (archA !== archB) return archA - archB;
  const nullA = a.sort_order == null ? 1 : 0;
  const nullB = b.sort_order == null ? 1 : 0;
  if (nullA !== nullB) return nullA - nullB;
  if (nullA === 0) {
    const sort = Number(a.sort_order) - Number(b.sort_order);
    if (sort !== 0) return sort;
  }
  const nameA = String(a.name).toLowerCase();
  const nameB = String(b.name).toLowerCase();
  if (nameA < nameB) return -1;
  if (nameA > nameB) return 1;
  return 0;
}

function createMemoryDb(seed: {
  accounts?: Row[];
  accountTypes?: Row[];
  transactions?: Row[];
  profile?: Row | null;
} = {}) {
  const accounts = seed.accounts ?? [];
  const accountTypes = seed.accountTypes ?? DEFAULT_ACCOUNT_TYPES;
  const transactions = seed.transactions ?? [];
  const profile = seed.profile === undefined ? null : seed.profile;

  const db = {
    async getFirstAsync<T>(sql: string, ...params: unknown[]): Promise<T | null> {
      if (sql.includes('FROM user_profile')) {
        const id = params[0];
        if (!profile || profile.id !== id) return null;
        return profile as T;
      }
      return null;
    },
    async getAllAsync<T>(sql: string, ...params: unknown[]): Promise<T[]> {
      if (isCreditCardSql(sql)) {
        const userId = params[0];
        return accounts
          .filter((a) => a.user_id === userId)
          .map((a) => ({ ...a, is_credit_card: creditCardFlag(a, accountTypes) }))
          .filter((a) => a.is_credit_card === 1)
          .sort(compareCreditCardListOrder) as T[];
      }
      if (
        sql.includes('FROM transactions') &&
        sql.includes('outflow_account_id IN')
      ) {
        const userId = params[0];
        const accountIds = new Set(params.slice(1).map(String));
        return transactions.filter(
          (t) =>
            t.user_id === userId &&
            (accountIds.has(String(t.outflow_account_id)) ||
              accountIds.has(String(t.inflow_account_id))),
        ) as T[];
      }
      return [] as T[];
    },
  };

  return { db: db as unknown as AppDatabase };
}

function sampleAccount(overrides: Partial<Account> = {}): Account {
  return {
    id: 'card-1',
    userId: USER_ID,
    name: 'Axis',
    type: 'Credit card',
    isCreditCard: true,
    openingBalanceMinor: OPENING_CASHFLOW_MINOR,
    openingAsOfDate: '2026-01-01',
    creditLimitMinor: 100_000,
    billingCycleDay: 13,
    paymentDueDay: 18,
    minimumBalanceMinor: null,
    colorHex: '#112233',
    icon: '💳',
    sortOrder: 0,
    rewardPointValuePaise: 100,
    isArchived: false,
    createdAt: 't',
    updatedAt: 't',
    ...overrides,
  };
}

function stubLedger(opts: {
  account: Account;
  lines: AccountLedgerLine[];
  currentBalanceMinor?: number;
}): AccountLedger {
  return {
    account: opts.account,
    lines: opts.lines,
    openingBalanceMinor: opts.account.openingBalanceMinor,
    currentBalanceMinor:
      opts.currentBalanceMinor ?? opts.account.openingBalanceMinor,
  };
}

function asLedgerLine(
  tx: Parameters<typeof mapTxToStatusInput>[0],
): AccountLedgerLine {
  return {
    id: tx.id,
    userId: USER_ID,
    displayId: tx.id,
    transactionDate: tx.transactionDate,
    transactionTime: null,
    sortKey: 1,
    type: tx.type,
    incomeAmountMinor: tx.incomeAmountMinor,
    expenseAmountMinor: tx.expenseAmountMinor,
    transferAmountMinor: tx.transferAmountMinor,
    outflowAccountId: tx.outflowAccountId,
    inflowAccountId: tx.inflowAccountId,
    categoryId: null,
    subcategoryId: null,
    paymentModeId: null,
    payeeId: null,
    remarks: null,
    cashbackPercentBp: tx.cashbackPercentBp,
    rewardPointValuePaise: tx.rewardPointValuePaise,
    linkedTransactionId: null,
    isReconciled: false,
    status: 'manual',
    smsBody: null,
    recurringTemplateId: null,
    createdAt: 't',
    updatedAt: 't',
    tagIds: [],
    balanceAfterMinor: 0,
    deltaMinor: 0,
    categoryName: null,
    subcategoryName: null,
    categoryIcon: null,
    subcategoryIcon: null,
    categoryIsInvestment: false,
    paymentModeName: null,
    payeeName: null,
    tagNames: [],
    counterpartyAccountName: null,
    counterpartyAccountIcon: null,
    counterpartyAccountType: null,
    counterpartyAccountArchived: false,
    bankCheckTick: false,
    isLinked: false,
    hasAttachment: false,
  };
}

const getAccountLedgerMock = jest.mocked(getAccountLedger);
const applyCapsMock = jest.mocked(loadAndApplyCashbackCapsToCreditCardStatus);

describe('creditCardStatus hub / detail / statement load', () => {
  beforeEach(() => {
    getAccountLedgerMock.mockReset();
    applyCapsMock.mockClear();
  });

  it('lists live cards before archived; null sort last; name tie-break; banks out', async () => {
    const { db } = createMemoryDb({
      accounts: [
        accountRow({ id: 'bank-1', name: 'HDFC', type: 'Bank', sort_order: 0 }),
        accountRow({
          id: 'card-old',
          name: 'Old card',
          sort_order: 0,
          is_archived: 1,
        }),
        accountRow({ id: 'card-orphan', name: 'Orphan', sort_order: null }),
        accountRow({ id: 'card-zeta', name: 'Zeta', sort_order: 1 }),
        accountRow({ id: 'card-alpha', name: 'Alpha', sort_order: 1 }),
        accountRow({ id: 'card-brio', name: 'Brio', sort_order: 0 }),
      ],
    });

    const cards = await listCreditCardAccounts(db, USER_ID);
    expect(cards.map((c) => c.id)).toEqual([
      'card-brio',
      'card-alpha',
      'card-zeta',
      'card-orphan',
      'card-old',
    ]);
    expect(cards.every((c) => c.isCreditCard)).toBe(true);
  });

  it('returns [] when the user has no credit cards', async () => {
    const { db } = createMemoryDb({
      accounts: [
        accountRow({ id: 'bank-1', name: 'HDFC', type: 'Bank' }),
      ],
    });
    expect(await listCreditCardAccounts(db, USER_ID)).toEqual([]);
  });

  it('mapAccountToStatusInput keeps status fields and drops type/userId', () => {
    const input = mapAccountToStatusInput(
      sampleAccount({ isArchived: true }),
    );
    expect(input).toEqual({
      id: 'card-1',
      name: 'Axis',
      icon: '💳',
      isArchived: true,
      openingBalanceMinor: OPENING_CASHFLOW_MINOR,
      openingAsOfDate: '2026-01-01',
      creditLimitMinor: 100_000,
      billingCycleDay: 13,
      paymentDueDay: 18,
    });
    expect(input).not.toHaveProperty('type');
    expect(input).not.toHaveProperty('userId');
  });

  it('loadCreditCardStatusList with no cards is empty and echoes defaults', async () => {
    const { db } = createMemoryDb();
    const result = await loadCreditCardStatusList(db, USER_ID, TODAY_ISO);
    expect(result.cards).toEqual([]);
    expect(result.currencySymbol).toBe('₹');
    expect(result.todayIso).toBe(TODAY_ISO);
    expect(result.dateDisplayFormat).toBe(DEFAULT_DATE_DISPLAY_FORMAT);
    expect(result.amountDisplayFormat).toBe(DEFAULT_AMOUNT_DISPLAY_FORMAT);
  });

  it('one card F5 fixture: outstanding matches domain', async () => {
    const { db } = createMemoryDb({
      accounts: [
        f5CardRow(),
        accountRow({ id: 'bank-1', name: 'HDFC', type: 'Bank' }),
      ],
      transactions: f5TxRows(),
    });

    const result = await loadCreditCardStatusList(db, USER_ID, TODAY_ISO);
    expect(result.cards).toHaveLength(1);
    expect(result.cards[0].outstandingMinor).toBe(EXPECTED_OUTSTANDING_MINOR);
    expect(result.cards[0].outstandingDisplayMinor).toBe(
      EXPECTED_LEDGER_CASHFLOW_MINOR,
    );
    expect(result.todayIso).toBe(TODAY_ISO);
  });

  it('archived card still appears in the hub list', async () => {
    const { db } = createMemoryDb({
      accounts: [
        accountRow({
          id: 'card-arch',
          name: 'Old Axis',
          is_archived: 1,
        }),
      ],
    });

    const result = await loadCreditCardStatusList(db, USER_ID, TODAY_ISO);
    expect(result.cards).toHaveLength(1);
    expect(result.cards[0].hub.accountId).toBe('card-arch');
    expect(result.cards[0].hub.archived).toBe(true);
  });

  it('transfer between two credit cards is applied on both', async () => {
    const { db } = createMemoryDb({
      accounts: [
        accountRow({ id: 'card-a', name: 'Card A', sort_order: 0 }),
        accountRow({ id: 'card-b', name: 'Card B', sort_order: 1 }),
      ],
      transactions: [
        txRow({
          id: 'tx-ab',
          type: 'transfer',
          transaction_date: '2026-02-01',
          transfer_amount_minor: PAYMENT_MINOR,
          outflow_account_id: 'card-a',
          inflow_account_id: 'card-b',
        }),
      ],
    });

    const accounts = await listCreditCardAccounts(db, USER_ID);
    const accountA = accounts.find((a) => a.id === 'card-a');
    const accountB = accounts.find((a) => a.id === 'card-b');
    expect(accountA).toBeDefined();
    expect(accountB).toBeDefined();

    const transfer = {
      id: 'tx-ab',
      transactionDate: '2026-02-01',
      type: 'transfer' as const,
      expenseAmountMinor: 0,
      incomeAmountMinor: 0,
      transferAmountMinor: PAYMENT_MINOR,
      outflowAccountId: 'card-a',
      inflowAccountId: 'card-b',
      cashbackPercentBp: 0,
      rewardPointValuePaise: 100,
    };

    const result = await loadCreditCardStatusList(db, USER_ID, TODAY_ISO);
    const statusA = result.cards.find((c) => c.hub.accountId === 'card-a');
    const statusB = result.cards.find((c) => c.hub.accountId === 'card-b');
    expect(statusA).toBeDefined();
    expect(statusB).toBeDefined();

    const expectedA = buildCreditCardStatus(
      mapAccountToStatusInput(accountA!),
      [transfer],
      TODAY_ISO,
    );
    const expectedB = buildCreditCardStatus(
      mapAccountToStatusInput(accountB!),
      [transfer],
      TODAY_ISO,
    );
    const emptyA = buildCreditCardStatus(
      mapAccountToStatusInput(accountA!),
      [],
      TODAY_ISO,
    );
    const emptyB = buildCreditCardStatus(
      mapAccountToStatusInput(accountB!),
      [],
      TODAY_ISO,
    );

    expect(statusA!.outstandingMinor).toBe(expectedA.outstandingMinor);
    expect(statusB!.outstandingMinor).toBe(expectedB.outstandingMinor);
    expect(statusA!.outstandingMinor).not.toBe(emptyA.outstandingMinor);
    expect(statusB!.outstandingMinor).not.toBe(emptyB.outstandingMinor);
  });

  it('loadCreditCardStatusForAccount returns null for unknown or bank id', async () => {
    const { db } = createMemoryDb({
      accounts: [
        f5CardRow(),
        accountRow({ id: 'bank-1', name: 'HDFC', type: 'Bank' }),
      ],
    });

    expect(
      await loadCreditCardStatusForAccount(db, USER_ID, 'missing', TODAY_ISO),
    ).toBeNull();
    expect(
      await loadCreditCardStatusForAccount(db, USER_ID, 'bank-1', TODAY_ISO),
    ).toBeNull();
  });

  it('loadCreditCardStatusForAccount returns only the requested card', async () => {
    const { db } = createMemoryDb({
      accounts: [
        accountRow({
          id: 'card-1',
          name: 'Axis',
          opening_balance_minor: -1_000,
        }),
        accountRow({
          id: 'card-2',
          name: 'SBI',
          sort_order: 1,
          opening_balance_minor: -2_000,
        }),
      ],
    });

    const loaded = await loadCreditCardStatusForAccount(
      db,
      USER_ID,
      'card-1',
      TODAY_ISO,
    );
    expect(loaded).not.toBeNull();
    expect(loaded!.status.hub.accountId).toBe('card-1');
    expect(loaded!.status.outstandingMinor).toBe(1_000);
    expect(loaded!.todayIso).toBe(TODAY_ISO);
  });

  it('loadCreditCardStatementContext is null when ledger is missing', async () => {
    const { db } = createMemoryDb();
    getAccountLedgerMock.mockResolvedValue(null);
    expect(
      await loadCreditCardStatementContext(db, USER_ID, 'card-1', TODAY_ISO),
    ).toBeNull();
  });

  it('loadCreditCardStatementContext is null when ledger is not a card', async () => {
    const { db } = createMemoryDb();
    getAccountLedgerMock.mockResolvedValue(
      stubLedger({
        account: sampleAccount({
          id: 'bank-1',
          name: 'HDFC',
          type: 'Bank',
          isCreditCard: false,
          openingBalanceMinor: 0,
          creditLimitMinor: null,
          billingCycleDay: null,
          paymentDueDay: null,
        }),
        lines: [],
      }),
    );
    expect(
      await loadCreditCardStatementContext(db, USER_ID, 'bank-1', TODAY_ISO),
    ).toBeNull();
  });

  it('statement context returns ledger + status matching mapped lines', async () => {
    const { db } = createMemoryDb();
    const account = sampleAccount();
    const lines = [
      asLedgerLine({
        id: 'tx-exp',
        transactionDate: '2026-01-20',
        type: 'expense',
        expenseAmountMinor: EXPENSE_MINOR,
        incomeAmountMinor: 0,
        transferAmountMinor: 0,
        outflowAccountId: 'card-1',
        inflowAccountId: null,
        cashbackPercentBp: 0,
        rewardPointValuePaise: 100,
      }),
      asLedgerLine({
        id: 'tx-pay',
        transactionDate: '2026-02-20',
        type: 'transfer',
        expenseAmountMinor: 0,
        incomeAmountMinor: 0,
        transferAmountMinor: PAYMENT_MINOR,
        outflowAccountId: 'bank-1',
        inflowAccountId: 'card-1',
        cashbackPercentBp: 0,
        rewardPointValuePaise: 100,
      }),
    ];
    const ledger = stubLedger({
      account,
      lines,
      currentBalanceMinor: EXPECTED_LEDGER_CASHFLOW_MINOR,
    });
    getAccountLedgerMock.mockResolvedValue(ledger);

    const ctx = await loadCreditCardStatementContext(
      db,
      USER_ID,
      'card-1',
      TODAY_ISO,
    );
    expect(ctx).not.toBeNull();
    expect(ctx!.ledger).toBe(ledger);

    const expected = buildCreditCardStatus(
      mapAccountToStatusInput(account),
      lines.map(mapTxToStatusInput),
      TODAY_ISO,
    );
    expect(ctx!.status.outstandingMinor).toBe(expected.outstandingMinor);
    expect(ctx!.status.outstandingDisplayMinor).toBe(
      expected.outstandingDisplayMinor,
    );
    expect(ctx!.status.outstandingMinor).toBe(EXPECTED_OUTSTANDING_MINOR);
  });

  it('null profile still uses ₹', async () => {
    const { db } = createMemoryDb({
      accounts: [f5CardRow()],
      profile: null,
    });
    const result = await loadCreditCardStatusList(db, USER_ID, TODAY_ISO);
    expect(result.currencySymbol).toBe('₹');
  });

  it('profile currency_symbol is passed through', async () => {
    const { db } = createMemoryDb({
      accounts: [f5CardRow()],
      profile: {
        id: USER_ID,
        currency_symbol: '$',
        currency_code: 'USD',
        data_mode: 'offline',
        date_display_format: null,
        amount_display_format: null,
        time_display_format: null,
        fy_start_month: 4,
        home_period_type: 'month',
        home_period_custom_start: null,
        home_period_custom_end: null,
        home_period_anchor: TODAY_ISO,
        group_accounts_by_type: 0,
        card_payment_reminder_enabled: 0,
        card_payment_reminder_time: '09:00',
      },
    });
    const result = await loadCreditCardStatusList(db, USER_ID, TODAY_ISO);
    expect(result.currencySymbol).toBe('$');
  });

  it('invokes the cashback cap host with the card accountId', async () => {
    const { db } = createMemoryDb({
      accounts: [f5CardRow()],
    });
    await loadCreditCardStatusList(db, USER_ID, TODAY_ISO);
    expect(applyCapsMock).toHaveBeenCalledWith(
      expect.objectContaining({ accountId: 'card-1', userId: USER_ID }),
    );
  });

  it('maps tx reward_point_value_paise 25 through to status', async () => {
    const { db } = createMemoryDb({
      accounts: [f5CardRow()],
      transactions: [
        txRow({
          id: 'tx-cb',
          type: 'expense',
          expense_amount_minor: EXPENSE_MINOR,
          outflow_account_id: 'card-1',
          cashback_percent_bp: 500,
          reward_point_value_paise: 25,
        }),
      ],
    });

    const loaded = await loadCreditCardStatusForAccount(
      db,
      USER_ID,
      'card-1',
      TODAY_ISO,
    );
    expect(loaded).not.toBeNull();

    const expected = buildCreditCardStatus(
      mapAccountToStatusInput(sampleAccount()),
      [
        {
          id: 'tx-cb',
          transactionDate: '2026-01-20',
          type: 'expense',
          expenseAmountMinor: EXPENSE_MINOR,
          incomeAmountMinor: 0,
          transferAmountMinor: 0,
          outflowAccountId: 'card-1',
          inflowAccountId: null,
          cashbackPercentBp: 500,
          rewardPointValuePaise: 25,
        },
      ],
      TODAY_ISO,
    );
    expect(loaded!.status.outstandingMinor).toBe(expected.outstandingMinor);
    expect(loaded!.status.cycles[0]?.cashbackMinor).toBe(
      expected.cycles[0]?.cashbackMinor,
    );
    expect(loaded!.status.incomplete).toBe(false);
  });
});
