import {
  searchPoolCapBannerText,
  searchPoolEmptyBody,
} from '@/ui/presentation/searchPoolCap';

describe('searchPoolCapBannerText', () => {
  it('names the visible newest-window count', () => {
    expect(searchPoolCapBannerText(400)).toBe(
      'Showing newest 400. Load next to search older transactions.',
    );
  });
});

describe('searchPoolEmptyBody', () => {
  it('points at Load next when a query miss may be older than the window', () => {
    expect(
      searchPoolEmptyBody({ hasQueryOrFilters: true, poolHasMore: true }),
    ).toMatch(/load older/i);
  });

  it('keeps the filter-clear hint when the window is complete', () => {
    expect(
      searchPoolEmptyBody({ hasQueryOrFilters: true, poolHasMore: false }),
    ).toMatch(/clear filters/i);
  });
});
