import {
  applyAlphabeticalSortOrders,
  assignDenseSortOrders,
  nextSortOrder,
  orderItemsAlphabetically,
  planAlphabeticalListOrder,
} from '../sortOrder';

describe('assignDenseSortOrders', () => {
  it('assigns 0..n-1 in the given order', () => {
    expect(assignDenseSortOrders(['c', 'a', 'b'])).toEqual([
      { id: 'c', sortOrder: 0 },
      { id: 'a', sortOrder: 1 },
      { id: 'b', sortOrder: 2 },
    ]);
  });
});

describe('applyAlphabeticalSortOrders', () => {
  const items = [
    { id: '1', name: 'Wallet' },
    { id: '2', name: 'Bank' },
    { id: '3', name: 'cash' },
  ];

  it('rewrites A→Z one-shot (case-insensitive)', () => {
    expect(
      applyAlphabeticalSortOrders(
        items,
        (i) => i.id,
        (i) => i.name,
        'asc',
      ),
    ).toEqual([
      { id: '2', sortOrder: 0 },
      { id: '3', sortOrder: 1 },
      { id: '1', sortOrder: 2 },
    ]);
  });

  it('rewrites Z→A one-shot', () => {
    expect(
      applyAlphabeticalSortOrders(
        items,
        (i) => i.id,
        (i) => i.name,
        'desc',
      ),
    ).toEqual([
      { id: '1', sortOrder: 0 },
      { id: '3', sortOrder: 1 },
      { id: '2', sortOrder: 2 },
    ]);
  });
});

describe('orderItemsAlphabetically', () => {
  it('returns items in A→Z name order', () => {
    const items = [
      { id: '1', name: 'Wallet' },
      { id: '2', name: 'Bank' },
      { id: '3', name: 'cash' },
    ];
    expect(
      orderItemsAlphabetically(items, (i) => i.name, 'asc').map((i) => i.id),
    ).toEqual(['2', '3', '1']);
  });
});

describe('planAlphabeticalListOrder', () => {
  it('flat list: one persist group + dense sortOrder', () => {
    const items = [
      { id: '1', name: 'Zebra', sortOrder: 0 },
      { id: '2', name: 'Apple', sortOrder: 1 },
    ];
    const plan = planAlphabeticalListOrder(items, {
      getId: (i) => i.id,
      getSortKey: (i) => i.name,
      direction: 'asc',
    });
    expect(plan.rows.map((r) => r.name)).toEqual(['Apple', 'Zebra']);
    expect(plan.rows.map((r) => r.sortOrder)).toEqual([0, 1]);
    expect(plan.orderedIdGroups).toEqual([['2', '1']]);
  });

  it('partitioned list: independent dense order per partition', () => {
    const items = [
      { id: 'e1', name: 'Zebra', kind: 'expense', sortOrder: 0 },
      { id: 'e2', name: 'Apple', kind: 'expense', sortOrder: 1 },
      { id: 'i1', name: 'Yield', kind: 'income', sortOrder: 0 },
      { id: 'i2', name: 'Bonus', kind: 'income', sortOrder: 1 },
    ];
    const plan = planAlphabeticalListOrder(items, {
      getId: (i) => i.id,
      getSortKey: (i) => i.name,
      getPartitionKey: (i) => i.kind,
      direction: 'asc',
    });
    // Per-kind A→Z, then merge by sortOrder + name (SQL list order).
    expect(plan.orderedIdGroups).toEqual(
      expect.arrayContaining([
        ['e2', 'e1'],
        ['i2', 'i1'],
      ]),
    );
    expect(plan.orderedIdGroups).toHaveLength(2);
    const expense = plan.rows.filter((r) => r.kind === 'expense');
    const income = plan.rows.filter((r) => r.kind === 'income');
    expect(expense.map((r) => r.name)).toEqual(['Apple', 'Zebra']);
    expect(expense.map((r) => r.sortOrder)).toEqual([0, 1]);
    expect(income.map((r) => r.name)).toEqual(['Bonus', 'Yield']);
    expect(income.map((r) => r.sortOrder)).toEqual([0, 1]);
  });
});

describe('nextSortOrder', () => {
  it('returns 0 for empty list', () => {
    expect(nextSortOrder([])).toBe(0);
  });

  it('returns max+1', () => {
    expect(nextSortOrder([0, 1, 3])).toBe(4);
  });
});
