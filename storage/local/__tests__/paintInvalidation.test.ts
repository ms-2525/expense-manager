import {
  accountLedgerMemoryCacheSizeForTests,
  clearAccountLedgerMemoryCache,
  readAccountLedgerMemoryCache,
  writeAccountLedgerMemoryCache,
} from '../accountLedgerMemoryCache';
import {
  cardsHubPaintCacheSizeForTests,
  clearCardsHubPaintCache,
  readCardsHubPaintCache,
  writeCardsHubPaintCache,
} from '../cardsHubPaintCache';
import {
  clearHomeMoneyPaintCache,
  homeMoneyPaintCacheSizeForTests,
  readHomeMoneyPaintCache,
  writeHomeMoneyPaintCache,
} from '../homeMoneyPaintCache';
import {
  clearGlobalRecentPaintCache,
  globalRecentPaintCacheSizeForTests,
  readGlobalRecentPaintCache,
  writeGlobalRecentPaintCache,
} from '../globalRecentPaintCache';
import { getPaintEpoch, resetPaintEpochForTests } from '../paintEpoch';
import {
  ACCOUNT_BOOKS_INVALIDATION_ALL_USERS,
  clearAllPaints,
  invalidatePaintsForAccounts,
  invalidatePaintsForAttachmentChange,
  invalidatePaintsForInvestmentFlagChange,
  invalidatePaintsForProfileDisplayPrefs,
  resetAccountBooksInvalidationListenersForTests,
  subscribeAccountBooksInvalidation,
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

function seedGlobal(userId: string) {
  writeGlobalRecentPaintCache(userId, {
    rows: [],
    limit: 20,
    hasMore: false,
    currencySymbol: '₹',
    dateDisplayFormat: 'DD-MM-YYYY',
    amountDisplayFormat: 'indian',
  });
}

function seedLedger(userId: string, accountId: string) {
  writeAccountLedgerMemoryCache(userId, accountId, {
    ledger: stubLedger(accountId),
    currencySymbol: '₹',
    dateDisplayFormat: 'DD-MM-YYYY',
    amountDisplayFormat: 'indian',
    fyStartMonth: 4,
  });
}

function seedHome(userId: string) {
  writeHomeMoneyPaintCache(userId, {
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
  });
}

function seedCards(userId: string) {
  writeCardsHubPaintCache(userId, {
    active: [],
    archived: [],
    currencySymbol: '₹',
    dateDisplayFormat: 'DD-MM-YYYY',
    amountDisplayFormat: 'indian',
    todayIso: '2026-08-04',
  });
}

describe('paintInvalidation', () => {
  beforeEach(() => {
    resetAccountBooksInvalidationListenersForTests();
    clearAllPaints();
    resetPaintEpochForTests();
  });

  afterEach(() => {
    resetAccountBooksInvalidationListenersForTests();
  });

  it('invalidatePaintsForAccounts drops ledger for listed accounts only', () => {
    seedLedger('u1', 'a1');
    seedLedger('u1', 'a2');
    invalidatePaintsForAccounts('u1', ['a1', null, '']);
    expect(readAccountLedgerMemoryCache('u1', 'a1')).toBeNull();
    expect(readAccountLedgerMemoryCache('u1', 'a2')).not.toBeNull();
  });

  it('invalidatePaintsForAccounts drops Home paint for that user', () => {
    seedHome('u1');
    seedHome('u2');
    invalidatePaintsForAccounts('u1', ['a1']);
    expect(readHomeMoneyPaintCache('u1')).toBeNull();
    expect(readHomeMoneyPaintCache('u2')).not.toBeNull();
  });

  it('invalidatePaintsForAccounts drops Cards hub paint for that user', () => {
    seedCards('u1');
    seedCards('u2');
    invalidatePaintsForAccounts('u1', ['card-1']);
    expect(readCardsHubPaintCache('u1')).toBeNull();
    expect(readCardsHubPaintCache('u2')).not.toBeNull();
  });

  it('transfer-shaped ids invalidate both account legs in ledger', () => {
    seedLedger('u1', 'from');
    seedLedger('u1', 'to');
    invalidatePaintsForAccounts('u1', ['from', 'to']);
    expect(readAccountLedgerMemoryCache('u1', 'from')).toBeNull();
    expect(readAccountLedgerMemoryCache('u1', 'to')).toBeNull();
  });

  it('clearAllPaints empties ledger, Home, Cards, and global recent paints', () => {
    seedLedger('u1', 'a1');
    seedHome('u1');
    seedCards('u1');
    seedGlobal('u1');
    expect(accountLedgerMemoryCacheSizeForTests()).toBe(1);
    expect(homeMoneyPaintCacheSizeForTests()).toBe(1);
    expect(cardsHubPaintCacheSizeForTests()).toBe(1);
    expect(globalRecentPaintCacheSizeForTests()).toBe(1);

    clearAllPaints();

    expect(accountLedgerMemoryCacheSizeForTests()).toBe(0);
    expect(homeMoneyPaintCacheSizeForTests()).toBe(0);
    expect(cardsHubPaintCacheSizeForTests()).toBe(0);
    expect(globalRecentPaintCacheSizeForTests()).toBe(0);
    expect(readAccountLedgerMemoryCache('u1', 'a1')).toBeNull();
    expect(readHomeMoneyPaintCache('u1')).toBeNull();
    expect(readCardsHubPaintCache('u1')).toBeNull();
    expect(readGlobalRecentPaintCache('u1')).toBeNull();
  });

  it('invalidatePaintsForAccounts drops global recent paint for that user', () => {
    seedGlobal('u1');
    seedGlobal('u2');
    invalidatePaintsForAccounts('u1', ['a1']);
    expect(readGlobalRecentPaintCache('u1')).toBeNull();
    expect(readGlobalRecentPaintCache('u2')).not.toBeNull();
  });

  it('no-ops on empty account list without clearing other users', () => {
    seedLedger('u1', 'a1');
    seedHome('u1');
    invalidatePaintsForAccounts('u1', []);
    invalidatePaintsForAccounts('u1', [null, '']);
    expect(readAccountLedgerMemoryCache('u1', 'a1')).not.toBeNull();
    expect(readHomeMoneyPaintCache('u1')).not.toBeNull();
  });

  it('write-shaped transfer invalidates both legs + home + cards together', () => {
    seedLedger('u1', 'from');
    seedLedger('u1', 'to');
    seedHome('u1');
    seedCards('u1');
    // Mirrors createTransaction / updateTransaction account id list.
    invalidatePaintsForAccounts('u1', ['from', 'to']);
    expect(readAccountLedgerMemoryCache('u1', 'from')).toBeNull();
    expect(readAccountLedgerMemoryCache('u1', 'to')).toBeNull();
    expect(readHomeMoneyPaintCache('u1')).toBeNull();
    expect(readCardsHubPaintCache('u1')).toBeNull();
  });

  it('invalidatePaintsForAttachmentChange drops global recent even with empty accounts', () => {
    seedGlobal('u1');
    seedHome('u1');
    seedLedger('u1', 'a1');
    invalidatePaintsForAttachmentChange('u1', []);
    expect(readGlobalRecentPaintCache('u1')).toBeNull();
    expect(readHomeMoneyPaintCache('u1')).toBeNull();
    expect(readAccountLedgerMemoryCache('u1', 'a1')).not.toBeNull();
  });

  it('subscribeAccountBooksInvalidation fires on account books writes, not attachments', () => {
    const seen: string[] = [];
    const unsubscribe = subscribeAccountBooksInvalidation((userId) => {
      seen.push(userId);
    });

    invalidatePaintsForAccounts('u1', []);
    invalidatePaintsForAccounts('u1', [null, '']);
    invalidatePaintsForAttachmentChange('u1', ['a1']);
    expect(seen).toEqual([]);

    invalidatePaintsForAccounts('u1', ['a1']);
    expect(seen).toEqual(['u1']);

    clearAllPaints();
    expect(seen).toEqual(['u1', ACCOUNT_BOOKS_INVALIDATION_ALL_USERS]);

    unsubscribe();
    invalidatePaintsForAccounts('u1', ['a1']);
    expect(seen).toEqual(['u1', ACCOUNT_BOOKS_INVALIDATION_ALL_USERS]);
  });

  it('tags account-master writes separately from ledger writes', () => {
    const kinds: string[] = [];
    subscribeAccountBooksInvalidation((_userId, kind) => {
      kinds.push(kind);
    });
    invalidatePaintsForAccounts('u1', ['a1']);
    invalidatePaintsForAccounts('u1', ['a1'], 'accounts');
    clearAllPaints();
    expect(kinds).toEqual(['ledger', 'accounts', 'all']);
  });

  it('a throwing books listener does not block paint drop or later listeners', () => {
    const second = jest.fn();
    subscribeAccountBooksInvalidation(() => {
      throw new Error('listener boom');
    });
    subscribeAccountBooksInvalidation(second);

    seedLedger('u1', 'a1');
    invalidatePaintsForAccounts('u1', ['a1']);

    expect(readAccountLedgerMemoryCache('u1', 'a1')).toBeNull();
    expect(second).toHaveBeenCalledWith('u1', 'ledger');
  });

  it('invalidatePaintsForAttachmentChange drops ledger paints for known accounts', () => {
    seedLedger('u1', 'a1');
    seedGlobal('u1');
    invalidatePaintsForAttachmentChange('u1', ['a1']);
    expect(readAccountLedgerMemoryCache('u1', 'a1')).toBeNull();
    expect(readGlobalRecentPaintCache('u1')).toBeNull();
  });

  it.each([
    ['investment flag', invalidatePaintsForInvestmentFlagChange],
    ['profile display prefs', invalidatePaintsForProfileDisplayPrefs],
  ] as const)(
    '%s drops Home, ledger, Cards, and global recent and bumps the epoch',
    (_label, invalidate) => {
      seedLedger('u1', 'a1');
      seedLedger('u2', 'a2');
      seedHome('u1');
      seedHome('u2');
      seedCards('u1');
      seedCards('u2');
      seedGlobal('u1');
      seedGlobal('u2');
      const start = getPaintEpoch();
      const seen: string[] = [];
      const unsubscribe = subscribeAccountBooksInvalidation((userId) => {
        seen.push(userId);
      });

      invalidate('u1');

      expect(getPaintEpoch()).toBe(start + 1);
      expect(readAccountLedgerMemoryCache('u1', 'a1')).toBeNull();
      expect(readHomeMoneyPaintCache('u1')).toBeNull();
      expect(readCardsHubPaintCache('u1')).toBeNull();
      expect(readGlobalRecentPaintCache('u1')).toBeNull();
      expect(readHomeMoneyPaintCache('u2')).not.toBeNull();
      expect(readCardsHubPaintCache('u2')).not.toBeNull();
      expect(readGlobalRecentPaintCache('u2')).not.toBeNull();
      // No per-user ledger wipe; Inv tags and display prefs can sit on any account.
      expect(readAccountLedgerMemoryCache('u2', 'a2')).toBeNull();
      expect(seen).toEqual([]);
      unsubscribe();
    },
  );

  it('blank user id does not bump or clear display paints', () => {
    seedLedger('u1', 'a1');
    seedHome('u1');
    seedCards('u1');
    seedGlobal('u1');
    const start = getPaintEpoch();
    invalidatePaintsForInvestmentFlagChange(' ');
    invalidatePaintsForProfileDisplayPrefs('');
    expect(getPaintEpoch()).toBe(start);
    expect(readAccountLedgerMemoryCache('u1', 'a1')).not.toBeNull();
    expect(readHomeMoneyPaintCache('u1')).not.toBeNull();
    expect(readCardsHubPaintCache('u1')).not.toBeNull();
    expect(readGlobalRecentPaintCache('u1')).not.toBeNull();
  });
});

// Keep explicit clear helpers in tests so isolated cache modules still work.
afterAll(() => {
  clearAccountLedgerMemoryCache();
  clearHomeMoneyPaintCache();
  clearCardsHubPaintCache();
  clearGlobalRecentPaintCache();
  resetPaintEpochForTests();
});
