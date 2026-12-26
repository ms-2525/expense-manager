import {
  allTransactionSearchFields,
  buildLinkParticipantIds,
  categoryIdsNarrowedBySubcategories,
  countActiveFilterGroups,
  emptyTransactionSearchFilters,
  hasCustomTransactionSearchFields,
  matchesTransactionNotesOrDisplayId,
  matchesTransactionSearch,
  matchesTransactionSearchQuery,
  normalizeAmountRange,
  normalizeIsoDateRange,
  pruneSubcategoryIdsForCategories,
  searchLoadAccountId,
  toggleTransactionSearchField,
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

function matchWithParents(
  row: TransactionSearchCandidate,
  nextFilters: TransactionSearchFilters,
  parents: ReadonlyMap<string, string>,
): boolean {
  return matchesTransactionSearch(
    row,
    '',
    nextFilters,
    new Set(),
    new Set(),
    parents,
  );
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

  it('non-empty query does not match empty or missing haystack', () => {
    expect(matchesSearchQuery('milk', '')).toBe(false);
    expect(matchesSearchQuery('milk', null)).toBe(false);
    expect(matchesSearchQuery('milk', undefined)).toBe(false);
    expect(matchesSearchQueryInFields('milk', [null, ''])).toBe(false);
    expect(matchesSearchQueryInFields('', [null])).toBe(true);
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

describe('categoryIdsNarrowedBySubcategories', () => {
  const parents = new Map([
    ['a1', 'cat-a'],
    ['a2', 'cat-a'],
    ['b1', 'cat-b'],
    ['b2', 'cat-b'],
  ]);

  it('returns empty when no subcategories selected', () => {
    expect(categoryIdsNarrowedBySubcategories([], parents)).toEqual([]);
  });

  it('lists unique parents of selected subcategories', () => {
    expect(
      categoryIdsNarrowedBySubcategories(['b1', 'a1', 'b2'], parents),
    ).toEqual(['cat-b', 'cat-a']);
  });

  it('skips ids with no parent in the map', () => {
    expect(
      categoryIdsNarrowedBySubcategories(['b1', 'gone'], parents),
    ).toEqual(['cat-b']);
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

  it('counts a cashback presence / exact filter as one group', () => {
    expect(
      countActiveFilterGroups(filters({ cashback: { kind: 'none' } })),
    ).toBe(1);
    expect(
      countActiveFilterGroups(
        filters({ cashback: { kind: 'exact', percentBp: 500 } }),
      ),
    ).toBe(1);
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

  it('filters by cashback presence and exact %', () => {
    const blank = base({ cashbackPercentBp: null });
    const zero = base({ cashbackPercentBp: 0 });
    const rated = base({ cashbackPercentBp: 500 });
    expect(
      matchesTransactionSearch(blank, '', filters({ cashback: { kind: 'none' } })),
    ).toBe(true);
    expect(
      matchesTransactionSearch(rated, '', filters({ cashback: { kind: 'none' } })),
    ).toBe(false);
    expect(
      matchesTransactionSearch(blank, '', filters({ cashback: { kind: 'has' } })),
    ).toBe(false);
    expect(
      matchesTransactionSearch(rated, '', filters({ cashback: { kind: 'has' } })),
    ).toBe(true);
    expect(
      matchesTransactionSearch(
        rated,
        '',
        filters({ cashback: { kind: 'exact', percentBp: 500 } }),
      ),
    ).toBe(true);
    expect(
      matchesTransactionSearch(
        rated,
        '',
        filters({ cashback: { kind: 'exact', percentBp: 100 } }),
      ),
    ).toBe(false);
    expect(
      matchesTransactionSearch(zero, '', filters({ cashback: { kind: 'none' } })),
    ).toBe(false);
    expect(
      matchesTransactionSearch(
        zero,
        '',
        filters({ cashback: { kind: 'exact', percentBp: 0 } }),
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

  it('excludes the civil day before start and the civil day after end', () => {
    const onStart = base({ transactionDate: '2026-07-01' });
    const before = base({ transactionDate: '2026-06-30' });
    const onEnd = base({ transactionDate: '2026-07-31' });
    const after = base({ transactionDate: '2026-08-01' });
    const range = filters({
      startDateIso: '2026-07-01',
      endDateIso: '2026-07-31',
    });
    expect(matchesTransactionSearch(onStart, '', range)).toBe(true);
    expect(matchesTransactionSearch(onEnd, '', range)).toBe(true);
    expect(matchesTransactionSearch(before, '', range)).toBe(false);
    expect(matchesTransactionSearch(after, '', range)).toBe(false);
  });

  it('search query plus type and date filters all have to match', () => {
    const row = base({
      remarks: 'Coffee shop milk',
      type: 'expense',
      transactionDate: '2026-01-15',
    });
    expect(
      matchesTransactionSearch(
        row,
        'coffee',
        filters({ types: ['expense'], startDateIso: '2026-01-01', endDateIso: '2026-01-31' }),
      ),
    ).toBe(true);
    expect(
      matchesTransactionSearch(
        row,
        'coffee',
        filters({ types: ['income'], startDateIso: '2026-01-01', endDateIso: '2026-01-31' }),
      ),
    ).toBe(false);
    expect(
      matchesTransactionSearch(
        row,
        'upi',
        filters({ types: ['expense'] }),
      ),
    ).toBe(false);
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

  it('subcategory requires selection match when parent map is omitted', () => {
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

  it('subcategory narrows only its parent category', () => {
    const parents = new Map([
      ['a1', 'cat-a'],
      ['a2', 'cat-a'],
      ['a3', 'cat-a'],
      ['b1', 'cat-b'],
      ['b2', 'cat-b'],
      ['b3', 'cat-b'],
    ]);
    const a1 = base({
      id: 'tx-a1',
      categoryId: 'cat-a',
      subcategoryId: 'a1',
    });
    const a2 = base({
      id: 'tx-a2',
      categoryId: 'cat-a',
      subcategoryId: 'a2',
    });
    const aNone = base({
      id: 'tx-a-none',
      categoryId: 'cat-a',
      subcategoryId: null,
    });
    const b1 = base({
      id: 'tx-b1',
      categoryId: 'cat-b',
      subcategoryId: 'b1',
    });
    const b2 = base({
      id: 'tx-b2',
      categoryId: 'cat-b',
      subcategoryId: 'b2',
    });
    const bNone = base({
      id: 'tx-b-none',
      categoryId: 'cat-b',
      subcategoryId: null,
    });
    const bothCatsB1 = filters({
      categoryIds: ['cat-a', 'cat-b'],
      subcategoryIds: ['b1'],
    });

    expect(matchWithParents(a1, bothCatsB1, parents)).toBe(true);
    expect(matchWithParents(a2, bothCatsB1, parents)).toBe(true);
    expect(matchWithParents(aNone, bothCatsB1, parents)).toBe(true);
    expect(matchWithParents(b1, bothCatsB1, parents)).toBe(true);
    expect(matchWithParents(b2, bothCatsB1, parents)).toBe(false);
    expect(matchWithParents(bNone, bothCatsB1, parents)).toBe(false);
  });

  it('category with no subcategory pick includes every subcategory', () => {
    const parents = new Map([
      ['a1', 'cat-a'],
      ['a2', 'cat-a'],
    ]);
    const aOnly = filters({ categoryIds: ['cat-a'] });
    expect(
      matchWithParents(
        base({ categoryId: 'cat-a', subcategoryId: 'a1' }),
        aOnly,
        parents,
      ),
    ).toBe(true);
    expect(
      matchWithParents(
        base({ categoryId: 'cat-a', subcategoryId: 'a2' }),
        aOnly,
        parents,
      ),
    ).toBe(true);
    expect(
      matchWithParents(
        base({ categoryId: 'cat-a', subcategoryId: null }),
        aOnly,
        parents,
      ),
    ).toBe(true);
    expect(
      matchWithParents(
        base({ categoryId: 'cat-b', subcategoryId: 'b1' }),
        aOnly,
        parents,
      ),
    ).toBe(false);
  });

  it('two subcategories of the same parent are OR', () => {
    const parents = new Map([
      ['b1', 'cat-b'],
      ['b2', 'cat-b'],
      ['b3', 'cat-b'],
    ]);
    const b12 = filters({
      categoryIds: ['cat-b'],
      subcategoryIds: ['b1', 'b2'],
    });
    expect(
      matchWithParents(
        base({ categoryId: 'cat-b', subcategoryId: 'b1' }),
        b12,
        parents,
      ),
    ).toBe(true);
    expect(
      matchWithParents(
        base({ categoryId: 'cat-b', subcategoryId: 'b2' }),
        b12,
        parents,
      ),
    ).toBe(true);
    expect(
      matchWithParents(
        base({ categoryId: 'cat-b', subcategoryId: 'b3' }),
        b12,
        parents,
      ),
    ).toBe(false);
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

  it.each([
    [true, 'yes', true],
    [true, 'no', false],
    [false, 'yes', false],
    [false, 'no', true],
    [true, 'any', true],
    [false, 'any', true],
  ] as const)(
    'reconciled %s with filter %s is included: %s',
    (isReconciled, reconciled, included) => {
      expect(
        matchesTransactionSearch(
          base({ isReconciled }),
          '',
          filters({ reconciled }),
        ),
      ).toBe(included);
    },
  );

  it('default search includes ticked and unticked rows', () => {
    expect(
      matchesTransactionSearch(base({ isReconciled: true }), '', filters()),
    ).toBe(true);
    expect(
      matchesTransactionSearch(base({ isReconciled: false }), '', filters()),
    ).toBe(true);
    expect(countActiveFilterGroups(filters({ reconciled: 'yes' }))).toBe(1);
    expect(countActiveFilterGroups(filters({ reconciled: 'no' }))).toBe(1);
    expect(countActiveFilterGroups(filters({ reconciled: 'any' }))).toBe(0);
    expect(countActiveFilterGroups(filters())).toBe(0);
  });

  it('a transfer is one search row, included or excluded by its single tick', () => {
    const transfer = base({
      type: 'transfer',
      inflowAccountId: 'acct-b',
      outflowAccountId: 'acct-a',
      amountMinor: 500,
      isReconciled: true,
    });
    expect(
      matchesTransactionSearch(transfer, '', filters({ reconciled: 'yes' })),
    ).toBe(true);
    expect(
      matchesTransactionSearch(
        { ...transfer, isReconciled: false },
        '',
        filters({ reconciled: 'yes' }),
      ),
    ).toBe(false);
    expect(
      matchesTransactionSearch(
        { ...transfer, isReconciled: false },
        '',
        filters({ reconciled: 'no' }),
      ),
    ).toBe(true);
  });

  it('words and the reconciled filter both have to match', () => {
    const ticked = base({ isReconciled: true });
    const plain = base({ isReconciled: false });
    expect(
      matchesTransactionSearch(ticked, 'coffee', filters({ reconciled: 'yes' })),
    ).toBe(true);
    expect(
      matchesTransactionSearch(plain, 'coffee', filters({ reconciled: 'yes' })),
    ).toBe(false);
    expect(
      matchesTransactionSearch(ticked, 'nomatch', filters({ reconciled: 'any' })),
    ).toBe(false);
  });

  it('an unrecognised reconciled filter does not hide rows', () => {
    const weird = filters();
    (weird as { reconciled: string }).reconciled = 'maybe';
    expect(matchesTransactionSearch(base({ isReconciled: true }), '', weird)).toBe(
      true,
    );
    expect(
      matchesTransactionSearch(base({ isReconciled: false }), '', weird),
    ).toBe(true);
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

describe('search fields', () => {
  const named = base({
    displayId: 'T-000042',
    remarks: 'Coffee shop milk',
    amountMinor: -100000,
    outflowAccountName: 'HDFC Bank',
    categoryName: 'Food',
    subcategoryName: 'Groceries',
    payeeName: 'Swiggy',
    paymentModeName: 'UPI',
    tagNames: ['Office', 'Reimbursable'],
    cashbackPercentBp: 500,
  });

  it('defaults to every field and toggles in canonical order', () => {
    expect(emptyTransactionSearchFilters().searchFields).toEqual(
      allTransactionSearchFields(),
    );
    expect(hasCustomTransactionSearchFields(allTransactionSearchFields())).toBe(
      false,
    );
    const withoutPayee = toggleTransactionSearchField(
      allTransactionSearchFields(),
      'payee',
    );
    expect(withoutPayee).not.toContain('payee');
    expect(hasCustomTransactionSearchFields(withoutPayee)).toBe(true);
    expect(toggleTransactionSearchField(withoutPayee, 'payee')).toEqual(
      allTransactionSearchFields(),
    );
  });

  it('matches any selected field and skips deselected ones', () => {
    const all = allTransactionSearchFields();
    expect(matchesTransactionSearchQuery(named, 'HDFC', all)).toBe(true);
    expect(matchesTransactionSearchQuery(named, 'Food', all)).toBe(true);
    expect(matchesTransactionSearchQuery(named, 'Groceries', all)).toBe(true);
    expect(matchesTransactionSearchQuery(named, 'Swiggy', all)).toBe(true);
    expect(matchesTransactionSearchQuery(named, 'UPI', all)).toBe(true);
    expect(matchesTransactionSearchQuery(named, 'Reimbursable', all)).toBe(true);
    expect(matchesTransactionSearchQuery(named, '5%', all)).toBe(true);
    expect(matchesTransactionSearchQuery(named, 'cashback', all)).toBe(true);
    expect(matchesTransactionSearchQuery(named, 'HDFC Swiggy', all)).toBe(true);
    expect(matchesTransactionSearchQuery(named, 'UPI', ['remarks'])).toBe(false);
    expect(matchesTransactionSearchQuery(named, 'UPI', ['paymentMode'])).toBe(
      true,
    );
    expect(matchesTransactionSearchQuery(named, 'anything', [])).toBe(false);
    expect(matchesTransactionSearchQuery(named, '', [])).toBe(true);
  });

  it('matches amount with or without grouping commas', () => {
    for (const q of ['1000', '1,000', '1,000.00', '1000.00']) {
      expect(matchesTransactionSearchQuery(named, q, ['amount'])).toBe(true);
    }
    expect(matchesTransactionSearchQuery(named, '1,00,000', ['amount'])).toBe(
      false,
    );
    const lakh = { ...named, amountMinor: -10000000 };
    expect(matchesTransactionSearchQuery(lakh, '1,00,000', ['amount'])).toBe(
      true,
    );
    expect(matchesTransactionSearchQuery(lakh, '100000', ['amount'])).toBe(true);
    expect(matchesTransactionSearchQuery(lakh, '₹1,00,000', ['amount'])).toBe(
      false,
    );
  });

  it('counts custom search fields as an active filter group', () => {
    expect(
      countActiveFilterGroups(
        filters({ searchFields: toggleTransactionSearchField(allTransactionSearchFields(), 'amount') }),
      ),
    ).toBe(1);
    expect(
      countActiveFilterGroups(
        filters({ searchFields: allTransactionSearchFields() }),
      ),
    ).toBe(0);
  });

  it('main search uses the selected fields', () => {
    expect(matchesTransactionSearch(named, 'Swiggy', filters())).toBe(true);
    expect(
      matchesTransactionSearch(
        named,
        'Swiggy',
        filters({ searchFields: ['remarks', 'amount'] }),
      ),
    ).toBe(false);
  });
});

describe('searchLoadAccountId', () => {
  it('scopes the SQLite load to a single selected account', () => {
    expect(searchLoadAccountId(['acct-a'])).toBe('acct-a');
  });

  it('loads the full ledger when the account chip is cleared', () => {
    expect(searchLoadAccountId([])).toBeUndefined();
  });

  it('loads the full ledger when multiple accounts are selected', () => {
    expect(searchLoadAccountId(['acct-a', 'acct-b'])).toBeUndefined();
  });
});
