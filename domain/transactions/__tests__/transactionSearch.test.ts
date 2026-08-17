import {
  buildLinkParticipantIds,
  countActiveFilterGroups,
  emptyTransactionSearchFilters,
  matchesTransactionNotesOrDisplayId,
  matchesTransactionSearch,
  normalizeAmountRange,
  normalizeIsoDateRange,
  pruneSubcategoryIdsForCategories,
  searchPoolAccountId,
  type TransactionSearchCandidate,
  type TransactionSearchFilters,
} from '../transactionSearch';
import {
  matchesSearchQuery,
  matchesSearchQueryInFields,
  splitSearchTokens,
} from '../fuzzySubsequence';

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
  status: 'manual',
  tagIds: [],
  ...partial,
});

function filters(
  partial: Partial<TransactionSearchFilters> = {},
): TransactionSearchFilters {
  return { ...emptyTransactionSearchFilters(), ...partial };
}

describe('matchesSearchQuery (A1 tokens)', () => {
  it('splits tokens and requires continuous chunks any order', () => {
    expect(splitSearchTokens('  daily   150 ')).toEqual(['daily', '150']);
    expect(matchesSearchQuery('daily 150', '150times daily')).toBe(true);
    expect(matchesSearchQuery('150 daily', '150times daily')).toBe(true);
    expect(matchesSearchQuery('dia 150', '150times daily')).toBe(false);
    expect(matchesSearchQuery('COFFEE', 'Coffee shop milk')).toBe(true);
    expect(matchesSearchQuery('cfe', 'Coffee')).toBe(false);
    expect(matchesSearchQuery('mlk', 'milk')).toBe(false);
  });

  it('empty query matches anything including null', () => {
    expect(matchesSearchQuery('', 'x')).toBe(true);
    expect(matchesSearchQuery('  ', null)).toBe(true);
  });

  it('matches tokens across fields', () => {
    expect(
      matchesSearchQueryInFields('42 milk', ['T-000042', 'Coffee shop milk']),
    ).toBe(true);
    expect(
      matchesSearchQueryInFields('upi milk', ['T-000042', 'Coffee shop milk']),
    ).toBe(false);
  });
});

describe('matchesTransactionNotesOrDisplayId', () => {
  it('matches empty query', () => {
    expect(matchesTransactionNotesOrDisplayId(base(), '')).toBe(true);
  });

  it('token-matches remarks and T-id (continuous, any order)', () => {
    expect(matchesTransactionNotesOrDisplayId(base(), 'cfe')).toBe(false);
    expect(matchesTransactionNotesOrDisplayId(base(), 'COFFEE')).toBe(true);
    expect(matchesTransactionNotesOrDisplayId(base(), 'milk shop')).toBe(true);
    expect(matchesTransactionNotesOrDisplayId(base(), 'T-000042')).toBe(true);
    expect(matchesTransactionNotesOrDisplayId(base(), '42')).toBe(true);
    expect(matchesTransactionNotesOrDisplayId(base(), '0042')).toBe(true);
    expect(
      matchesTransactionNotesOrDisplayId(
        base({ remarks: '150times daily' }),
        'daily 150',
      ),
    ).toBe(true);
    expect(
      matchesTransactionNotesOrDisplayId(
        base({ remarks: '150times daily' }),
        'dia 150',
      ),
    ).toBe(false);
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
          attachmentPresence: 'has',
          statuses: ['sms'],
        }),
      ),
    ).toBe(6);
  });
});

