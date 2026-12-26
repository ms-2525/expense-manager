/**
 * Round-trip serialize → parse → commitRestore on an in-memory table store.
 */

import { SCHEMA_VERSION, type AppDatabase } from '@/storage/local';
import { isAppPinEnabled } from '@/storage/local/pin';

import { commitRestore } from '../commitRestore';
import { parseBackupFile } from '../parseBackup';
import { RESTORE_MISSING_PROFILE_MESSAGE, RESTORE_ORPHAN_MESSAGE } from '../restoreIntegrity';
import { serializeBackup, stringifyBackup } from '../serializeBackup';
import type { FullBackupFileV1 } from '../types';

jest.mock('expo-crypto', () => ({
  randomUUID: jest.fn(() => 'uuid-test'),
}));

jest.mock('@/storage/mode/dataMode', () => ({
  setDataMode: jest.fn(async () => undefined),
}));

jest.mock('@/storage/local', () => {
  const actual = jest.requireActual('@/storage/local/schema') as {
    SCHEMA_VERSION: number;
  };
  return {
    SCHEMA_VERSION: actual.SCHEMA_VERSION,
    runDbWrite: async <T>(task: () => Promise<T>) => task(),
    withDbTransaction: async (
      _db: unknown,
      task: () => Promise<void>,
    ) => {
      await task();
    },
    clearAllPaints: jest.fn(),
  };
});

type Row = Record<string, unknown>;

function createTableStore(seed: Record<string, Row[]>) {
  const store: Record<string, Row[]> = Object.fromEntries(
    Object.entries(seed).map(([k, v]) => [k, v.map((r) => ({ ...r }))]),
  );

  const db = {
    getFirstAsync: jest.fn(async (sql: string, ...params: unknown[]) => {
      const m = sql.match(/FROM\s+(\w+)/i);
      if (!m) return null;
      const table = m[1]!;
      const rows = store[table] ?? [];
      if (sql.includes('WHERE id = ?')) {
        return rows.find((r) => r.id === params[0]) ?? null;
      }
      return rows[0] ?? null;
    }),
    getAllAsync: jest.fn(async (sql: string, ...params: unknown[]) => {
      const m = sql.match(/FROM\s+(\w+)/i);
      if (!m) return [];
      const table = m[1]!;
      const rows = store[table] ?? [];
      if (sql.includes('WHERE id = ?')) {
        return rows.filter((r) => r.id === params[0]);
      }
      if (sql.includes('WHERE user_id = ?')) {
        return rows.filter((r) => r.user_id === params[0]);
      }
      return rows;
    }),
    runAsync: jest.fn(async (sql: string, ...params: unknown[]) => {
      if (sql.startsWith('DELETE FROM')) {
        const m = sql.match(/DELETE FROM (\w+)/i);
        const table = m?.[1];
        if (!table) return { changes: 0, lastInsertRowId: 0 };
        const uid = params[0];
        store[table] = (store[table] ?? []).filter((r) => r.user_id !== uid);
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.startsWith('UPDATE user_profile')) {
        // Parse SET cols from SQL so the mock tracks TABLE_COLUMNS (no drift).
        const setMatch = sql.match(/SET\s+(.+?)\s+WHERE/i);
        const cols = (setMatch?.[1] ?? '')
          .split(',')
          .map((part) => part.trim().split(/\s*=/)[0]!.trim())
          .filter(Boolean);
        const id = params[params.length - 1];
        const row = (store.user_profile ?? []).find((r) => r.id === id);
        if (row) {
          cols.forEach((c, i) => {
            row[c] = params[i];
          });
        }
        return { changes: 1, lastInsertRowId: 0 };
      }
      if (sql.startsWith('INSERT INTO')) {
        const m = sql.match(/INSERT INTO (\w+) \(([^)]+)\)/);
        if (!m) return { changes: 0, lastInsertRowId: 0 };
        const table = m[1]!;
        const cols = m[2]!.split(',').map((s) => s.trim());
        const row: Row = {};
        cols.forEach((c, i) => {
          row[c] = params[i];
        });
        if (!store[table]) store[table] = [];
        store[table].push(row);
        return { changes: 1, lastInsertRowId: 0 };
      }
      return { changes: 0, lastInsertRowId: 0 };
    }),
    execAsync: jest.fn(async () => undefined),
  };

  return { db: db as unknown as AppDatabase, store };
}

