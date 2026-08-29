import { listRefreshPaint } from '../listRefreshPaint';

describe('listRefreshPaint', () => {
  it('keeps list when refresh fails and rows exist', () => {
    expect(
      listRefreshPaint({ loading: false, error: 'fail', rowCount: 3 }),
    ).toBe('list');
  });

  it('full-screen error only when nothing to show', () => {
    expect(
      listRefreshPaint({ loading: false, error: 'fail', rowCount: 0 }),
    ).toBe('error');
  });

  it('shows empty only after a successful load with no rows', () => {
    expect(
      listRefreshPaint({ loading: false, error: null, rowCount: 0 }),
    ).toBe('empty');
  });

  it('prefers the spinner while a load is in flight', () => {
    expect(
      listRefreshPaint({ loading: true, error: 'stale', rowCount: 0 }),
    ).toBe('loading');
  });
});
