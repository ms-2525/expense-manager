import {
  buildLinkParticipantIds,
  countActiveFilterGroups,
  emptyTransactionSearchFilters,
  matchesTransactionNotesOrDisplayId,
  matchesTransactionSearch,
  normalizeAmountRange,
  normalizeIsoDateRange,
  pruneSubcategoryIdsForCategories,
  type TransactionSearchCandidate,
  type TransactionSearchFilters,
} from '../transactionSearch';
import { isFuzzySubsequenceMatch } from '../fuzzySubsequence';

const base = (
  partial: Partial<TransactionSearchCandidate> = {},
): TransactionSearchCandidate => ({
  id: 'tx-1',
  displayId: 'T-000042',
  transactionDate: '2026-01-15',
  type: 'expense',
  remarks: 'Coffee shop milk',
  amountMinor: -3500,
  outflowAccountId: 'acct-a',
  inflowAccountId: null,
  categoryId: 'cat-food',
  subcategoryId: 'sub-groc',
  payeeId: 'pay-1',
  paymentModeId: 'mode-upi',
  linkedTransactionId: null,
  isReconciled: false,
  ...partial,
});

function filters(
  partial: Partial<TransactionSearchFilters> = {},
): TransactionSearchFilters {
  return { ...emptyTransactionSearchFilters(), ...partial };
}

describe('isFuzzySubsequenceMatch', () => {
  it('is case-insensitive and allows gaps', () => {
    expect(isFuzzySubsequenceMatch('mlk', 'milk')).toBe(true);
    expect(isFuzzySubsequenceMatch('MLK', 'Coffee Milk')).toBe(true);
    expect(isFuzzySubsequenceMatch('cfe', 'Coffee')).toBe(true);
    expect(isFuzzySubsequenceMatch('xyz', 'Coffee')).toBe(false);
  });

  it('empty query matches anything including null', () => {
    expect(isFuzzySubsequenceMatch('', 'x')).toBe(true);
    expect(isFuzzySubsequenceMatch('  ', null)).toBe(true);
  });
});

describe('matchesTransactionNotesOrDisplayId', () => {
  it('matches empty query', () => {
    expect(matchesTransactionNotesOrDisplayId(base(), '')).toBe(true);
  });

  it('fuzzy-matches remarks and T-id', () => {
    expect(matchesTransactionNotesOrDisplayId(base(), 'cfe')).toBe(true);
    expect(matchesTransactionNotesOrDisplayId(base(), 'COFFEE')).toBe(true);
    expect(matchesTransactionNotesOrDisplayId(base(), 'T-000042')).toBe(true);
    expect(matchesTransactionNotesOrDisplayId(base(), '42')).toBe(true);
    expect(matchesTransactionNotesOrDisplayId(base(), '0042')).toBe(true);
  });

  it('does not match masters via the search box', () => {
    expect(matchesTransactionNotesOrDisplayId(base(), 'upi')).toBe(false);
    expect(matchesTransactionNotesOrDisplayId(base(), 'food')).toBe(false);
  });
});

describe('normalize ranges', () => {
  it('swaps date order', () => {
    expect(normalizeIsoDateRange('2026-02-01', '2026-01-01')).toEqual({
      start: '2026-01-01',
      end: '2026-02-01',
    });
  });

  it('swaps amount order', () => {
    expect(normalizeAmountRange(500, 100)).toEqual({ min: 100, max: 500 });
  });
});

describe('pruneSubcategoryIdsForCategories', () => {
  const parents = new Map([
    ['sub-groc', 'cat-food'],
    ['sub-fuel', 'cat-transport'],
  ]);

  it('clears when no categories', () => {
    expect(
      pruneSubcategoryIdsForCategories(['sub-groc'], [], parents),
    ).toEqual([]);
  });

  it('drops orphans when parent deselected', () => {
    expect(
      pruneSubcategoryIdsForCategories(
        ['sub-groc', 'sub-fuel'],
        ['cat-food'],
        parents,
      ),
    ).toEqual(['sub-groc']);
  });
});

describe('countActiveFilterGroups', () => {
  it('counts non-empty groups', () => {
    expect(countActiveFilterGroups(emptyTransactionSearchFilters())).toBe(0);
    expect(
      countActiveFilterGroups(
        filters({
          types: ['expense'],
          accountIds: ['a'],
          linkPresence: 'has',
          reconciled: 'yes',
        }),
      ),
    ).toBe(4);
  });
});