describe('serializeBackup → commitRestore round-trip', () => {
  it('restores transactions, masters, attachments metadata; clears pin; recalc freemium', async () => {
    const deviceUser = 'device-user';
    const { db, store } = createTableStore({
      user_profile: [
        {
          id: deviceUser,
          data_mode: 'offline',
          email: null,
          display_name: null,
          currency_symbol: '₹',
          currency_code: 'INR',
          fy_start_month: 4,
          home_period_type: 'month',
          home_period_custom_start: null,
          home_period_custom_end: null,
          home_period_anchor: null,
          pin_hash: 'old-pin',
          lifetime_creates_used: 1,
          lifetime_creates_limit: 100,
          plan_tier: 'free',
          next_display_txn_seq: 2,
          date_display_format: 'DD-MM-YYYY',
          amount_display_format: 'indian',
          time_display_format: '24h',
          group_accounts_by_type: 1,
          created_at: '2026-01-01T00:00:00.000Z',
          updated_at: '2026-01-01T00:00:00.000Z',
        },
      ],
      account_types: [
        {
          user_id: deviceUser,
          name: 'Bank',
          is_system: 0,
          is_credit_card: 0,
          sort_order: 0,
          created_at: 't',
          updated_at: 't',
        },
      ],
      accounts: [
        {
          id: 'acc-1',
          user_id: deviceUser,
          name: 'Cash',
          type: 'Bank',
          opening_balance_minor: 0,
          opening_as_of_date: '2026-01-01',
          credit_limit_minor: null,
          billing_cycle_day: null,
          payment_due_day: null,
          color_hex: null,
          icon: null,
          sort_order: 0,
          is_archived: 0,
          created_at: 't',
          updated_at: 't',
        },
      ],
      master_scope_settings: [],
      categories: [
        {
          id: 'cat-1',
          user_id: deviceUser,
          name: 'Food',
          kind: 'expense',
          account_id: null,
          is_system: 0,
          is_investment: 0,
          icon: null,
          sort_order: 0,
          created_at: 't',
          updated_at: 't',
        },
      ],
      subcategories: [],
      payment_modes: [],
      tags: [],
      payees: [],
      cashback_rates: [],
      recurring_templates: [],
      transactions: [
        {
          id: 'tx-1',
          user_id: deviceUser,
          display_id: 'T-000001',
          transaction_date: '2026-08-01',
          transaction_time: null,
          sort_key: 1,
          type: 'expense',
          income_amount_minor: 0,
          expense_amount_minor: 100,
          transfer_amount_minor: 0,
          outflow_account_id: 'acc-1',
          inflow_account_id: null,
          category_id: null,
          subcategory_id: null,
          payment_mode_id: null,
          payee_id: null,
          remarks: null,
          cashback_percent_bp: 0,
          linked_transaction_id: null,
          is_reconciled: 1,
          status: 'manual',
          sms_body: null,
          recurring_template_id: null,
          created_at: 't',
          updated_at: 't',
        },
      ],
      transaction_tags: [],
      transaction_attachments: [
        {
          id: 'att-1',
          user_id: deviceUser,
          transaction_id: 'tx-1',
          original_filename: 'receipt.jpg',
          content_type: 'image/jpeg',
          byte_size: 2048,
          storage_key: 'attachments/att-1',
          created_at: 't',
          updated_at: 't',
        },
      ],
      account_notes: [
        {
          id: 'note-1',
          user_id: deviceUser,
          account_id: 'acc-1',
          body: 'IFSC: HDFC0001',
          created_at: 't',
          updated_at: 't',
        },
      ],
      account_note_attachments: [
        {
          id: 'note-att-1',
          user_id: deviceUser,
          account_note_id: 'note-1',
          original_filename: 'passbook.jpg',
          content_type: 'image/jpeg',
          byte_size: 512,
          storage_key: 'attachments/note-att-1',
          created_at: 't',
          updated_at: 't',
        },
      ],
      sms_helper_settings: [
        {
          user_id: deviceUser,
          expense_keywords_json: '["debited"]',
          income_keywords_json: '[]',
          skip_keywords_json: '[]',
          currency_keywords_json: '[]',
          merchant_keywords_json: '[]',
          balance_keywords_json: '[]',
          exclude_account_numbers_json: '[]',
          parsing_enabled: 1,
          live_notifications_enabled: 0,
          updated_at: 't',
        },
      ],
      sms_account_keywords: [],
      sms_fingerprint_state: [
        {
          id: 'fp-1',
          user_id: deviceUser,
          fingerprint: 'x',
          state: 'cancelled',
          transaction_id: null,
          updated_at: 't',
        },
      ],
      sms_mappings: [
        {
          id: 'map-1',
          user_id: deviceUser,
          match: '(swiggy+upi)',
          category_id: 'cat-1',
          subcategory_id: null,
          payee_id: null,
          created_at: 't',
          updated_at: 't',
        },
      ],
      budgets: [
        {
          id: 'bud-1',
          user_id: deviceUser,
          category_id: 'cat-1',
          subcategory_id: null,
          parent_budget_id: null,
          grain: 'month',
          amount_minor: 1500000,
          start_iso: '2026-04-01',
          end_iso: null,
          created_at: 't',
          updated_at: 't',
        },
      ],
      device_session: [],
      sms_sync_state: [],
    });

    const file = await serializeBackup(db, deviceUser);
    expect(file.tables.transaction_attachments).toHaveLength(1);
    expect(file.tables.account_notes).toHaveLength(1);
    expect(file.tables.account_notes![0]!.body).toBe('IFSC: HDFC0001');
    expect(file.tables.account_note_attachments).toHaveLength(1);
    expect(file.tables.sms_fingerprint_state).toHaveLength(1);
    expect(file.tables.sms_fingerprint_state![0]!.fingerprint).toBe('x');
    expect(file.tables.sms_mappings).toHaveLength(1);
    expect(file.tables.sms_mappings![0]!.match).toBe('(swiggy+upi)');
    expect(file.counts.smsMappings).toBe(1);
    expect(file.counts.attachments).toBe(2);
    expect(file.counts.attachmentsBytes).toBe(2560);
    expect(JSON.stringify(file)).not.toMatch(/base64|binary/i);
    expect(file.tables.user_profile![0]!.group_accounts_by_type).toBe(1);
    expect(file.tables.user_profile![0]!.pin_hash).toBeNull();
    expect(JSON.stringify(file)).not.toMatch(/old-pin/);
    // Snapshot the file before mutating live store (rows may be shared refs).
    const raw = stringifyBackup(file);

    // Mutate live DB so restore must replace
    store.transactions = [];
    store.transaction_attachments = [];
    store.account_notes = [];
    store.account_note_attachments = [];
    store.accounts = [
      {
        id: 'acc-old',
        user_id: deviceUser,
        name: 'Old',
        type: null,
        opening_balance_minor: 0,
        opening_as_of_date: '2026-01-01',
        credit_limit_minor: null,
        billing_cycle_day: null,
        payment_due_day: null,
        color_hex: null,
        icon: null,
        sort_order: 0,
        is_archived: 0,
        created_at: 't',
        updated_at: 't',
      },
    ];
    store.user_profile![0]!.pin_hash = 'should-clear';
    store.user_profile![0]!.lifetime_creates_used = 0;
    // Device pref flipped off — restore must bring backup value (1) back.
    store.user_profile![0]!.group_accounts_by_type = 0;
    store.sms_fingerprint_state = [
      {
        id: 'fp-keep?',
        user_id: deviceUser,
        fingerprint: 'y',
        state: 'cancelled',
        transaction_id: null,
        updated_at: 't',
      },
    ];
    store.sms_mappings = [];
    store.budgets = [];

    const parsed = parseBackupFile(raw);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    parsed.file.tables.transaction_attachments![0]!.storage_key = '../../evil';

    const restoreResult = await commitRestore(db, deviceUser, parsed.file);
    expect(restoreResult.ledgerRestored).toBe(true);

    expect(store.accounts).toHaveLength(1);
    expect(store.accounts![0]!.name).toBe('Cash');
    expect(store.transactions).toHaveLength(1);
    expect(store.transaction_attachments).toHaveLength(1);
    expect(store.transaction_attachments![0]!.id).toBe('att-1');
    expect(store.transaction_attachments![0]!.storage_key).toBe(
      'attachments/att-1',
    );
    expect(store.account_notes).toHaveLength(1);
    expect(store.account_notes![0]!.body).toBe('IFSC: HDFC0001');
    expect(store.account_note_attachments).toHaveLength(1);
    expect(store.account_note_attachments![0]!.id).toBe('note-att-1');
    expect(store.user_profile![0]!.pin_hash).toBeNull();
    expect(await isAppPinEnabled(db, deviceUser)).toBe(false);
    expect(store.user_profile![0]!.lifetime_creates_used).toBe(1);
    expect(store.user_profile![0]!.next_display_txn_seq).toBe(2);
    expect(store.user_profile![0]!.group_accounts_by_type).toBe(1);
    expect(store.sms_helper_settings).toHaveLength(1);
    expect(store.sms_helper_settings![0]!.parsing_enabled).toBe(1);
    expect(store.sms_helper_settings![0]!.live_notifications_enabled).toBe(0);
    // SMS Cancel/Added memory restored from backup (not wiped).
    expect(store.sms_fingerprint_state).toHaveLength(1);
    expect(store.sms_fingerprint_state![0]!.fingerprint).toBe('x');
    expect(store.sms_mappings).toHaveLength(1);
    expect(store.sms_mappings![0]!.match).toBe('(swiggy+upi)');
    expect(store.budgets).toHaveLength(1);
    expect(store.budgets![0]!.amount_minor).toBe(1500000);
    expect(store.budgets![0]!.end_iso).toBeNull();
    expect(store.transactions![0]!.cashback_rate_set).toBe(0);
    expect(store.transactions![0]!.is_reconciled).toBe(1);
  });

  it('defaults omitted cashback_rate_set from percent (pre-v30 files)', async () => {
    const deviceUser = 'device-user';
    const { db, store } = createTableStore({
      user_profile: [
        {
          id: deviceUser,
          data_mode: 'offline',
          pin_hash: null,
          lifetime_creates_used: 0,
          lifetime_creates_limit: 100,
          plan_tier: 'free',
          next_display_txn_seq: 2,
          date_display_format: 'DD-MM-YYYY',
          amount_display_format: 'indian',
          time_display_format: '24h',
          group_accounts_by_type: 0,
          created_at: 't',
          updated_at: 't',
        },
      ],
      accounts: [
        {
          id: 'acc-1',
          user_id: deviceUser,
          name: 'Cash',
          type: null,
          opening_balance_minor: 0,
          opening_as_of_date: '2026-01-01',
          is_archived: 0,
          created_at: 't',
          updated_at: 't',
        },
      ],
      transactions: [
        {
          id: 'tx-rated',
          user_id: deviceUser,
          display_id: 'T-000001',
          transaction_date: '2026-08-01',
          sort_key: 1,
          type: 'expense',
          income_amount_minor: 0,
          expense_amount_minor: 100,
          transfer_amount_minor: 0,
          outflow_account_id: 'acc-1',
          cashback_percent_bp: 500,
          created_at: 't',
          updated_at: 't',
        },
        {
          id: 'tx-blank',
          user_id: deviceUser,
          display_id: 'T-000002',
          transaction_date: '2026-08-01',
          sort_key: 2,
          type: 'expense',
          income_amount_minor: 0,
          expense_amount_minor: 50,
          transfer_amount_minor: 0,
          outflow_account_id: 'acc-1',
          cashback_percent_bp: 0,
          created_at: 't',
          updated_at: 't',
        },
      ],
      account_types: [],
      master_scope_settings: [],
      categories: [],
      subcategories: [],
      payment_modes: [],
      tags: [],
      payees: [],
      cashback_rates: [],
      recurring_templates: [],
      transaction_tags: [],
      transaction_attachments: [],
      account_notes: [],
      account_note_attachments: [],
      sms_helper_settings: [],
      sms_account_keywords: [],
      sms_fingerprint_state: [],
      device_session: [],
      sms_sync_state: [],
    });

    const file = await serializeBackup(db, deviceUser);
    for (const row of file.tables.transactions ?? []) {
      delete row.cashback_rate_set;
    }
    const parsed = parseBackupFile(stringifyBackup(file));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    await commitRestore(db, deviceUser, parsed.file);
    const rated = store.transactions!.find((r) => r.id === 'tx-rated');
    const blank = store.transactions!.find((r) => r.id === 'tx-blank');
    expect(rated!.cashback_percent_bp).toBe(500);
    expect(rated!.cashback_rate_set).toBe(1);
    expect(blank!.cashback_percent_bp).toBe(0);
    expect(blank!.cashback_rate_set).toBe(0);
  });

  it('defaults categories is_investment omitted from older backups', async () => {
    const deviceUser = 'device-user';
    const { db, store } = createTableStore({
      user_profile: [
        {
          id: deviceUser,
          data_mode: 'offline',
          email: null,
          display_name: null,
          currency_symbol: '₹',
          currency_code: 'INR',
          fy_start_month: 4,
          home_period_type: 'month',
          home_period_custom_start: null,
          home_period_custom_end: null,
          home_period_anchor: null,
          pin_hash: null,
          lifetime_creates_used: 0,
          lifetime_creates_limit: 100,
          plan_tier: 'free',
          next_display_txn_seq: 1,
          date_display_format: 'DD-MM-YYYY',
          amount_display_format: 'indian',
          time_display_format: '24h',
          group_accounts_by_type: 0,
          created_at: 't',
          updated_at: 't',
        },
      ],
      account_types: [],
      accounts: [],
      master_scope_settings: [],
      categories: [
        {
          id: 'cat-sip',
          user_id: deviceUser,
          account_id: null,
          name: 'SIP',
          kind: 'expense',
          icon: null,
          is_system: 0,
          is_investment: 1,
          sort_order: 0,
          created_at: 't',
          updated_at: 't',
        },
        {
          id: 'cat-food',
          user_id: deviceUser,
          account_id: null,
          name: 'Food',
          kind: 'expense',
          icon: null,
          is_system: 0,
          is_investment: 0,
          sort_order: 1,
          created_at: 't',
          updated_at: 't',
        },
      ],
      subcategories: [],
      payment_modes: [],
      tags: [],
      payees: [],
      cashback_rates: [],
      recurring_templates: [],
      transactions: [],
      transaction_tags: [],
      transaction_attachments: [],
      account_notes: [],
      account_note_attachments: [],
      sms_helper_settings: [],
      sms_account_keywords: [],
      sms_fingerprint_state: [],
      device_session: [],
      sms_sync_state: [],
    });

    const file = await serializeBackup(db, deviceUser);
    // New backup keeps the flag
    expect(file.tables.categories![0]!.is_investment).toBe(1);

    // Simulate an older .embackup that never had is_investment
    for (const cat of file.tables.categories ?? []) {
      delete cat.is_investment;
    }

    const parsed = parseBackupFile(stringifyBackup(file));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    await commitRestore(db, deviceUser, parsed.file);

    expect(store.categories).toHaveLength(2);
    for (const cat of store.categories!) {
      expect(cat.is_investment).toBe(0);
    }
  });

  it('round-trips categories is_investment when present', async () => {
    const deviceUser = 'device-user';
    const { db, store } = createTableStore({
      user_profile: [
        {
          id: deviceUser,
          data_mode: 'offline',
          email: null,
          display_name: null,
          currency_symbol: '₹',
          currency_code: 'INR',
          fy_start_month: 4,
          home_period_type: 'month',
          home_period_custom_start: null,
          home_period_custom_end: null,
          home_period_anchor: null,
          pin_hash: null,
          lifetime_creates_used: 0,
          lifetime_creates_limit: 100,
          plan_tier: 'free',
          next_display_txn_seq: 1,
          date_display_format: 'DD-MM-YYYY',
          amount_display_format: 'indian',
          time_display_format: '24h',
          group_accounts_by_type: 0,
          created_at: 't',
          updated_at: 't',
        },
      ],
      account_types: [],
      accounts: [],
      master_scope_settings: [],
      categories: [
        {
          id: 'cat-sip',
          user_id: deviceUser,
          account_id: null,
          name: 'SIP',
          kind: 'expense',
          icon: null,
          is_system: 0,
          is_investment: 1,
          sort_order: 0,
          created_at: 't',
          updated_at: 't',
        },
      ],
      subcategories: [],
      payment_modes: [],
      tags: [],
      payees: [],
      cashback_rates: [],
      recurring_templates: [],
      transactions: [],
      transaction_tags: [],
      transaction_attachments: [],
      account_notes: [],
      account_note_attachments: [],
      sms_helper_settings: [],
      sms_account_keywords: [],
      sms_fingerprint_state: [],
      device_session: [],
      sms_sync_state: [],
    });

    const file = await serializeBackup(db, deviceUser);
    const parsed = parseBackupFile(stringifyBackup(file));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    await commitRestore(db, deviceUser, parsed.file);
    expect(store.categories).toHaveLength(1);
    expect(store.categories![0]!.is_investment).toBe(1);
    expect(store.categories![0]!.name).toBe('SIP');
  });

  it('defaults sms parsing flags omitted from older backups', async () => {
    const deviceUser = 'device-user';
    const { db, store } = createTableStore({
      user_profile: [
        {
          id: deviceUser,
          data_mode: 'offline',
          email: null,
          display_name: null,
          currency_symbol: '₹',
          currency_code: 'INR',
          fy_start_month: 4,
          home_period_type: 'month',
          home_period_custom_start: null,
          home_period_custom_end: null,
          home_period_anchor: null,
          pin_hash: null,
          lifetime_creates_used: 0,
          lifetime_creates_limit: 100,
          plan_tier: 'free',
          next_display_txn_seq: 1,
          date_display_format: 'DD-MM-YYYY',
          amount_display_format: 'indian',
          time_display_format: '24h',
          group_accounts_by_type: 0,
          created_at: 't',
          updated_at: 't',
        },
      ],
      account_types: [],
      accounts: [],
      master_scope_settings: [],
      categories: [],
      subcategories: [],
      payment_modes: [],
      tags: [],
      payees: [],
      cashback_rates: [],
      recurring_templates: [],
      transactions: [],
      transaction_tags: [],
      transaction_attachments: [],
      account_notes: [],
      account_note_attachments: [],
      sms_helper_settings: [
        {
          user_id: deviceUser,
          expense_keywords_json: '["debited"]',
          income_keywords_json: '[]',
          skip_keywords_json: '[]',
          currency_keywords_json: '[]',
          merchant_keywords_json: '[]',
          balance_keywords_json: '[]',
          exclude_account_numbers_json: '[]',
          // pre–v21 backup: no parsing_enabled / live_notifications_enabled
          updated_at: 't',
        },
      ],
      sms_account_keywords: [],
      sms_fingerprint_state: [],
      device_session: [],
      sms_sync_state: [],
    });

    const file = await serializeBackup(db, deviceUser);
    // Simulate an older .embackup that never had the v21 columns.
    const settings = file.tables.sms_helper_settings![0]!;
    delete settings.parsing_enabled;
    delete settings.live_notifications_enabled;

    const parsed = parseBackupFile(stringifyBackup(file));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    await commitRestore(db, deviceUser, parsed.file);

    expect(store.sms_helper_settings).toHaveLength(1);
    expect(store.sms_helper_settings![0]!.parsing_enabled).toBe(0);
    expect(store.sms_helper_settings![0]!.live_notifications_enabled).toBe(0);
    expect(store.sms_helper_settings![0]!.expense_keywords_json).toBe(
      '["debited"]',
    );
  });

  it('accepts older backups without attachments key', async () => {
    const deviceUser = 'device-user';
    const { db, store } = createTableStore({
      user_profile: [
        {
          id: deviceUser,
          data_mode: 'offline',
          email: null,
          display_name: null,
          currency_symbol: '₹',
          currency_code: 'INR',
          fy_start_month: 4,
          home_period_type: 'month',
          home_period_custom_start: null,
          home_period_custom_end: null,
          home_period_anchor: null,
          pin_hash: null,
          lifetime_creates_used: 0,
          lifetime_creates_limit: 100,
          plan_tier: 'free',
          next_display_txn_seq: 1,
          date_display_format: 'DD-MM-YYYY',
          amount_display_format: 'indian',
          time_display_format: '24h',
          created_at: 't',
          updated_at: 't',
        },
      ],
      account_types: [],
      accounts: [],
      master_scope_settings: [],
      categories: [],
      subcategories: [],
      payment_modes: [],
      tags: [],
      payees: [],
      cashback_rates: [],
      recurring_templates: [],
      transactions: [],
      transaction_tags: [],
      transaction_attachments: [],
      sms_helper_settings: [],
      sms_account_keywords: [],
      sms_fingerprint_state: [],
      device_session: [],
      sms_sync_state: [],
    });

    const file = await serializeBackup(db, deviceUser);
    delete file.tables.transaction_attachments;
    file.counts.attachments = 0;
    file.counts.attachmentsBytes = 0;

    const parsed = parseBackupFile(stringifyBackup(file));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    await commitRestore(db, deviceUser, parsed.file);
    expect(store.transaction_attachments ?? []).toHaveLength(0);
  });

  it('defaults accounts is_archived omitted from older backups to live', async () => {
    const deviceUser = 'device-user';
    const { db, store } = createTableStore({
      user_profile: [
        {
          id: deviceUser,
          data_mode: 'offline',
          email: null,
          display_name: null,
          currency_symbol: '₹',
          currency_code: 'INR',
          fy_start_month: 4,
          home_period_type: 'month',
          home_period_custom_start: null,
          home_period_custom_end: null,
          home_period_anchor: null,
          pin_hash: null,
          lifetime_creates_used: 0,
          lifetime_creates_limit: 100,
          plan_tier: 'free',
          next_display_txn_seq: 1,
          date_display_format: 'DD-MM-YYYY',
          amount_display_format: 'indian',
          time_display_format: '24h',
          group_accounts_by_type: 0,
          created_at: 't',
          updated_at: 't',
        },
      ],
      account_types: [],
      accounts: [
        {
          id: 'acc-cash',
          user_id: deviceUser,
          name: 'Cash',
          type: null,
          opening_balance_minor: 0,
          opening_as_of_date: '2026-01-01',
          credit_limit_minor: null,
          billing_cycle_day: null,
          payment_due_day: null,
          color_hex: null,
          icon: null,
          sort_order: 0,
          is_archived: 0,
          created_at: 't',
          updated_at: 't',
        },
      ],
      master_scope_settings: [],
      categories: [],
      subcategories: [],
      payment_modes: [],
      tags: [],
      payees: [],
      cashback_rates: [],
      recurring_templates: [],
      transactions: [],
      transaction_tags: [],
      transaction_attachments: [],
      account_notes: [],
      account_note_attachments: [],
      sms_helper_settings: [],
      sms_account_keywords: [],
      sms_fingerprint_state: [],
      device_session: [],
      sms_sync_state: [],
    });

    const file = await serializeBackup(db, deviceUser);
    for (const account of file.tables.accounts ?? []) {
      delete account.is_archived;
    }

    const parsed = parseBackupFile(stringifyBackup(file));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    await commitRestore(db, deviceUser, parsed.file);

    expect(store.accounts).toHaveLength(1);
    expect(store.accounts![0]!.name).toBe('Cash');
    expect(store.accounts![0]!.is_archived).toBe(0);
  });

  it('round-trips accounts is_archived when present', async () => {
    const deviceUser = 'device-user';
    const { db, store } = createTableStore({
      user_profile: [
        {
          id: deviceUser,
          data_mode: 'offline',
          email: null,
          display_name: null,
          currency_symbol: '₹',
          currency_code: 'INR',
          fy_start_month: 4,
          home_period_type: 'month',
          home_period_custom_start: null,
          home_period_custom_end: null,
          home_period_anchor: null,
          pin_hash: null,
          lifetime_creates_used: 0,
          lifetime_creates_limit: 100,
          plan_tier: 'free',
          next_display_txn_seq: 1,
          date_display_format: 'DD-MM-YYYY',
          amount_display_format: 'indian',
          time_display_format: '24h',
          group_accounts_by_type: 0,
          created_at: 't',
          updated_at: 't',
        },
      ],
      account_types: [],
      accounts: [
        {
          id: 'acc-old',
          user_id: deviceUser,
          name: 'Old card',
          type: null,
          opening_balance_minor: 0,
          opening_as_of_date: '2026-01-01',
          credit_limit_minor: null,
          billing_cycle_day: null,
          payment_due_day: null,
          color_hex: null,
          icon: null,
          sort_order: 0,
          is_archived: 1,
          created_at: 't',
          updated_at: 't',
        },
      ],
      master_scope_settings: [],
      categories: [],
      subcategories: [],
      payment_modes: [],
      tags: [],
      payees: [],
      cashback_rates: [],
      recurring_templates: [],
      transactions: [],
      transaction_tags: [],
      transaction_attachments: [],
      account_notes: [],
      account_note_attachments: [],
      sms_helper_settings: [],
      sms_account_keywords: [],
      sms_fingerprint_state: [],
      device_session: [],
      sms_sync_state: [],
    });

    const file = await serializeBackup(db, deviceUser);
    expect(file.tables.accounts![0]!.is_archived).toBe(1);

    const parsed = parseBackupFile(stringifyBackup(file));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    await commitRestore(db, deviceUser, parsed.file);
    expect(store.accounts).toHaveLength(1);
    expect(store.accounts![0]!.name).toBe('Old card');
    expect(store.accounts![0]!.is_archived).toBe(1);
  });

  it('round-trips accounts reward_point_value_paise when present', async () => {
    const deviceUser = 'device-user';
    const { db, store } = createTableStore({
      user_profile: [
        {
          id: deviceUser,
          data_mode: 'offline',
          email: null,
          display_name: null,
          currency_symbol: '₹',
          currency_code: 'INR',
          fy_start_month: 4,
          home_period_type: 'month',
          home_period_custom_start: null,
          home_period_custom_end: null,
          home_period_anchor: null,
          pin_hash: null,
          lifetime_creates_used: 0,
          lifetime_creates_limit: 100,
          plan_tier: 'free',
          next_display_txn_seq: 1,
          date_display_format: 'DD-MM-YYYY',
          amount_display_format: 'indian',
          time_display_format: '24h',
          group_accounts_by_type: 0,
          created_at: 't',
          updated_at: 't',
        },
      ],
      account_types: [],
      accounts: [
        {
          id: 'acc-points',
          user_id: deviceUser,
          name: 'Points card',
          type: null,
          opening_balance_minor: 0,
          opening_as_of_date: '2026-01-01',
          credit_limit_minor: null,
          billing_cycle_day: null,
          payment_due_day: null,
          color_hex: null,
          icon: null,
          sort_order: 0,
          reward_point_value_paise: 25,
          is_archived: 0,
          created_at: 't',
          updated_at: 't',
        },
      ],
      master_scope_settings: [],
      categories: [],
      subcategories: [],
      payment_modes: [],
      tags: [],
      payees: [],
      cashback_rates: [],
      recurring_templates: [],
      transactions: [],
      transaction_tags: [],
      transaction_attachments: [],
      account_notes: [],
      account_note_attachments: [],
      sms_helper_settings: [],
      sms_account_keywords: [],
      sms_fingerprint_state: [],
      device_session: [],
      sms_sync_state: [],
    });

    const file = await serializeBackup(db, deviceUser);
    expect(file.tables.accounts![0]!.reward_point_value_paise).toBe(25);

    const parsed = parseBackupFile(stringifyBackup(file));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    await commitRestore(db, deviceUser, parsed.file);
    expect(store.accounts).toHaveLength(1);
    expect(store.accounts![0]!.name).toBe('Points card');
    expect(store.accounts![0]!.reward_point_value_paise).toBe(25);
  });

  it('round-trips a transaction reward_point_value_paise snapshot when present', async () => {
    const deviceUser = 'device-user';
    const { db, store } = createTableStore({
      user_profile: [
        {
          id: deviceUser,
          pin_hash: null,
          lifetime_creates_used: 0,
          next_display_txn_seq: 2,
        },
      ],
      accounts: [
        {
          id: 'acc-points',
          user_id: deviceUser,
          name: 'Points card',
          opening_balance_minor: 0,
          opening_as_of_date: '2026-01-01',
          is_archived: 0,
          created_at: 't',
          updated_at: 't',
        },
      ],
      transactions: [
        {
          id: 'tx-points',
          user_id: deviceUser,
          display_id: 'T-000001',
          transaction_date: '2026-08-01',
          transaction_time: null,
          sort_key: 1,
          type: 'expense',
          income_amount_minor: 0,
          expense_amount_minor: 100_000,
          transfer_amount_minor: 0,
          outflow_account_id: 'acc-points',
          inflow_account_id: null,
          category_id: null,
          subcategory_id: null,
          payment_mode_id: null,
          payee_id: null,
          remarks: null,
          cashback_percent_bp: 500,
          cashback_rate_set: 1,
          reward_point_value_paise: 25,
          linked_transaction_id: null,
          is_reconciled: 0,
          status: 'manual',
          sms_body: null,
          recurring_template_id: null,
          created_at: 't',
          updated_at: 't',
        },
      ],
    });

    const file = await serializeBackup(db, deviceUser);
    expect(file.tables.transactions![0]!.reward_point_value_paise).toBe(25);

    store.transactions = [];
    const parsed = parseBackupFile(stringifyBackup(file));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    await commitRestore(db, deviceUser, parsed.file);
    expect(store.transactions).toHaveLength(1);
    expect(store.transactions![0]!.reward_point_value_paise).toBe(25);
    expect(store.transactions![0]!.is_reconciled).toBe(0);
  });

  it('defaults reward_point_value_paise omitted from older backups to 1 pt = ₹1.00', async () => {
    const deviceUser = 'device-user';
    const { db, store } = createTableStore({
      user_profile: [
        {
          id: deviceUser,
          data_mode: 'offline',
          email: null,
          display_name: null,
          currency_symbol: '₹',
          currency_code: 'INR',
          fy_start_month: 4,
          home_period_type: 'month',
          home_period_custom_start: null,
          home_period_custom_end: null,
          home_period_anchor: null,
          pin_hash: null,
          lifetime_creates_used: 0,
          lifetime_creates_limit: 100,
          plan_tier: 'free',
          next_display_txn_seq: 1,
          date_display_format: 'DD-MM-YYYY',
          amount_display_format: 'indian',
          time_display_format: '24h',
          group_accounts_by_type: 0,
          created_at: 't',
          updated_at: 't',
        },
      ],
      account_types: [],
      accounts: [
        {
          id: 'acc-old',
          user_id: deviceUser,
          name: 'Old card',
          type: null,
          opening_balance_minor: 0,
          opening_as_of_date: '2026-01-01',
          credit_limit_minor: null,
          billing_cycle_day: null,
          payment_due_day: null,
          color_hex: null,
          icon: null,
          sort_order: 0,
          reward_point_value_paise: 25,
          is_archived: 0,
          created_at: 't',
          updated_at: 't',
        },
      ],
      master_scope_settings: [],
      categories: [],
      subcategories: [],
      payment_modes: [],
      tags: [],
      payees: [],
      cashback_rates: [],
      recurring_templates: [],
      transactions: [
        {
          id: 'tx-old',
          user_id: deviceUser,
          display_id: 'T-000001',
          transaction_date: '2026-08-01',
          transaction_time: null,
          sort_key: 1,
          type: 'expense',
          income_amount_minor: 0,
          expense_amount_minor: 100,
          transfer_amount_minor: 0,
          outflow_account_id: 'acc-old',
          inflow_account_id: null,
          category_id: null,
          subcategory_id: null,
          payment_mode_id: null,
          payee_id: null,
          remarks: null,
          cashback_percent_bp: 500,
          cashback_rate_set: 1,
          reward_point_value_paise: 25,
          linked_transaction_id: null,
          is_reconciled: 0,
          status: 'manual',
          sms_body: null,
          recurring_template_id: null,
          created_at: 't',
          updated_at: 't',
        },
      ],
      transaction_tags: [],
      transaction_attachments: [],
      account_notes: [],
      account_note_attachments: [],
      sms_helper_settings: [],
      sms_account_keywords: [],
      sms_fingerprint_state: [],
      device_session: [],
      sms_sync_state: [],
    });

    const file = await serializeBackup(db, deviceUser);
    for (const account of file.tables.accounts ?? []) {
      delete account.reward_point_value_paise;
    }
    for (const tx of file.tables.transactions ?? []) {
      delete tx.reward_point_value_paise;
    }

    const parsed = parseBackupFile(stringifyBackup(file));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    await commitRestore(db, deviceUser, parsed.file);

    expect(store.accounts).toHaveLength(1);
    expect(store.accounts![0]!.reward_point_value_paise).toBe(100);
    expect(store.transactions).toHaveLength(1);
    expect(store.transactions![0]!.reward_point_value_paise).toBe(100);
  });

  it('refuses a missing user profile and leaves the live ledger', async () => {
    const deviceUser = 'device-user';
    const { db, store } = createTableStore({
      user_profile: [{ id: deviceUser, pin_hash: null }],
      accounts: [
        {
          id: 'acc-keep',
          user_id: deviceUser,
          name: 'Keep me',
        },
      ],
    });

    const file = emptyRestoreFile({
      user_profile: [],
    });

    await expect(commitRestore(db, deviceUser, file)).rejects.toThrow(
      RESTORE_MISSING_PROFILE_MESSAGE,
    );
    expect(store.accounts).toHaveLength(1);
    expect(store.accounts![0]!.name).toBe('Keep me');
  });

  it('refuses an orphan transaction and leaves the live ledger', async () => {
    const deviceUser = 'device-user';
    const { db, store } = createTableStore({
      user_profile: [{ id: deviceUser, pin_hash: null }],
      accounts: [
        {
          id: 'acc-keep',
          user_id: deviceUser,
          name: 'Keep me',
        },
      ],
    });

    const file = emptyRestoreFile({
      user_profile: [{ id: deviceUser }],
      accounts: [{ id: 'acc-cash', user_id: deviceUser, name: 'Cash' }],
      transactions: [
        {
          id: 'txn-orphan',
          user_id: deviceUser,
          outflow_account_id: 'acc-missing',
        },
      ],
    });

    await expect(commitRestore(db, deviceUser, file)).rejects.toThrow(
      RESTORE_ORPHAN_MESSAGE,
    );
    expect(store.accounts).toHaveLength(1);
    expect(store.accounts![0]!.name).toBe('Keep me');
    expect(store.transactions ?? []).toHaveLength(0);
  });

  it('round-trips a leftover parent plus subcategory slice listed first', async () => {
    const deviceUser = 'device-user';
    const parent = {
      id: 'bud-groc',
      user_id: deviceUser,
      category_id: 'cat-1',
      subcategory_id: null,
      parent_budget_id: null,
      grain: 'month',
      amount_minor: 1500000,
      start_iso: '2026-04-01',
      end_iso: null,
      created_at: 't',
      updated_at: 't',
    };
    const slice = {
      id: 'bud-fruit',
      user_id: deviceUser,
      category_id: 'cat-1',
      subcategory_id: 'sub-1',
      parent_budget_id: 'bud-groc',
      grain: 'month',
      amount_minor: 1200000,
      start_iso: '2026-04-01',
      end_iso: null,
      created_at: 't',
      updated_at: 't',
    };
    const { db, store } = createTableStore({
      user_profile: [
        {
          id: deviceUser,
          pin_hash: null,
          lifetime_creates_used: 0,
          next_display_txn_seq: 1,
        },
      ],
      categories: [{ id: 'cat-1', user_id: deviceUser, name: 'Groceries' }],
      subcategories: [
        {
          id: 'sub-1',
          user_id: deviceUser,
          category_id: 'cat-1',
          name: 'Fruit',
        },
      ],
      budgets: [slice, parent],
    });

    const file = await serializeBackup(db, deviceUser);
    expect(file.tables.budgets).toHaveLength(2);

    store.budgets = [];
    const parsed = parseBackupFile(stringifyBackup(file));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    await commitRestore(db, deviceUser, parsed.file);
    expect(store.budgets).toHaveLength(2);
    const byId = Object.fromEntries(
      (store.budgets ?? []).map((row) => [String(row.id), row]),
    );
    expect(byId['bud-groc']?.amount_minor).toBe(1500000);
    expect(byId['bud-groc']?.end_iso).toBeNull();
    expect(byId['bud-fruit']?.amount_minor).toBe(1200000);
    expect(byId['bud-fruit']?.parent_budget_id).toBe('bud-groc');
    expect(byId['bud-fruit']?.subcategory_id).toBe('sub-1');
  });

  it('wipes live budgets when restoring an older file without the table', async () => {
    const deviceUser = 'device-user';
    const { db, store } = createTableStore({
      user_profile: [{ id: deviceUser, pin_hash: null }],
      budgets: [
        {
          id: 'bud-live',
          user_id: deviceUser,
          category_id: 'cat-1',
          amount_minor: 50000,
        },
      ],
    });

    const file = emptyRestoreFile({
      user_profile: [{ id: deviceUser }],
    });

    await commitRestore(db, deviceUser, file);
    expect(store.budgets ?? []).toHaveLength(0);
  });

  it('refuses an orphan leftover slice and leaves live budgets', async () => {
    const deviceUser = 'device-user';
    const { db, store } = createTableStore({
      user_profile: [{ id: deviceUser, pin_hash: null }],
      budgets: [
        {
          id: 'bud-keep',
          user_id: deviceUser,
          category_id: 'cat-1',
          amount_minor: 50000,
        },
      ],
    });

    const file = emptyRestoreFile({
      user_profile: [{ id: deviceUser }],
      categories: [{ id: 'cat-1', user_id: deviceUser }],
      budgets: [
        {
          id: 'bud-fruit',
          user_id: deviceUser,
          category_id: 'cat-1',
          parent_budget_id: 'bud-missing',
        },
      ],
    });

    await expect(commitRestore(db, deviceUser, file)).rejects.toThrow(
      RESTORE_ORPHAN_MESSAGE,
    );
    expect(store.budgets).toHaveLength(1);
    expect(store.budgets![0]!.id).toBe('bud-keep');
  });

  it('round-trips bill trackers, cycles, payments, notes, and note files', async () => {
    const deviceUser = 'device-user';
    const { db, store } = createTableStore({
      user_profile: [
        {
          id: deviceUser,
          pin_hash: null,
          lifetime_creates_used: 0,
          next_display_txn_seq: 1,
        },
      ],
      bill_trackers: [
        {
          id: 'bt-1',
          user_id: deviceUser,
          name: 'Amex',
          icon: '💳',
          billing_cycle_day: 15,
          payment_grace_days: 20,
          sort_order: 0,
          created_at: 't',
          updated_at: 't',
        },
      ],
      bill_tracker_cycles: [
        {
          id: 'cyc-1',
          user_id: deviceUser,
          tracker_id: 'bt-1',
          close_iso: '2026-08-15',
          period_start_iso: '2026-07-16',
          period_end_iso: '2026-08-15',
          due_iso: '2026-09-04',
          statement_amount_minor: 500000,
          paid_ticked: 1,
          paid_ticked_on_iso: '2026-08-20',
          created_at: 't',
          updated_at: 't',
        },
      ],
      bill_tracker_payments: [
        {
          id: 'pay-1',
          user_id: deviceUser,
          cycle_id: 'cyc-1',
          amount_minor: 500000,
          paid_on_iso: '2026-08-20',
          created_at: 't',
          updated_at: 't',
        },
      ],
      bill_tracker_notes: [
        {
          id: 'btn-1',
          user_id: deviceUser,
          tracker_id: 'bt-1',
          body: 'CVV in locker',
          created_at: 't',
          updated_at: 't',
        },
      ],
      bill_tracker_note_attachments: [
        {
          id: 'bt-att-1',
          user_id: deviceUser,
          bill_tracker_note_id: 'btn-1',
          original_filename: 'bill.pdf',
          content_type: 'application/pdf',
          byte_size: 100,
          storage_key: 'attachments/bt-att-1',
          created_at: 't',
          updated_at: 't',
        },
      ],
    });

    const file = await serializeBackup(db, deviceUser);
    expect(file.tables.bill_trackers).toHaveLength(1);
    expect(file.tables.bill_tracker_cycles![0]!.paid_ticked_on_iso).toBe(
      '2026-08-20',
    );
    expect(file.tables.bill_tracker_notes![0]!.body).toBe('CVV in locker');
    expect(file.counts.attachments).toBe(1);
    expect(file.counts.attachmentsBytes).toBe(100);

    store.bill_trackers = [];
    store.bill_tracker_cycles = [];
    store.bill_tracker_payments = [];
    store.bill_tracker_notes = [];
    store.bill_tracker_note_attachments = [];

    const parsed = parseBackupFile(stringifyBackup(file));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    await commitRestore(db, deviceUser, parsed.file);
    expect(store.bill_trackers).toHaveLength(1);
    expect(store.bill_trackers![0]!.name).toBe('Amex');
    expect(store.bill_tracker_cycles![0]!.statement_amount_minor).toBe(500000);
    expect(store.bill_tracker_payments![0]!.amount_minor).toBe(500000);
    expect(store.bill_tracker_notes![0]!.body).toBe('CVV in locker');
    expect(store.bill_tracker_note_attachments![0]!.id).toBe('bt-att-1');
  });

  it('wipes live bill trackers when restoring an older file without the tables', async () => {
    const deviceUser = 'device-user';
    const { db, store } = createTableStore({
      user_profile: [{ id: deviceUser, pin_hash: null }],
      bill_trackers: [
        { id: 'bt-live', user_id: deviceUser, name: 'Keep?' },
      ],
      bill_tracker_cycles: [
        { id: 'cyc-live', user_id: deviceUser, tracker_id: 'bt-live' },
      ],
    });

    const file = emptyRestoreFile({
      user_profile: [{ id: deviceUser }],
    });

    await commitRestore(db, deviceUser, file);
    expect(store.bill_trackers ?? []).toHaveLength(0);
    expect(store.bill_tracker_cycles ?? []).toHaveLength(0);
  });

  it('refuses an orphan tracker cycle and leaves live trackers', async () => {
    const deviceUser = 'device-user';
    const { db, store } = createTableStore({
      user_profile: [{ id: deviceUser, pin_hash: null }],
      bill_trackers: [
        { id: 'bt-keep', user_id: deviceUser, name: 'Keep me' },
      ],
    });

    const file = emptyRestoreFile({
      user_profile: [{ id: deviceUser }],
      bill_trackers: [{ id: 'bt-1', user_id: deviceUser, name: 'Amex' }],
      bill_tracker_cycles: [
        { id: 'cyc-orphan', user_id: deviceUser, tracker_id: 'bt-missing' },
      ],
    });

    await expect(commitRestore(db, deviceUser, file)).rejects.toThrow(
      RESTORE_ORPHAN_MESSAGE,
    );
    expect(store.bill_trackers).toHaveLength(1);
    expect(store.bill_trackers![0]!.id).toBe('bt-keep');
  });

  it('round-trips recurring templates, skip dates, cashback_rate_set, and tags', async () => {
    const deviceUser = 'device-user';
    const { db, store } = createTableStore({
      user_profile: [
        {
          id: deviceUser,
          pin_hash: null,
          lifetime_creates_used: 0,
          next_display_txn_seq: 1,
        },
      ],
      account_types: [
        {
          user_id: deviceUser,
          name: 'Bank',
          is_system: 0,
          is_credit_card: 0,
          sort_order: 0,
          created_at: 't',
          updated_at: 't',
        },
      ],
      accounts: [
        {
          id: 'acc-1',
          user_id: deviceUser,
          name: 'Cash',
          type: 'Bank',
        },
      ],
      categories: [
        {
          id: 'cat-1',
          user_id: deviceUser,
          name: 'Rent',
          kind: 'expense',
        },
      ],
      tags: [
        {
          id: 'tag-1',
          user_id: deviceUser,
          name: 'Home',
        },
      ],
      recurring_templates: [
        {
          id: 'tpl-1',
          user_id: deviceUser,
          name: 'Monthly rent',
          is_active: 1,
          type: 'expense',
          income_amount_minor: 0,
          expense_amount_minor: 1500000,
          transfer_amount_minor: 0,
          outflow_account_id: 'acc-1',
          inflow_account_id: null,
          category_id: 'cat-1',
          subcategory_id: null,
          payment_mode_id: null,
          payee_id: null,
          remarks: 'Landlord',
          cashback_percent_bp: 0,
          cashback_rate_set: 0,
          pattern: 'monthly',
          weekly_weekday: null,
          weekly_days_mask: null,
          month_day: 5,
          annual_month: null,
          annual_day: null,
          start_date: '2026-04-05',
          transaction_time: '09:30',
          end_date: null,
          last_posted_date: '2026-07-05',
          next_due_date: '2026-08-05',
          skip_dates: '["2026-06-05"]',
          created_at: 't',
          updated_at: 't',
        },
        {
          id: 'tpl-cb',
          user_id: deviceUser,
          name: 'Card spend',
          is_active: 1,
          type: 'expense',
          income_amount_minor: 0,
          expense_amount_minor: 50000,
          transfer_amount_minor: 0,
          outflow_account_id: 'acc-1',
          inflow_account_id: null,
          category_id: 'cat-1',
          subcategory_id: null,
          payment_mode_id: null,
          payee_id: null,
          remarks: null,
          cashback_percent_bp: 500,
          cashback_rate_set: 1,
          pattern: 'monthly',
          weekly_weekday: null,
          weekly_days_mask: null,
          month_day: 1,
          annual_month: null,
          annual_day: null,
          start_date: '2026-01-01',
          transaction_time: null,
          end_date: null,
          last_posted_date: null,
          next_due_date: '2026-09-01',
          skip_dates: null,
          created_at: 't',
          updated_at: 't',
        },
      ],
      recurring_template_tags: [
        {
          template_id: 'tpl-1',
          tag_id: 'tag-1',
          user_id: deviceUser,
        },
      ],
    });

    const file = await serializeBackup(db, deviceUser);
    expect(file.tables.recurring_templates).toHaveLength(2);
    expect(file.tables.recurring_template_tags).toHaveLength(1);

    store.recurring_templates = [];
    store.recurring_template_tags = [];
    const parsed = parseBackupFile(stringifyBackup(file));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    await commitRestore(db, deviceUser, parsed.file);
    expect(store.recurring_templates).toHaveLength(2);
    const byId = Object.fromEntries(
      (store.recurring_templates ?? []).map((row) => [String(row.id), row]),
    );
    expect(byId['tpl-1']?.next_due_date).toBe('2026-08-05');
    expect(byId['tpl-1']?.skip_dates).toBe('["2026-06-05"]');
    expect(byId['tpl-1']?.transaction_time).toBe('09:30');
    expect(byId['tpl-1']?.expense_amount_minor).toBe(1500000);
    expect(byId['tpl-1']?.cashback_rate_set).toBe(0);
    expect(byId['tpl-cb']?.cashback_percent_bp).toBe(500);
    expect(byId['tpl-cb']?.cashback_rate_set).toBe(1);
    expect(store.recurring_template_tags).toHaveLength(1);
    expect(store.recurring_template_tags![0]!.tag_id).toBe('tag-1');
    expect(store.recurring_template_tags![0]!.template_id).toBe('tpl-1');
  });
});

