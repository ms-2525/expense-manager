import type { AppDatabase } from '../dbWrite';
import {
  readAccountLedgerMemoryCache,
  writeAccountLedgerMemoryCache,
} from '../accountLedgerMemoryCache';
import {
  readCardsHubPaintCache,
  writeCardsHubPaintCache,
} from '../cardsHubPaintCache';
import {
  readGlobalRecentPaintCache,
  writeGlobalRecentPaintCache,
} from '../globalRecentPaintCache';
import {
  readHomeMoneyPaintCache,
  writeHomeMoneyPaintCache,
} from '../homeMoneyPaintCache';
import { getPaintEpoch, resetPaintEpochForTests } from '../paintEpoch';
import { clearAllPaints } from '../paintInvalidation';
import {
  encodeHomePeriodForRow,
  getUserProfile,
  mapHomePeriodFromRow,
  updateAmountDisplayFormat,
  updateCardPaymentReminderPrefs,
  updateCurrency,
  updateDateDisplayFormat,
  updateFyStartMonth,
  updateGroupAccountsByType,
  updateHomePeriod,
  updateTimeDisplayFormat,
  type UserProfile,
} from '../profile';
import type { AccountLedger } from '../transactions';
import type { DateDisplayFormat } from '@/domain/dates';

describe('mapHomePeriodFromRow / encodeHomePeriodForRow', () => {
  it('round-trips day with anchor', () => {
    const encoded = encodeHomePeriodForRow({
      mode: 'day',
      anchorIso: '2026-08-01',
    });
    expect(encoded).toEqual({
      home_period_type: 'day',
      home_period_custom_start: null,
      home_period_custom_end: null,
      home_period_anchor: '2026-08-01',
    });
    expect(mapHomePeriodFromRow(encoded)).toEqual({
      mode: 'day',
      anchorIso: '2026-08-01',
    });
  });

  it('round-trips month / week / year', () => {
    for (const mode of ['week', 'month', 'year'] as const) {
      const state = { mode, anchorIso: '2026-03-15' as const };
      expect(mapHomePeriodFromRow(encodeHomePeriodForRow(state))).toEqual(
        state,
      );
    }
  });

  it('round-trips custom range', () => {
    const state = {
      mode: 'custom' as const,
      startIso: '2026-01-01',
      endIso: '2026-01-10',
    };
    const encoded = encodeHomePeriodForRow(state);
    expect(encoded.home_period_type).toBe('custom');
    expect(encoded.home_period_custom_start).toBe('2026-01-01');
    expect(encoded.home_period_custom_end).toBe('2026-01-10');
    expect(mapHomePeriodFromRow(encoded)).toEqual(state);
  });

  it('encodes all_time as custom with null bounds; maps back', () => {
    const encoded = encodeHomePeriodForRow({ mode: 'all_time' });
    expect(encoded).toEqual({
      home_period_type: 'custom',
      home_period_custom_start: null,
      home_period_custom_end: null,
      home_period_anchor: null,
    });
    expect(mapHomePeriodFromRow(encoded)).toEqual({ mode: 'all_time' });
  });

  it('default month when type missing', () => {
    const mapped = mapHomePeriodFromRow({
      home_period_type: null,
      home_period_custom_start: null,
      home_period_custom_end: null,
      home_period_anchor: null,
    });
    // Falls through to defaultHomePeriodState() when type unknown —
    // null type is treated as 'month' path with today anchor via trim default.
    expect(mapped.mode).toBe('month');
  });

  it('rejects overlong custom on encode', () => {
    expect(() =>
      encodeHomePeriodForRow({
        mode: 'custom',
        startIso: '2026-01-01',
        endIso: '2027-12-31',
      }),
    ).toThrow(/360/);
  });
});

type ProfileStore = {
  id: string;
  currency_symbol: string;
  currency_code: string;
  data_mode: string;
  date_display_format: string;
  amount_display_format: string;
  time_display_format: string;
  fy_start_month: number;
  home_period_type: string;
  home_period_custom_start: string | null;
  home_period_custom_end: string | null;
  home_period_anchor: string | null;
  group_accounts_by_type: number;
  card_payment_reminder_enabled: number;
  card_payment_reminder_time: string;
};

