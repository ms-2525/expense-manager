import {
  lastTxnMetricTitleA11y,
  lastTxnMetricTitleLabel,
} from '../lastTxnMetricTitleLabel';

const TODAY = '2026-08-16';

describe('lastTxnMetricTitleLabel', () => {
  it('is just Last txn when there is no date', () => {
    expect(lastTxnMetricTitleLabel(null, TODAY)).toBe('Last txn');
    expect(lastTxnMetricTitleLabel(undefined, TODAY)).toBe('Last txn');
  });

  it('wraps the shared relative-day copy in brackets', () => {
    expect(lastTxnMetricTitleLabel('2026-08-16', TODAY)).toBe('Last txn (today)');
    expect(lastTxnMetricTitleLabel('2026-08-13', TODAY)).toBe(
      'Last txn (3 days ago)',
    );
    expect(lastTxnMetricTitleLabel('2026-08-21', TODAY)).toBe(
      'Last txn (in 5 days)',
    );
  });
});

describe('lastTxnMetricTitleA11y', () => {
  it('appends reconciled only when the tick is on', () => {
    expect(lastTxnMetricTitleA11y('2026-08-16', false, TODAY)).toBe(
      'Last txn (today)',
    );
    expect(lastTxnMetricTitleA11y('2026-08-16', true, TODAY)).toBe(
      'Last txn (today), reconciled',
    );
  });
});
