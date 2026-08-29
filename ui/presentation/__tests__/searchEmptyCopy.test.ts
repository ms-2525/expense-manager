import {
  searchEmptyBody,
  searchResultCountLabel,
  searchResultTotalsVisible,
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
      searchResultCountLabel({
        matchCount: 0,
        hasQueryOrFilters: false,
        amountDisplayFormat: 'indian',
      }),
    ).toBe('0 transactions');
    expect(
      searchResultCountLabel({
        matchCount: 1,
        hasQueryOrFilters: false,
        amountDisplayFormat: 'indian',
      }),
    ).toBe('1 transaction');
    expect(
      searchResultCountLabel({
        matchCount: 247,
        hasQueryOrFilters: false,
        amountDisplayFormat: 'indian',
      }),
    ).toBe('247 transactions');
  });

  it('names matches when a query or filter is on', () => {
    expect(
      searchResultCountLabel({
        matchCount: 0,
        hasQueryOrFilters: true,
        amountDisplayFormat: 'indian',
      }),
    ).toBe('0 matches');
    expect(
      searchResultCountLabel({
        matchCount: 1,
        hasQueryOrFilters: true,
        amountDisplayFormat: 'indian',
      }),
    ).toBe('1 match');
    expect(
      searchResultCountLabel({
        matchCount: 10589,
        hasQueryOrFilters: true,
        amountDisplayFormat: 'indian',
      }),
    ).toBe('10,589 matches');
    expect(
      searchResultCountLabel({
        matchCount: 100000,
        hasQueryOrFilters: true,
        amountDisplayFormat: 'western',
      }),
    ).toBe('100,000 matches');
    expect(
      searchResultCountLabel({
        matchCount: 100000,
        hasQueryOrFilters: true,
        amountDisplayFormat: 'integer',
      }),
    ).toBe('100000 matches');
  });
});

describe('searchResultTotalsVisible', () => {
  it('hides the flow row when there are no listed transactions', () => {
    expect(searchResultTotalsVisible(0)).toBe(false);
  });

  it('shows the flow row whenever at least one transaction is listed', () => {
    expect(searchResultTotalsVisible(1)).toBe(true);
    expect(searchResultTotalsVisible(247)).toBe(true);
  });
});
