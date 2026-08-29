import {
  cashbackApplyAcceptsType,
  cashbackApplyAccountReady,
  cashbackApplyBlockReason,
  cashbackApplyTouchesArchived,
  countCashbackOverwrites,
  filterCashbackApplyLiveRows,
  matchesCashbackSearchFilter,
  pickSearchAccountIds,
  pruneSelectedIds,
  seedCashbackApplyFilters,
  snapCashbackPercentBp,
} from '../cashbackApply';

describe('cashbackApplyAcceptsType', () => {
  it('allows expense and income; rejects transfer', () => {
    expect(cashbackApplyAcceptsType('expense')).toBe(true);
    expect(cashbackApplyAcceptsType('income')).toBe(true);
    expect(cashbackApplyAcceptsType('transfer')).toBe(false);
  });
});

describe('matchesCashbackSearchFilter', () => {
  it('any matches blank and rated rows', () => {
    expect(matchesCashbackSearchFilter(0, { kind: 'any' })).toBe(true);
    expect(matchesCashbackSearchFilter(500, { kind: 'any' })).toBe(true);
  });

  it('none is blank, not explicit 0%', () => {
    expect(matchesCashbackSearchFilter(0, { kind: 'none' })).toBe(false);
    expect(matchesCashbackSearchFilter(null, { kind: 'none' })).toBe(true);
    expect(matchesCashbackSearchFilter(undefined, { kind: 'none' })).toBe(
      true,
    );
    expect(matchesCashbackSearchFilter(100, { kind: 'none' })).toBe(false);
  });

  it('has is any positive rate', () => {
    expect(matchesCashbackSearchFilter(100, { kind: 'has' })).toBe(true);
    expect(matchesCashbackSearchFilter(0, { kind: 'has' })).toBe(false);
  });

  it('exact matches that percent only', () => {
    expect(
      matchesCashbackSearchFilter(500, { kind: 'exact', percentBp: 500 }),
    ).toBe(true);
    expect(
      matchesCashbackSearchFilter(100, { kind: 'exact', percentBp: 500 }),
    ).toBe(false);
    expect(
      matchesCashbackSearchFilter(0, { kind: 'exact', percentBp: 500 }),
    ).toBe(false);
  });
});

describe('seedCashbackApplyFilters', () => {
  it('pre-seeds Expense, the Analysis window, No cashback %, optional account', () => {
    const filters = seedCashbackApplyFilters({
      startIso: '2026-08-01',
      endIso: '2026-08-31',
      accountId: 'hdfc',
      hideArchivedAccounts: true,
    });
    expect(filters.types).toEqual(['expense']);
    expect(filters.startDateIso).toBe('2026-08-01');
    expect(filters.endDateIso).toBe('2026-08-31');
    expect(filters.accountIds).toEqual(['hdfc']);
    expect(filters.hideArchivedAccounts).toBe(true);
    expect(filters.cashback).toEqual({ kind: 'none' });
  });

  it('leaves account empty when Analysis is All accounts', () => {
    const filters = seedCashbackApplyFilters({
      startIso: '2026-08-01',
      endIso: '2026-08-31',
    });
    expect(filters.accountIds).toEqual([]);
    expect(filters.hideArchivedAccounts).toBe(false);
  });
});

describe('cashbackApplyAccountReady', () => {
  it('requires one account when rates are Account-wise', () => {
    expect(
      cashbackApplyAccountReady({ accountWise: true, accountIds: [] }),
    ).toBe(false);
    expect(
      cashbackApplyAccountReady({
        accountWise: true,
        accountIds: ['a', 'b'],
      }),
    ).toBe(false);
    expect(
      cashbackApplyAccountReady({ accountWise: true, accountIds: ['hdfc'] }),
    ).toBe(true);
  });

  it('allows any account set when rates are Global', () => {
    expect(
      cashbackApplyAccountReady({ accountWise: false, accountIds: [] }),
    ).toBe(true);
    expect(
      cashbackApplyAccountReady({
        accountWise: false,
        accountIds: ['a', 'b'],
      }),
    ).toBe(true);
  });
});

