import {
  ACCOUNT_NO_TYPE_KEY,
  ACCOUNT_NO_TYPE_LABEL,
  type AccountTypeGroup,
} from '@/domain/accounts';
import {
  ACCOUNT_TYPE_FILTER_ALL,
  buildAccountTypeFilterChips,
  filterAccountTypeGroups,
} from '@/ui/accounts/AccountTypeGroupingChrome';

type Item = { id: string; type: string | null };

const groups: AccountTypeGroup<Item>[] = [
  {
    key: 'Bank',
    label: 'Bank',
    items: [
      { id: 'a', type: 'Bank' },
      { id: 'b', type: 'Bank' },
    ],
  },
  {
    key: 'Cash',
    label: 'Cash',
    items: [{ id: 'c', type: 'Cash' }],
  },
  {
    key: ACCOUNT_NO_TYPE_KEY,
    label: ACCOUNT_NO_TYPE_LABEL,
    items: [{ id: 'd', type: null }],
  },
];

describe('buildAccountTypeFilterChips', () => {
  it('puts All first with total count, then each group', () => {
    const chips = buildAccountTypeFilterChips(groups, 4);
    expect(chips[0]).toEqual({
      key: ACCOUNT_TYPE_FILTER_ALL,
      label: 'All',
      count: 4,
    });
    expect(chips.map((c) => c.key)).toEqual([
      ACCOUNT_TYPE_FILTER_ALL,
      'Bank',
      'Cash',
      ACCOUNT_NO_TYPE_KEY,
    ]);
    expect(chips[1]?.count).toBe(2);
    expect(chips[1]).not.toHaveProperty('emoji');
  });
});

describe('filterAccountTypeGroups', () => {
  it('returns all groups for All filter', () => {
    expect(filterAccountTypeGroups(groups, ACCOUNT_TYPE_FILTER_ALL)).toHaveLength(
      3,
    );
  });

  it('returns only matching type for a type key', () => {
    const visible = filterAccountTypeGroups(groups, 'Cash');
    expect(visible).toHaveLength(1);
    expect(visible[0]?.key).toBe('Cash');
    expect(visible[0]?.items).toHaveLength(1);
  });
});
