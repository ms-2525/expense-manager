import {
  searchEmptyBody,
  searchResultCountLabel,
} from '@/ui/presentation/searchEmptyCopy';

describe('searchEmptyBody', () => {
  it('points at filters when a query or filter misses', () => {
    expect(searchEmptyBody({ hasQueryOrFilters: true })).toMatch(
      /clear filters/i,
    );
  });

  it('explains notes and T-id when the list is empty and unfiltered', () => {
    expect(searchEmptyBody({ hasQueryOrFilters: false })).toMatch(
      /remarks and transaction ids/i,
    );
    expect(searchEmptyBody({ hasQueryOrFilters: false })).not.toMatch(
      /Load next/i,
    );
  });
});

describe('searchResultCountLabel', () => {
  it('names the full list when there is no query or filter', () => {
    expect(
      searchResultCountLabel({ matchCount: 0, hasQueryOrFilters: false }),
    ).toBe('0 transactions');
    expect(
      searchResultCountLabel({ matchCount: 1, hasQueryOrFilters: false }),
    ).toBe('1 transaction');
    expect(
      searchResultCountLabel({ matchCount: 247, hasQueryOrFilters: false }),
    ).toBe('247 transactions');
  });

  it('names matches when a query or filter is on', () => {
    expect(
      searchResultCountLabel({ matchCount: 0, hasQueryOrFilters: true }),
    ).toBe('0 matches');
    expect(
      searchResultCountLabel({ matchCount: 1, hasQueryOrFilters: true }),
    ).toBe('1 match');
    expect(
      searchResultCountLabel({ matchCount: 10589, hasQueryOrFilters: true }),
    ).toBe('10,589 matches');
  });
});
