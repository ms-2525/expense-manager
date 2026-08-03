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
  clearAllPaints,
  invalidatePaintsForAccounts,
} from '../paintInvalidation';
import type { AccountLedger } from '../transactions';

function stubLedger(accountId: string): AccountLedger {
  return {
    account: {
      id: accountId,
      userId: 'u1',
      name: 'Test',
      accountTypeId: 't1',
      isCreditCard: false,
      openingBalanceMinor: 0,
      includeInTotal: true,
      sortOrder: 0,
      icon: null,
      archived: false,
      createdAt: '',
      updatedAt: '',
    } as unknown as AccountLedger['account'],
    lines: [],
    currentBalanceMinor: 100,
    openingBalanceMinor: 0,
  };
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
    clearAllPaints();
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

  it('clearAllPaints empties ledger, Home, and Cards paints', () => {
    seedLedger('u1', 'a1');
    seedHome('u1');
    seedCards('u1');
    expect(accountLedgerMemoryCacheSizeForTests()).toBe(1);
    expect(homeMoneyPaintCacheSizeForTests()).toBe(1);
    expect(cardsHubPaintCacheSizeForTests()).toBe(1);

    clearAllPaints();

    expect(accountLedgerMemoryCacheSizeForTests()).toBe(0);
    expect(homeMoneyPaintCacheSizeForTests()).toBe(0);
    expect(cardsHubPaintCacheSizeForTests()).toBe(0);
    expect(readAccountLedgerMemoryCache('u1', 'a1')).toBeNull();
    expect(readHomeMoneyPaintCache('u1')).toBeNull();
    expect(readCardsHubPaintCache('u1')).toBeNull();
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
});

// Keep explicit clear helpers in tests so isolated cache modules still work.
afterAll(() => {
  clearAccountLedgerMemoryCache();
  clearHomeMoneyPaintCache();
  clearCardsHubPaintCache();
});
