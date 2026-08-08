import type { Account } from '@/storage/local';

import {
  TYPE_OPTIONS,
  accountOptionLabel,
  masterOptionLabel,
} from '../transactionFormOptionLabels';

describe('masterOptionLabel', () => {
  it('prefixes emoji when present', () => {
    expect(masterOptionLabel('🍔', 'Food')).toBe('🍔 Food');
  });

  it('returns name alone when icon empty / unknown', () => {
    expect(masterOptionLabel(null, 'Misc')).toBe('Misc');
    expect(masterOptionLabel('', 'Misc')).toBe('Misc');
    expect(masterOptionLabel('not-a-real-icon', 'Misc')).toBe('Misc');
  });

  it('maps legacy ionicon to emoji prefix', () => {
    expect(masterOptionLabel('car-outline', 'Travel')).toBe('🚗 Travel');
  });
});

describe('accountOptionLabel', () => {
  const base = {
    userId: 'u',
    isCreditCard: false,
    openingBalanceMinor: 0,
    openingAsOfDate: '2026-01-01',
    creditLimitMinor: null,
    billingCycleDay: null,
    paymentDueDay: null,
    colorHex: null,
    sortOrder: 0,
    isArchived: false,
    createdAt: 't',
    updatedAt: 't',
  };

  it('uses type default emoji when icon null', () => {
    const account = {
      ...base,
      id: 'a1',
      name: 'SBI',
      type: 'Bank',
      icon: null,
    } as Account;
    expect(accountOptionLabel(account)).toBe('🏦 SBI');
  });

  it('uses custom emoji icon when set', () => {
    const account = {
      ...base,
      id: 'a2',
      name: 'Wallet',
      type: 'Cash',
      icon: '👛',
    } as Account;
    expect(accountOptionLabel(account)).toBe('👛 Wallet');
  });
});

describe('TYPE_OPTIONS', () => {
  it('lists expense, income, transfer in product order', () => {
    expect(TYPE_OPTIONS.map((o) => o.key)).toEqual([
      'expense',
      'income',
      'transfer',
    ]);
  });
});
