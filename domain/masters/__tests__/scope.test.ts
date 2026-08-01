import {
  cashbackRateIdentityKey,
  categoryIdentityKey,
  filterMastersForScope,
  isCategoryFamilyMasterType,
  MASTER_SCOPE_SWITCH_TYPES,
  nameIdentityKey,
  pairedScopeMasterTypes,
  pickMergeSurvivors,
  resolveMasterOwnerAccountId,
  subcategoryIdentityKey,
} from '../scope';

describe('resolveMasterOwnerAccountId', () => {
  it('uses outflow for expense and transfer', () => {
    expect(resolveMasterOwnerAccountId('expense', 'out', 'in')).toBe('out');
    expect(resolveMasterOwnerAccountId('transfer', 'out', 'in')).toBe('out');
  });

  it('uses inflow for income', () => {
    expect(resolveMasterOwnerAccountId('income', 'out', 'in')).toBe('in');
  });

  it('returns null when the owning side is missing', () => {
    expect(resolveMasterOwnerAccountId('expense', null, 'in')).toBeNull();
    expect(resolveMasterOwnerAccountId('income', 'out', undefined)).toBeNull();
  });
});

describe('filterMastersForScope', () => {
  const rows = [
    { id: 'g', accountId: null as string | null },
    { id: 'a1', accountId: 'acc-1' },
    { id: 'a2', accountId: 'acc-2' },
  ];

  it('keeps only global rows when scope is global', () => {
    expect(filterMastersForScope(rows, 'global', 'acc-1').map((r) => r.id)).toEqual([
      'g',
    ]);
  });

  it('keeps only that account when Account-wise', () => {
    expect(
      filterMastersForScope(rows, 'account_wise', 'acc-1').map((r) => r.id),
    ).toEqual(['a1']);
  });

  it('returns empty when Account-wise and no account', () => {
    expect(filterMastersForScope(rows, 'account_wise', null)).toEqual([]);
  });
});

describe('identity keys', () => {
  it('normalizes names case-insensitively', () => {
    expect(nameIdentityKey('  Food ')).toBe('food');
    expect(categoryIdentityKey('expense', 'Food')).toBe('expense|food');
    expect(subcategoryIdentityKey('expense|food', 'Groceries')).toBe(
      'expense|food|groceries',
    );
    expect(cashbackRateIdentityKey(175)).toBe('175');
  });
});

describe('pickMergeSurvivors', () => {
  it('maps duplicates to the first id per identity', () => {
    const remaps = pickMergeSurvivors([
      { id: 'a', identityKey: 'food' },
      { id: 'b', identityKey: 'food' },
      { id: 'c', identityKey: 'travel' },
    ]);
    expect(remaps.get('a')).toBe('a');
    expect(remaps.get('b')).toBe('a');
    expect(remaps.get('c')).toBe('c');
  });
});

describe('category family scope pairing', () => {
  it('treats category and subcategory as one switch family', () => {
    expect(isCategoryFamilyMasterType('category')).toBe(true);
    expect(isCategoryFamilyMasterType('subcategory')).toBe(true);
    expect(isCategoryFamilyMasterType('tag')).toBe(false);
    expect(pairedScopeMasterTypes('category')).toEqual([
      'category',
      'subcategory',
    ]);
    expect(pairedScopeMasterTypes('subcategory')).toEqual([
      'category',
      'subcategory',
    ]);
    expect(pairedScopeMasterTypes('payee')).toEqual(['payee']);
  });

  it('lists five product switches (no separate subcategory row)', () => {
    expect([...MASTER_SCOPE_SWITCH_TYPES]).toEqual([
      'category',
      'payment_mode',
      'tag',
      'payee',
      'cashback_rate',
    ]);
    expect(MASTER_SCOPE_SWITCH_TYPES).not.toContain('subcategory');
  });
});
