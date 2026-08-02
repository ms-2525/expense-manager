import {
  accountLedgerMemoryCacheSizeForTests,
  clearAccountLedgerMemoryCache,
  invalidateAccountLedgerMemoryCache,
  readAccountLedgerMemoryCache,
  writeAccountLedgerMemoryCache,
} from '../accountLedgerMemoryCache';
import type { AccountLedger } from '../transactions';

function stubLedger(accountId: string, balance: number): AccountLedger {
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
    accountKind: 'asset',
    lines: [],
    currentBalanceMinor: balance,
    openingBalanceMinor: 0,
  };
}

describe('accountLedgerMemoryCache', () => {
  beforeEach(() => {
    clearAccountLedgerMemoryCache();
  });

  it('reads back what was written for user+account', () => {
    const ledger = stubLedger('a1', 500);
    writeAccountLedgerMemoryCache('u1', 'a1', ledger);
    expect(readAccountLedgerMemoryCache('u1', 'a1')).toBe(ledger);
    expect(readAccountLedgerMemoryCache('u1', 'a2')).toBeNull();
    expect(readAccountLedgerMemoryCache('u2', 'a1')).toBeNull();
  });

  it('invalidates only listed accounts', () => {
    writeAccountLedgerMemoryCache('u1', 'a1', stubLedger('a1', 1));
    writeAccountLedgerMemoryCache('u1', 'a2', stubLedger('a2', 2));
    invalidateAccountLedgerMemoryCache('u1', ['a1', null, '']);
    expect(readAccountLedgerMemoryCache('u1', 'a1')).toBeNull();
    expect(readAccountLedgerMemoryCache('u1', 'a2')?.currentBalanceMinor).toBe(
      2,
    );
  });

  it('clear drops all entries', () => {
    writeAccountLedgerMemoryCache('u1', 'a1', stubLedger('a1', 1));
    writeAccountLedgerMemoryCache('u2', 'a9', stubLedger('a9', 9));
    expect(accountLedgerMemoryCacheSizeForTests()).toBe(2);
    clearAccountLedgerMemoryCache();
    expect(accountLedgerMemoryCacheSizeForTests()).toBe(0);
  });
});