describe('snapCashbackPercentBp', () => {
  it('keeps the current rate when it is still on the chip list', () => {
    expect(
      snapCashbackPercentBp(500, [{ percentBp: 100 }, { percentBp: 500 }]),
    ).toBe(500);
  });

  it('falls back to the first chip when the current rate is missing', () => {
    expect(
      snapCashbackPercentBp(500, [{ percentBp: 100 }, { percentBp: 200 }]),
    ).toBe(100);
    expect(snapCashbackPercentBp(500, [])).toBeNull();
  });
});

describe('pruneSelectedIds', () => {
  it('drops ids that left the matching list', () => {
    expect(
      [...pruneSelectedIds(new Set(['a', 'b', 'c']), ['b', 'c', 'd'])].sort(),
    ).toEqual(['b', 'c']);
  });
});

describe('filterCashbackApplyLiveRows', () => {
  it('drops rows whose outflow or inflow is archived', () => {
    const archived = new Set(['acct-old']);
    expect(
      cashbackApplyTouchesArchived(
        { outflowAccountId: 'acct-old', inflowAccountId: null },
        archived,
      ),
    ).toBe(true);
    const live = filterCashbackApplyLiveRows(
      [
        { id: 'live', outflowAccountId: 'acct-a', inflowAccountId: null },
        { id: 'closed', outflowAccountId: 'acct-old', inflowAccountId: null },
      ],
      archived,
    );
    expect(live.map((r) => r.id)).toEqual(['live']);
  });
});

describe('pickSearchAccountIds', () => {
  it('toggles in multi mode', () => {
    expect(pickSearchAccountIds(['a'], 'b', 'multi')).toEqual(['a', 'b']);
    expect(pickSearchAccountIds(['a', 'b'], 'a', 'multi')).toEqual(['b']);
  });

  it('replaces in single mode and tap-again clears', () => {
    expect(pickSearchAccountIds([], 'hdfc', 'single')).toEqual(['hdfc']);
    expect(pickSearchAccountIds(['sbi'], 'hdfc', 'single')).toEqual(['hdfc']);
    expect(pickSearchAccountIds(['hdfc'], 'hdfc', 'single')).toEqual([]);
  });
});

describe('cashbackApplyBlockReason', () => {
  it('blocks until account, chips, a rate, and a selection are ready', () => {
    expect(
      cashbackApplyBlockReason({
        accountWise: true,
        accountIds: [],
        rateCount: 2,
        percentBp: 500,
        selectedCount: 3,
      }),
    ).toBe('no_account');
    expect(
      cashbackApplyBlockReason({
        accountWise: true,
        accountIds: ['hdfc'],
        rateCount: 0,
        percentBp: null,
        selectedCount: 3,
      }),
    ).toBe('no_rates');
    expect(
      cashbackApplyBlockReason({
        accountWise: false,
        accountIds: [],
        rateCount: 2,
        percentBp: null,
        selectedCount: 3,
      }),
    ).toBe('no_rate');
    expect(
      cashbackApplyBlockReason({
        accountWise: false,
        accountIds: [],
        rateCount: 2,
        percentBp: 500,
        selectedCount: 0,
      }),
    ).toBe('no_selection');
    expect(
      cashbackApplyBlockReason({
        accountWise: true,
        accountIds: ['hdfc'],
        rateCount: 2,
        percentBp: 500,
        selectedCount: 2,
      }),
    ).toBeNull();
  });
});

describe('countCashbackOverwrites', () => {
  it('counts rows that already have a different %', () => {
    expect(
      countCashbackOverwrites(
        [
          { cashbackPercentBp: 0 },
          { cashbackPercentBp: 100 },
          { cashbackPercentBp: 500 },
        ],
        500,
      ),
    ).toBe(1);
  });
});
