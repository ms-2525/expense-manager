import {
  accountLedgerMemoryCacheSizeForTests,
  clearAccountLedgerMemoryCache,
  invalidateAccountLedgerMemoryCache,
  readAccountLedgerMemoryCache,
  readAccountLedgerPresentationCache,
  writeAccountLedgerMemoryCache,
  writeAccountLedgerPresentationCache,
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
    lines: [],
    currentBalanceMinor: balance,
    openingBalanceMinor: 0,
  };
}

function paint(
  accountId: string,
  balance: number,
  amountFormat: 'indian' | 'western' | 'integer' = 'indian',
) {
  return {
    ledger: stubLedger(accountId, balance),
    currencySymbol: '₹',
    dateDisplayFormat: 'DD-MM-YYYY' as const,
    amountDisplayFormat: amountFormat,
    fyStartMonth: 4,
  };
}

describe('accountLedgerMemoryCache', () => {
  beforeEach(() => {
    clearAccountLedgerMemoryCache();
  });

  it('reads back ledger + presentation for user+account', () => {
    const entry = paint('a1', 500, 'western');
    writeAccountLedgerMemoryCache('u1', 'a1', entry);
    const got = readAccountLedgerMemoryCache('u1', 'a1');
    expect(got?.ledger).toBe(entry.ledger);
    expect(got?.amountDisplayFormat).toBe('western');
    expect(got?.dateDisplayFormat).toBe('DD-MM-YYYY');
    expect(readAccountLedgerMemoryCache('u1', 'a2')).toBeNull();
    expect(readAccountLedgerMemoryCache('u2', 'a1')).toBeNull();
  });

  it('stores user presentation for format seed without ledger', () => {
    writeAccountLedgerPresentationCache('u1', {
      currencySymbol: '$',
      dateDisplayFormat: 'YYYY-MM-DD',
      amountDisplayFormat: 'integer',
      fyStartMonth: 1,
    });
    expect(readAccountLedgerPresentationCache('u1')?.currencySymbol).toBe('$');
    expect(readAccountLedgerPresentationCache('u1')?.amountDisplayFormat).toBe(
      'integer',
    );
  });

  it('write paint also updates user presentation cache', () => {
    writeAccountLedgerMemoryCache('u1', 'a1', paint('a1', 1, 'western'));
    expect(readAccountLedgerPresentationCache('u1')?.amountDisplayFormat).toBe(
      'western',
    );
  });

  it('invalidates only listed accounts (keeps user presentation)', () => {
    writeAccountLedgerMemoryCache('u1', 'a1', paint('a1', 1));
    writeAccountLedgerMemoryCache('u1', 'a2', paint('a2', 2));
    invalidateAccountLedgerMemoryCache('u1', ['a1', null, '']);
    expect(readAccountLedgerMemoryCache('u1', 'a1')).toBeNull();
    expect(
      readAccountLedgerMemoryCache('u1', 'a2')?.ledger.currentBalanceMinor,
    ).toBe(2);
    expect(readAccountLedgerPresentationCache('u1')).not.toBeNull();
  });

  it('clear drops paint and presentation', () => {
    writeAccountLedgerMemoryCache('u1', 'a1', paint('a1', 1));
    writeAccountLedgerMemoryCache('u2', 'a9', paint('a9', 9));
    expect(accountLedgerMemoryCacheSizeForTests()).toBe(2);
    clearAccountLedgerMemoryCache();
    expect(accountLedgerMemoryCacheSizeForTests()).toBe(0);
    expect(readAccountLedgerPresentationCache('u1')).toBeNull();
  });
});