function createProfileDb(row: ProfileStore): AppDatabase {
  const db = {
    async getFirstAsync<T>(sql: string, ...params: unknown[]): Promise<T | null> {
      if (!sql.includes('FROM user_profile')) return null;
      if (params[0] !== row.id) return null;
      return { ...row } as T;
    },
    async runAsync(sql: string, ...params: unknown[]) {
      if (!sql.includes('UPDATE user_profile')) {
        return { changes: 0, lastInsertRowId: 0 };
      }
      const id = params[params.length - 1];
      if (id !== row.id) return { changes: 0, lastInsertRowId: 0 };
      if (sql.includes('card_payment_reminder_enabled')) {
        row.card_payment_reminder_enabled = params[0] as number;
        row.card_payment_reminder_time = params[1] as string;
      } else if (sql.includes('home_period_type')) {
        row.home_period_type = params[0] as string;
        row.home_period_custom_start = params[1] as string | null;
        row.home_period_custom_end = params[2] as string | null;
        row.home_period_anchor = params[3] as string | null;
      } else if (sql.includes('currency_symbol')) {
        row.currency_symbol = params[0] as string;
        row.currency_code = params[1] as string;
      } else if (sql.includes('date_display_format')) {
        row.date_display_format = params[0] as string;
      } else if (sql.includes('amount_display_format')) {
        row.amount_display_format = params[0] as string;
      } else if (sql.includes('time_display_format')) {
        row.time_display_format = params[0] as string;
      } else if (sql.includes('fy_start_month')) {
        row.fy_start_month = params[0] as number;
      } else if (sql.includes('group_accounts_by_type')) {
        row.group_accounts_by_type = params[0] as number;
      }
      return { changes: 1, lastInsertRowId: 0 };
    },
  };
  return db as unknown as AppDatabase;
}

function freshProfile(): ProfileStore {
  return {
    id: 'u1',
    currency_symbol: '₹',
    currency_code: 'INR',
    data_mode: 'local',
    date_display_format: 'DD-MM-YYYY',
    amount_display_format: 'indian',
    time_display_format: '24h',
    fy_start_month: 4,
    home_period_type: 'month',
    home_period_custom_start: null,
    home_period_custom_end: null,
    home_period_anchor: '2026-08-01',
    group_accounts_by_type: 0,
    card_payment_reminder_enabled: 0,
    card_payment_reminder_time: '09:00',
  };
}

function stubLedger(accountId: string): AccountLedger {
  return {
    account: {
      id: accountId,
      userId: 'u1',
      name: 'Test',
      type: 'Bank',
      isCreditCard: false,
      openingBalanceMinor: 0,
      openingAsOfDate: '2020-01-01',
      creditLimitMinor: null,
      billingCycleDay: null,
      paymentDueDay: null,
      minimumBalanceMinor: null,
      colorHex: null,
      icon: null,
      sortOrder: 0,
      rewardPointValuePaise: 100,
      isArchived: false,
      createdAt: '',
      updatedAt: '',
    },
    lines: [],
    currentBalanceMinor: 100,
    openingBalanceMinor: 0,
  };
}

function homePaint(balance: number) {
  return {
    accounts: [],
    accountTypes: [],
    groupAccountsByType: false,
    balancesById: new Map([['a1', balance]]),
    periodStatLines: [],
    lastTxnById: new Map(),
    lastTxnReconciledById: new Map(),
    currencySymbol: '₹',
    dateDisplayFormat: 'DD-MM-YYYY' as const,
    amountDisplayFormat: 'indian' as const,
    fyStartMonth: 4,
    period: { mode: 'month' as const, anchorIso: '2026-08-01' },
  };
}