function emptyRestoreFile(
  tables: FullBackupFileV1['tables'],
): FullBackupFileV1 {
  return {
    formatVersion: 1,
    schemaVersion: SCHEMA_VERSION,
    exportedAt: '2026-08-16T00:00:00.000Z',
    counts: {
      masters: {
        accounts: 0,
        accountTypes: 0,
        categories: 0,
        subcategories: 0,
        payees: 0,
        paymentModes: 0,
        tags: 0,
        cashbackRates: 0,
        recurringTemplates: 0,
      },
      transactions: { income: 0, expense: 0, transfer: 0, total: 0 },
      attachments: 0,
      attachmentsBytes: 0,
      budgets: 0,
      billTrackers: 0,
      accountNotes: 0,
      smsFingerprints: 0,
      smsMappings: 0,
      payeeAliases: 0,
      cashbackCapRules: 0,
      bankCheckDays: 0,
      transactionAttachments: 0,
      accountNoteAttachments: 0,
      billTrackerNoteAttachments: 0,
      smsSyncState: 0,
      masterScopeSettings: 0,
      smsAccountKeywords: 0,
      recurringTemplateTags: 0,
      transactionTags: 0,
      billTrackerCycles: 0,
      billTrackerPayments: 0,
      billTrackerNotes: 0,
      cashbackCapRuleRates: 0,
      cashbackCapPeriodOverrides: 0,
    },
    tables,
  };
}
