import {
  ACCOUNT_NO_TYPE_KEY,
  ACCOUNT_NO_TYPE_LABEL,
  accountTypeGroupKey,
  groupAccountsByTypeOrder,
} from '../groupByType';

type Item = { id: string; type: string | null; name: string };

describe('accountTypeGroupKey', () => {
  it('trims type names and maps blank to no-type key', () => {
    expect(accountTypeGroupKey('Bank')).toBe('Bank');
    expect(accountTypeGroupKey('  Cash  ')).toBe('Cash');
    expect(accountTypeGroupKey(null)).toBe(ACCOUNT_NO_TYPE_KEY);
    expect(accountTypeGroupKey('')).toBe(ACCOUNT_NO_TYPE_KEY);
    expect(accountTypeGroupKey('   ')).toBe(ACCOUNT_NO_TYPE_KEY);
  });
});

describe('groupAccountsByTypeOrder', () => {
  const typeOrder = [
    { name: 'Bank' },
    { name: 'Cash' },
    { name: 'Wallet' },
    { name: 'Credit card' },
  ];

  it('returns empty when there are no accounts', () => {
    expect(groupAccountsByTypeOrder([], typeOrder)).toEqual([]);
  });

  it('follows type list order and omits unused types', () => {
    const accounts: Item[] = [
      { id: 'w1', type: 'Wallet', name: 'Paytm' },
      { id: 'b1', type: 'Bank', name: 'HDFC' },
      { id: 'b2', type: 'Bank', name: 'SBI' },
    ];
    const groups = groupAccountsByTypeOrder(accounts, typeOrder);
    expect(groups.map((g) => g.key)).toEqual(['Bank', 'Wallet']);
    expect(groups[0].items.map((a) => a.id)).toEqual(['b1', 'b2']);
    expect(groups[1].items.map((a) => a.id)).toEqual(['w1']);
  });

  it('preserves relative order within a type', () => {
    const accounts: Item[] = [
      { id: 'b2', type: 'Bank', name: 'SBI' },
      { id: 'b1', type: 'Bank', name: 'HDFC' },
    ];
    const groups = groupAccountsByTypeOrder(accounts, typeOrder);
    expect(groups[0].items.map((a) => a.id)).toEqual(['b2', 'b1']);
  });

  it('puts No type last and never as an empty section', () => {
    const accounts: Item[] = [
      { id: 'n1', type: null, name: 'Loose' },
      { id: 'c1', type: 'Cash', name: 'Wallet cash' },
      { id: 'n2', type: '  ', name: 'Also loose' },
    ];
    const groups = groupAccountsByTypeOrder(accounts, typeOrder);
    expect(groups.map((g) => g.label)).toEqual(['Cash', ACCOUNT_NO_TYPE_LABEL]);
    expect(groups[1].key).toBe(ACCOUNT_NO_TYPE_KEY);
    expect(groups[1].items.map((a) => a.id)).toEqual(['n1', 'n2']);
  });

  it('places orphan type names after known types, before No type', () => {
    const accounts: Item[] = [
      { id: 'n1', type: null, name: 'Loose' },
      { id: 'x1', type: 'Investment', name: 'MF' },
      { id: 'b1', type: 'Bank', name: 'HDFC' },
    ];
    const groups = groupAccountsByTypeOrder(accounts, typeOrder);
    expect(groups.map((g) => g.key)).toEqual([
      'Bank',
      'Investment',
      ACCOUNT_NO_TYPE_KEY,
    ]);
  });
});