describe('matchesTransactionSearch', () => {
  it('empty query + empty filters match all', () => {
    expect(matchesTransactionSearch(base(), '', filters())).toBe(true);
  });

  it('filters type / account / category / payee / mode', () => {
    const row = base();
    expect(
      matchesTransactionSearch(row, '', filters({ types: ['income'] })),
    ).toBe(false);
    expect(
      matchesTransactionSearch(row, '', filters({ types: ['expense'] })),
    ).toBe(true);
    expect(
      matchesTransactionSearch(row, '', filters({ accountIds: ['acct-b'] })),
    ).toBe(false);
    expect(
      matchesTransactionSearch(row, '', filters({ accountIds: ['acct-a'] })),
    ).toBe(true);
    expect(
      matchesTransactionSearch(row, '', filters({ categoryIds: ['other'] })),
    ).toBe(false);
    expect(
      matchesTransactionSearch(row, '', filters({ payeeIds: ['pay-1'] })),
    ).toBe(true);
    expect(
      matchesTransactionSearch(row, '', filters({ paymentModeIds: ['x'] })),
    ).toBe(false);
  });

  it('date range inclusive and single day', () => {
    const row = base({ transactionDate: '2026-01-15' });
    expect(
      matchesTransactionSearch(
        row,
        '',
        filters({ startDateIso: '2026-01-15', endDateIso: '2026-01-15' }),
      ),
    ).toBe(true);
    expect(
      matchesTransactionSearch(
        row,
        '',
        filters({ startDateIso: '2026-01-16', endDateIso: '2026-01-20' }),
      ),
    ).toBe(false);
    expect(
      matchesTransactionSearch(
        row,
        '',
        filters({ startDateIso: '2026-01-20', endDateIso: '2026-01-01' }),
      ),
    ).toBe(true);
  });

  it('amount uses absolute primary amount', () => {
    const row = base({ amountMinor: -50000 });
    expect(
      matchesTransactionSearch(
        row,
        '',
        filters({ minAmountMinor: 40000, maxAmountMinor: 60000 }),
      ),
    ).toBe(true);
    expect(
      matchesTransactionSearch(row, '', filters({ minAmountMinor: 60000 })),
    ).toBe(false);
  });

  it('subcategory requires selection match', () => {
    const row = base();
    expect(
      matchesTransactionSearch(
        row,
        '',
        filters({ subcategoryIds: ['sub-other'] }),
      ),
    ).toBe(false);
    expect(
      matchesTransactionSearch(
        row,
        '',
        filters({ subcategoryIds: ['sub-groc'] }),
      ),
    ).toBe(true);
  });

  it('Has link matches both ends of A→B', () => {
    const a = base({
      id: 'A',
      linkedTransactionId: 'B',
    });
    const b = base({
      id: 'B',
      displayId: 'T-000099',
      linkedTransactionId: null,
    });
    const c = base({ id: 'C', linkedTransactionId: null });
    const participants = buildLinkParticipantIds([a, b, c]);

    expect(
      matchesTransactionSearch(a, '', filters({ linkPresence: 'has' }), participants),
    ).toBe(true);
    expect(
      matchesTransactionSearch(b, '', filters({ linkPresence: 'has' }), participants),
    ).toBe(true);
    expect(
      matchesTransactionSearch(c, '', filters({ linkPresence: 'has' }), participants),
    ).toBe(false);
    expect(
      matchesTransactionSearch(c, '', filters({ linkPresence: 'none' }), participants),
    ).toBe(true);
    expect(
      matchesTransactionSearch(a, '', filters({ linkPresence: 'none' }), participants),
    ).toBe(false);
  });

  it('reconciled yes / no', () => {
    const row = base({ isReconciled: true });
    expect(
      matchesTransactionSearch(row, '', filters({ reconciled: 'yes' })),
    ).toBe(true);
    expect(
      matchesTransactionSearch(row, '', filters({ reconciled: 'no' })),
    ).toBe(false);
  });

  it('combines query and filters', () => {
    const row = base();
    expect(
      matchesTransactionSearch(
        row,
        'mlk',
        filters({ types: ['expense'], accountIds: ['acct-a'] }),
      ),
    ).toBe(true);
    expect(
      matchesTransactionSearch(
        row,
        'mlk',
        filters({ types: ['income'] }),
      ),
    ).toBe(false);
  });
});
