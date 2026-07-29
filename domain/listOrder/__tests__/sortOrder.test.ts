import {
  applyAlphabeticalSortOrders,
  assignDenseSortOrders,
  nextSortOrder,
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

describe('nextSortOrder', () => {
  it('returns 0 for empty list', () => {
    expect(nextSortOrder([])).toBe(0);
  });

  it('returns max+1', () => {
    expect(nextSortOrder([0, 1, 3])).toBe(4);
  });
});