function seedProfilePaints(userId: string, epoch?: number) {
  writeHomeMoneyPaintCache(userId, homePaint(1), epoch);
  writeAccountLedgerMemoryCache(
    userId,
    'a1',
    {
      ledger: stubLedger('a1'),
      currencySymbol: '₹',
      dateDisplayFormat: 'DD-MM-YYYY',
      amountDisplayFormat: 'indian',
      fyStartMonth: 4,
    },
    epoch,
  );
  writeCardsHubPaintCache(
    userId,
    {
      active: [],
      archived: [],
      currencySymbol: '₹',
      dateDisplayFormat: 'DD-MM-YYYY',
      amountDisplayFormat: 'indian',
      todayIso: '2026-08-04',
    },
    epoch,
  );
  writeGlobalRecentPaintCache(
    userId,
    {
      rows: [],
      limit: 20,
      hasMore: false,
      currencySymbol: '₹',
      dateDisplayFormat: 'DD-MM-YYYY',
      amountDisplayFormat: 'indian',
    },
    epoch,
  );
}

function expectProfilePaintsCleared(userId: string, epochBefore: number) {
  expect(getPaintEpoch()).toBe(epochBefore + 1);
  expect(readHomeMoneyPaintCache(userId)).toBeNull();
  expect(readAccountLedgerMemoryCache(userId, 'a1')).toBeNull();
  expect(readCardsHubPaintCache(userId)).toBeNull();
  expect(readGlobalRecentPaintCache(userId)).toBeNull();
  expect(readHomeMoneyPaintCache('u2')).not.toBeNull();
  expect(readCardsHubPaintCache('u2')).not.toBeNull();
  expect(readGlobalRecentPaintCache('u2')).not.toBeNull();
}

