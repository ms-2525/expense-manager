import {
  filterRowsBySearchQuery,
  filterSubcategoryGroupsByQuery,
  flattenSubcategorySearchHits,
} from '@/ui/masters/filterManageListByQuery';

describe('filterRowsBySearchQuery', () => {
  const rows = [
    { name: 'Amazon' },
    { name: 'Coffee shop' },
    { name: 'HDFC Bank' },
  ];

  it('returns all rows when the query is empty', () => {
    expect(filterRowsBySearchQuery(rows, '', (r) => r.name)).toBe(rows);
    expect(filterRowsBySearchQuery(rows, '   ', (r) => r.name)).toBe(rows);
  });

  it('uses the same token match as picker search', () => {
    expect(
      filterRowsBySearchQuery(rows, 'ama', (r) => r.name).map((r) => r.name),
    ).toEqual(['Amazon']);
    expect(
      filterRowsBySearchQuery(rows, 'shop coffee', (r) => r.name).map(
        (r) => r.name,
      ),
    ).toEqual(['Coffee shop']);
    expect(
      filterRowsBySearchQuery(rows, 'xyz', (r) => r.name),
    ).toEqual([]);
  });
});

describe('filterSubcategoryGroupsByQuery', () => {
  const groups = [
    {
      category: { name: 'Food' },
      subs: [{ name: 'Groceries' }, { name: 'Dining' }],
    },
    {
      category: { name: 'Travel' },
      subs: [{ name: 'Flights' }],
    },
  ];

  it('keeps every sub when the category name matches', () => {
    expect(filterSubcategoryGroupsByQuery(groups, 'food')).toEqual([
      groups[0],
    ]);
  });

  it('keeps only matching subs when the category does not match', () => {
    expect(filterSubcategoryGroupsByQuery(groups, 'fli')).toEqual([
      {
        category: { name: 'Travel' },
        subs: [{ name: 'Flights' }],
      },
    ]);
  });

  it('returns the same groups array when the query is empty', () => {
    expect(filterSubcategoryGroupsByQuery(groups, '')).toBe(groups);
  });
});

describe('flattenSubcategorySearchHits', () => {
  it('makes one row per remaining sub', () => {
    const groups = [
      {
        category: { name: 'Food' },
        subs: [{ name: 'Groceries' }, { name: 'Dining' }],
      },
    ];
    expect(flattenSubcategorySearchHits(groups)).toEqual([
      { category: { name: 'Food' }, sub: { name: 'Groceries' } },
      { category: { name: 'Food' }, sub: { name: 'Dining' } },
    ]);
  });
});
