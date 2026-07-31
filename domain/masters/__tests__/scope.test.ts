import {
  cashbackRateIdentityKey,
  categoryIdentityKey,
  filterMastersForScope,
  nameIdentityKey,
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

  it('keeps only that account when Individual', () => {
    expect(
      filterMastersForScope(rows, 'individual', 'acc-1').map((r) => r.id),
    ).toEqual(['a1']);
  });

  it('returns empty when Individual and no account', () => {
    expect(filterMastersForScope(rows, 'individual', null)).toEqual([]);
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