describe('matchesTransactionSearch', () => {
  it('empty query + empty filters match all', () => {
    expect(matchesTransactionSearch(base(), '', filters())).toBe(true);
  });

  it('hides archived-account rows only when that filter is on', () => {
    const archived = base({ touchesArchivedAccount: true });
    expect(matchesTransactionSearch(archived, '', filters())).toBe(true);
    expect(
      matchesTransactionSearch(
        archived,
        '',
        filters({ hideArchivedAccounts: true }),
      ),
    ).toBe(false);
    expect(
      matchesTransactionSearch(
        base({ touchesArchivedAccount: false }),
        '',
        filters({ hideArchivedAccounts: true }),
      ),
    ).toBe(true);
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

  it('splits expense vs investment type chips (presentation only)', () => {
    const lifestyle = base({ type: 'expense', categoryIsInvestment: false });
    const invest = base({
      id: 'tx-inv',
      type: 'expense',
      categoryIsInvestment: true,
      categoryId: 'cat-mf',
    });

    expect(
      matchesTransactionSearch(lifestyle, '', filters({ types: ['expense'] })),
    ).toBe(true);
    expect(
      matchesTransactionSearch(
        lifestyle,
        '',
        filters({ types: ['investment'] }),
      ),
    ).toBe(false);

    expect(
      matchesTransactionSearch(invest, '', filters({ types: ['expense'] })),
    ).toBe(false);
    expect(
      matchesTransactionSearch(invest, '', filters({ types: ['investment'] })),
    ).toBe(true);

    // OR: both chips ≈ all expenses
    expect(
      matchesTransactionSearch(
        lifestyle,
        '',
        filters({ types: ['expense', 'investment'] }),
      ),
    ).toBe(true);
    expect(
      matchesTransactionSearch(
        invest,
        '',
        filters({ types: ['expense', 'investment'] }),
      ),
    ).toBe(true);

    // Income never matches investment chip even if flag is wrongly set
    expect(
      matchesTransactionSearch(
        base({ type: 'income', categoryIsInvestment: true }),
        '',
        filters({ types: ['investment'] }),
      ),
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

  it('attachment has / none', () => {
    const withAtt = base({ id: 'tx-att' });
    const without = base({ id: 'tx-bare' });
    const ids = new Set(['tx-att']);
    expect(
      matchesTransactionSearch(
        withAtt,
        '',
        filters({ attachmentPresence: 'has' }),
        new Set(),
        ids,
      ),
    ).toBe(true);
    expect(
      matchesTransactionSearch(
        without,
        '',
        filters({ attachmentPresence: 'has' }),
        new Set(),
        ids,
      ),
    ).toBe(false);
    expect(
      matchesTransactionSearch(
        without,
        '',
        filters({ attachmentPresence: 'none' }),
        new Set(),
        ids,
      ),
    ).toBe(true);
    expect(
      matchesTransactionSearch(
        withAtt,
        '',
        filters({ attachmentPresence: 'none' }),
        new Set(),
        ids,
      ),
    ).toBe(false);
  });

  it('tag multi-select matches when row has any selected tag', () => {
    const tagged = base({ tagIds: ['tag-food', 'tag-home'] });
    const bare = base({ tagIds: [] });
    expect(
      matchesTransactionSearch(
        tagged,
        '',
        filters({ tagIds: ['tag-food'] }),
      ),
    ).toBe(true);
    expect(
      matchesTransactionSearch(
        tagged,
        '',
        filters({ tagIds: ['tag-travel'] }),
      ),
    ).toBe(false);
    expect(
      matchesTransactionSearch(
        bare,
        '',
        filters({ tagIds: ['tag-food'] }),
      ),
    ).toBe(false);
    expect(
      matchesTransactionSearch(tagged, '', filters({ tagIds: [] })),
    ).toBe(true);
  });

  it('status multi-select OR', () => {
    const sms = base({ status: 'sms' });
    const manual = base({ status: 'manual' });
    expect(
      matchesTransactionSearch(sms, '', filters({ statuses: ['sms', 'excel_import'] })),
    ).toBe(true);
    expect(
      matchesTransactionSearch(manual, '', filters({ statuses: ['sms'] })),
    ).toBe(false);
    expect(
      matchesTransactionSearch(manual, '', filters({ statuses: ['manual'] })),
    ).toBe(true);
  });

  it('combines query and filters', () => {
    const row = base();
    expect(
      matchesTransactionSearch(
        row,
        'milk',
        filters({ types: ['expense'], accountIds: ['acct-a'] }),
      ),
    ).toBe(true);
    expect(
      matchesTransactionSearch(
        row,
        'milk',
        filters({ types: ['income'] }),
      ),
    ).toBe(false);
  });
});

describe('searchPoolAccountId', () => {
  it('scopes the SQLite pool to a single selected account', () => {
    expect(searchPoolAccountId(['acct-a'])).toBe('acct-a');
  });

  it('widens to the global pool when the account chip is cleared', () => {
    expect(searchPoolAccountId([])).toBeUndefined();
  });

  it('uses the global pool when multiple accounts are selected', () => {
    expect(searchPoolAccountId(['acct-a', 'acct-b'])).toBeUndefined();
  });
});
