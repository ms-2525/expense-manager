import {
  buildRecurringListFilterChips,
  filterRecurringTemplates,
  isRecurringListFilterKey,
  recurringListStatusBucket,
} from '../recurringListFilter';

describe('isRecurringListFilterKey', () => {
  it('accepts All / Active / Paused only', () => {
    expect(isRecurringListFilterKey('all')).toBe(true);
    expect(isRecurringListFilterKey('active')).toBe(true);
    expect(isRecurringListFilterKey('paused')).toBe(true);
    expect(isRecurringListFilterKey('archived')).toBe(false);
  });
});

describe('recurringListStatusBucket', () => {
  it('maps isActive to the chip key', () => {
    expect(recurringListStatusBucket({ isActive: true })).toBe('active');
    expect(recurringListStatusBucket({ isActive: false })).toBe('paused');
  });
});

describe('filterRecurringTemplates', () => {
  const list = [
    { id: 'a', isActive: true },
    { id: 'p', isActive: false },
    { id: 'b', isActive: true },
  ];

  it('all keeps every template', () => {
    expect(filterRecurringTemplates(list, 'all')).toHaveLength(3);
  });

  it('filters by status', () => {
    expect(filterRecurringTemplates(list, 'active').map((t) => t.id)).toEqual([
      'a',
      'b',
    ]);
    expect(filterRecurringTemplates(list, 'paused').map((t) => t.id)).toEqual([
      'p',
    ]);
  });
});

describe('buildRecurringListFilterChips', () => {
  it('counts All / Active / Paused', () => {
    expect(
      buildRecurringListFilterChips([
        { isActive: true },
        { isActive: true },
        { isActive: false },
      ]),
    ).toEqual([
      { key: 'all', label: 'All', count: 3 },
      { key: 'active', label: 'Active', count: 2 },
      { key: 'paused', label: 'Paused', count: 1 },
    ]);
  });

  it('zeros when the list is empty', () => {
    expect(buildRecurringListFilterChips([])).toEqual([
      { key: 'all', label: 'All', count: 0 },
      { key: 'active', label: 'Active', count: 0 },
      { key: 'paused', label: 'Paused', count: 0 },
    ]);
  });
});