describe('profile display pref paint', () => {
  beforeEach(() => {
    clearAllPaints();
    resetPaintEpochForTests();
  });

  afterAll(() => {
    clearAllPaints();
    resetPaintEpochForTests();
  });

  const saves: {
    name: string;
    run: (db: AppDatabase) => Promise<UserProfile>;
    read: (profile: UserProfile) => unknown;
    expected: unknown;
  }[] = [
    {
      name: 'date format',
      run: (db) => updateDateDisplayFormat(db, 'u1', 'YYYY-MM-DD'),
      read: (profile) => profile.dateDisplayFormat,
      expected: 'YYYY-MM-DD',
    },
    {
      name: 'amount format',
      run: (db) => updateAmountDisplayFormat(db, 'u1', 'western'),
      read: (profile) => profile.amountDisplayFormat,
      expected: 'western',
    },
    {
      name: 'time format',
      run: (db) => updateTimeDisplayFormat(db, 'u1', '12h'),
      read: (profile) => profile.timeDisplayFormat,
      expected: '12h',
    },
    {
      name: 'currency',
      run: (db) => updateCurrency(db, 'u1', { symbol: '$', code: 'usd' }),
      read: (profile) => [profile.currencySymbol, profile.currencyCode],
      expected: ['$', 'USD'],
    },
    {
      name: 'financial year month',
      run: (db) => updateFyStartMonth(db, 'u1', 1),
      read: (profile) => profile.fyStartMonth,
      expected: 1,
    },
    {
      name: 'home period',
      run: (db) =>
        updateHomePeriod(db, 'u1', { mode: 'year', anchorIso: '2026-04-01' }),
      read: (profile) => profile.homePeriod,
      expected: { mode: 'year', anchorIso: '2026-04-01' },
    },
    {
      name: 'group accounts by type',
      run: (db) => updateGroupAccountsByType(db, 'u1', true),
      read: (profile) => profile.groupAccountsByType,
      expected: true,
    },
    {
      name: 'card reminder prefs',
      run: (db) =>
        updateCardPaymentReminderPrefs(db, 'u1', {
          enabled: true,
          timeHm: '10:30',
        }),
      read: (profile) => [
        profile.cardPaymentReminderEnabled,
        profile.cardPaymentReminderTimeHm,
      ],
      expected: [true, '10:30'],
    },
  ];

  it.each(saves)(
    '$name bumps the epoch and clears Home, ledger, Cards, and global recent',
    async (save) => {
      const db = createProfileDb(freshProfile());
      seedProfilePaints('u1');
      seedProfilePaints('u2');
      const epoch = getPaintEpoch();
      const profile = await save.run(db);
      expect(save.read(profile)).toEqual(save.expected);
      expectProfilePaintsCleared('u1', epoch);
    },
  );

  it('reading the profile does not clear paints or bump the epoch', async () => {
    const db = createProfileDb(freshProfile());
    seedProfilePaints('u1');
    const epoch = getPaintEpoch();
    const profile = await getUserProfile(db, 'u1');
    expect(profile?.dateDisplayFormat).toBe('DD-MM-YYYY');
    expect(getPaintEpoch()).toBe(epoch);
    expect(readHomeMoneyPaintCache('u1')).not.toBeNull();
    expect(readAccountLedgerMemoryCache('u1', 'a1')).not.toBeNull();
    expect(readCardsHubPaintCache('u1')).not.toBeNull();
    expect(readGlobalRecentPaintCache('u1')).not.toBeNull();
  });

  it('a failed or rejected display save does not clear paints', async () => {
    const db = createProfileDb(freshProfile());
    seedProfilePaints('u1');
    const epoch = getPaintEpoch();
    await expect(
      updateDateDisplayFormat(db, 'missing', 'MM-DD-YYYY'),
    ).rejects.toThrow(/Could not save date format/);
    await expect(
      updateDateDisplayFormat(db, 'u1', 'nope' as DateDisplayFormat),
    ).rejects.toThrow(/Unsupported date format/);
    await expect(
      updateCardPaymentReminderPrefs(db, 'u1', { enabled: true, timeHm: '' }),
    ).rejects.toThrow(/valid reminder time/);
    expect(getPaintEpoch()).toBe(epoch);
    expect(readHomeMoneyPaintCache('u1')).not.toBeNull();
    expect(readAccountLedgerMemoryCache('u1', 'a1')).not.toBeNull();
    expect(readCardsHubPaintCache('u1')).not.toBeNull();
    expect(readGlobalRecentPaintCache('u1')).not.toBeNull();
  });

  it('a snapshot write that started before a display save cannot land after it', async () => {
    const db = createProfileDb(freshProfile());
    const epoch = getPaintEpoch();
    seedProfilePaints('u1', epoch);
    await updateDateDisplayFormat(db, 'u1', 'YYYY-MM-DD');
    expect(getPaintEpoch()).toBe(epoch + 1);
    expect(writeHomeMoneyPaintCache('u1', homePaint(999), epoch)).toBe(false);
    expect(readHomeMoneyPaintCache('u1')).toBeNull();
    expect(
      writeAccountLedgerMemoryCache(
        'u1',
        'a1',
        {
          ledger: stubLedger('a1'),
          currencySymbol: '₹',
          dateDisplayFormat: 'DD-MM-YYYY',
          amountDisplayFormat: 'indian',
          fyStartMonth: 4,
        },
        epoch,
      ),
    ).toBe(false);
    expect(readAccountLedgerMemoryCache('u1', 'a1')).toBeNull();
    expect(
      writeCardsHubPaintCache(
        'u1',
        {
          active: [],
          archived: [],
          currencySymbol: '₹',
          dateDisplayFormat: 'DD-MM-YYYY',
          amountDisplayFormat: 'indian',
          todayIso: '2026-08-04',
        },
        epoch,
      ),
    ).toBe(false);
    expect(readCardsHubPaintCache('u1')).toBeNull();
    expect(
      writeGlobalRecentPaintCache(
        'u1',
        {
          rows: [],
          limit: 20,
          hasMore: true,
          currencySymbol: '₹',
          dateDisplayFormat: 'DD-MM-YYYY',
          amountDisplayFormat: 'indian',
        },
        epoch,
      ),
    ).toBe(false);
    expect(readGlobalRecentPaintCache('u1')).toBeNull();
    expect(writeHomeMoneyPaintCache('u1', homePaint(42), getPaintEpoch())).toBe(
      true,
    );
    expect(readHomeMoneyPaintCache('u1')?.balancesById.get('a1')).toBe(42);
  });
});
