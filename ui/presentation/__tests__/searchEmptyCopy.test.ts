import { searchEmptyBody } from '@/ui/presentation/searchEmptyCopy';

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
