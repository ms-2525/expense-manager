import {
  filterRewardConversionAccounts,
  groupRewardConversionAccounts,
  REWARD_CONVERSION_UNGROUPED_KEY,
} from '../domain/listAccounts';

const ACCOUNTS = [
  { id: 'a1', name: 'HDFC Card', type: 'Credit card', isArchived: false },
  { id: 'a2', name: 'ICICI Card', type: 'Credit card', isArchived: false },
  { id: 'a3', name: 'Old card', type: 'Credit card', isArchived: true },
  { id: 'a4', name: 'SBI Card', type: null, isArchived: false },
];

const scoped = (...ids: string[]) => new Set(ids);

describe('filterRewardConversionAccounts', () => {
  it('Global scope lists every live account and hides archived', () => {
    const rows = filterRewardConversionAccounts(ACCOUNTS, {
      scope: 'global',
      scopedAccountIds: scoped(),
    });
    expect(rows.map((a) => a.id)).toEqual(['a1', 'a2', 'a4']);
  });

  it('Account-wise lists only live accounts with a scoped cashback rate', () => {
    const rows = filterRewardConversionAccounts(ACCOUNTS, {
      scope: 'account_wise',
      scopedAccountIds: scoped('a2'),
    });
    expect(rows.map((a) => a.id)).toEqual(['a2']);
  });

  it('Account-wise never shows an archived account even when it has a rate', () => {
    const rows = filterRewardConversionAccounts(ACCOUNTS, {
      scope: 'account_wise',
      scopedAccountIds: scoped('a3'),
    });
    expect(rows).toEqual([]);
  });
});

describe('groupRewardConversionAccounts', () => {
  it('returns one synthetic section when group-by-type is off', () => {
    const rows = filterRewardConversionAccounts(ACCOUNTS, {
      scope: 'global',
      scopedAccountIds: scoped(),
    });
    const groups = groupRewardConversionAccounts(rows, [], false);
    expect(groups).toHaveLength(1);
    expect(groups[0]!.key).toBe(REWARD_CONVERSION_UNGROUPED_KEY);
    expect(groups[0]!.items.map((a) => a.id)).toEqual(['a1', 'a2', 'a4']);
  });

  it('delegates to the shared type-order grouping when on', () => {
    const rows = filterRewardConversionAccounts(ACCOUNTS, {
      scope: 'global',
      scopedAccountIds: scoped(),
    });
    const groups = groupRewardConversionAccounts(
      rows,
      [{ name: 'Credit card' }],
      true,
    );
    expect(groups.map((g) => g.label)).toEqual(['Credit card', 'No type']);
    expect(groups[0]!.items.map((a) => a.id)).toEqual(['a1', 'a2']);
    expect(groups[1]!.items.map((a) => a.id)).toEqual(['a4']);
  });
});
