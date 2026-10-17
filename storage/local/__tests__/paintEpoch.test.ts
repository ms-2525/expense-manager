import {
  accountLedgerMemoryCacheSizeForTests,
  clearAccountLedgerMemoryCache,
  readAccountLedgerMemoryCache,
  writeAccountLedgerMemoryCache,
} from '../accountLedgerMemoryCache';
import {
  clearCardsHubPaintCache,
  readCardsHubPaintCache,
  writeCardsHubPaintCache,
} from '../cardsHubPaintCache';
import {
  clearGlobalRecentPaintCache,
  readGlobalRecentPaintCache,
  writeGlobalRecentPaintCache,
} from '../globalRecentPaintCache';
import {
  clearHomeMoneyPaintCache,
  readHomeMoneyPaintCache,
  writeHomeMoneyPaintCache,
} from '../homeMoneyPaintCache';
import {
  getPaintEpoch,
  resetPaintEpochForTests,
} from '../paintEpoch';
import {
  clearAllPaints,
  invalidatePaintsForAccounts,
  invalidatePaintsForInvestmentFlagChange,
  invalidatePaintsForProfileDisplayPrefs,
} from '../paintInvalidation';
import type { AccountLedger } from '../transactions';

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

describe('paint epoch guard', () => {
  beforeEach(() => {
    clearAllPaints();
    resetPaintEpochForTests();
  });

  afterAll(() => {
    clearAccountLedgerMemoryCache();
    clearHomeMoneyPaintCache();
    clearCardsHubPaintCache();
    clearGlobalRecentPaintCache();
    resetPaintEpochForTests();
  });

  it('bumps epoch on invalidate and clear-all', () => {
    const start = getPaintEpoch();
    invalidatePaintsForAccounts('u1', ['a1']);
    expect(getPaintEpoch()).toBe(start + 1);
    clearAllPaints();
    expect(getPaintEpoch()).toBe(start + 2);
  });

  it('does not bump epoch on empty invalidate', () => {
    const start = getPaintEpoch();
    invalidatePaintsForAccounts('u1', []);
    invalidatePaintsForAccounts('u1', [null, '']);
    expect(getPaintEpoch()).toBe(start);
  });

  it('refuses home paint write with stale epoch after invalidate', () => {
    const epoch = getPaintEpoch();
    writeHomeMoneyPaintCache(
      'u1',
      {
        accounts: [],
        accountTypes: [],
        groupAccountsByType: false,
        balancesById: new Map([['a1', 1]]),
        periodStatLines: [],
        lastTxnById: new Map(),
        lastTxnReconciledById: new Map(),
        currencySymbol: '₹',
        dateDisplayFormat: 'DD-MM-YYYY',
        amountDisplayFormat: 'indian',
        fyStartMonth: 4,
        period: { mode: 'month', anchorIso: '2026-08-01' },
      },
      epoch,
    );
    expect(readHomeMoneyPaintCache('u1')).not.toBeNull();

    invalidatePaintsForAccounts('u1', ['a1']);
    expect(readHomeMoneyPaintCache('u1')).toBeNull();

    const wrote = writeHomeMoneyPaintCache(
      'u1',
      {
        accounts: [],
        accountTypes: [],
        groupAccountsByType: false,
        balancesById: new Map([['a1', 999]]),
        periodStatLines: [],
        lastTxnById: new Map(),
        lastTxnReconciledById: new Map(),
        currencySymbol: '₹',
        dateDisplayFormat: 'DD-MM-YYYY',
        amountDisplayFormat: 'indian',
        fyStartMonth: 4,
        period: { mode: 'month', anchorIso: '2026-08-01' },
      },
      epoch,
    );
    expect(wrote).toBe(false);
    expect(readHomeMoneyPaintCache('u1')).toBeNull();

    const fresh = getPaintEpoch();
    expect(
      writeHomeMoneyPaintCache(
        'u1',
        {
          accounts: [],
          accountTypes: [],
          groupAccountsByType: false,
          balancesById: new Map([['a1', 42]]),
          periodStatLines: [],
          lastTxnById: new Map(),
          lastTxnReconciledById: new Map(),
          currencySymbol: '₹',
          dateDisplayFormat: 'DD-MM-YYYY',
          amountDisplayFormat: 'indian',
          fyStartMonth: 4,
          period: { mode: 'month', anchorIso: '2026-08-01' },
        },
        fresh,
      ),
    ).toBe(true);
    expect(readHomeMoneyPaintCache('u1')?.balancesById.get('a1')).toBe(42);
  });

  it('refuses ledger and cards write with stale epoch', () => {
    const epoch = getPaintEpoch();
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
    );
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
    );

    invalidatePaintsForAccounts('u1', ['a1']);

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
  });

  it('refuses global recent paint write with stale epoch', () => {
    const epoch = getPaintEpoch();
    writeGlobalRecentPaintCache(
      'u1',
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
    expect(readGlobalRecentPaintCache('u1')).not.toBeNull();

    invalidatePaintsForAccounts('u1', ['a1']);
    expect(readGlobalRecentPaintCache('u1')).toBeNull();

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
  });

  function seedFour(userId: string, epoch: number) {
    writeHomeMoneyPaintCache(
      userId,
      {
        accounts: [],
        accountTypes: [],
        groupAccountsByType: false,
        balancesById: new Map([['a1', 1]]),
        periodStatLines: [],
        lastTxnById: new Map(),
        lastTxnReconciledById: new Map(),
        currencySymbol: '₹',
        dateDisplayFormat: 'DD-MM-YYYY',
        amountDisplayFormat: 'indian',
        fyStartMonth: 4,
        period: { mode: 'month', anchorIso: '2026-08-01' },
      },
      epoch,
    );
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

  function expectStaleFourRejected(userId: string, epoch: number) {
    expect(
      writeHomeMoneyPaintCache(
        userId,
        {
          accounts: [],
          accountTypes: [],
          groupAccountsByType: false,
          balancesById: new Map([['a1', 999]]),
          periodStatLines: [],
          lastTxnById: new Map(),
          lastTxnReconciledById: new Map(),
          currencySymbol: '₹',
          dateDisplayFormat: 'DD-MM-YYYY',
          amountDisplayFormat: 'indian',
          fyStartMonth: 4,
          period: { mode: 'month', anchorIso: '2026-08-01' },
        },
        epoch,
      ),
    ).toBe(false);
    expect(readHomeMoneyPaintCache(userId)).toBeNull();
    expect(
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
      ),
    ).toBe(false);
    expect(readAccountLedgerMemoryCache(userId, 'a1')).toBeNull();
    expect(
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
      ),
    ).toBe(false);
    expect(readCardsHubPaintCache(userId)).toBeNull();
    expect(
      writeGlobalRecentPaintCache(
        userId,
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
    expect(readGlobalRecentPaintCache(userId)).toBeNull();
  }

  it.each([
    ['investment flag', invalidatePaintsForInvestmentFlagChange],
    ['profile display prefs', invalidatePaintsForProfileDisplayPrefs],
  ] as const)(
    '%s rejects a snapshot write that started before the bump',
    (_label, invalidate) => {
      const epoch = getPaintEpoch();
      seedFour('u1', epoch);
      invalidate('u1');
      expect(getPaintEpoch()).toBe(epoch + 1);
      expectStaleFourRejected('u1', epoch);
      const fresh = getPaintEpoch();
      expect(
        writeHomeMoneyPaintCache(
          'u1',
          {
            accounts: [],
            accountTypes: [],
            groupAccountsByType: false,
            balancesById: new Map([['a1', 42]]),
            periodStatLines: [],
            lastTxnById: new Map(),
            lastTxnReconciledById: new Map(),
            currencySymbol: '₹',
            dateDisplayFormat: 'DD-MM-YYYY',
            amountDisplayFormat: 'indian',
            fyStartMonth: 4,
            period: { mode: 'month', anchorIso: '2026-08-01' },
          },
          fresh,
        ),
      ).toBe(true);
      expect(readHomeMoneyPaintCache('u1')?.balancesById.get('a1')).toBe(42);
    },
  );

  it('clearAllPaints drops global recent paint', () => {
    writeGlobalRecentPaintCache('u1', {
      rows: [],
      limit: 10,
      hasMore: false,
      currencySymbol: '₹',
      dateDisplayFormat: 'DD-MM-YYYY',
      amountDisplayFormat: 'indian',
    });
    clearAllPaints();
    expect(readGlobalRecentPaintCache('u1')).toBeNull();
    expect(accountLedgerMemoryCacheSizeForTests()).toBe(0);
  });
});
