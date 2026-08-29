import {
  excelExportLoadErrorMessage,
  excelExportPaint,
} from '../excelExportPaint';

describe('excelExportPaint', () => {
  it('never treats a failed load as “No transactions yet”', () => {
    expect(
      excelExportPaint({
        loading: false,
        error: 'db locked',
        transactionCount: 0,
      }),
    ).toBe('error');
  });

  it('shows empty only after a successful load with no rows and masters off', () => {
    expect(
      excelExportPaint({
        loading: false,
        error: null,
        transactionCount: 0,
      }),
    ).toBe('empty');
    expect(
      excelExportPaint({
        loading: false,
        error: null,
        transactionCount: 0,
        includeMasters: false,
      }),
    ).toBe('empty');
  });

  it('allows export when there are no transactions but Include masters is on', () => {
    expect(
      excelExportPaint({
        loading: false,
        error: null,
        transactionCount: 0,
        includeMasters: true,
      }),
    ).toBe('ready');
  });

  it('keeps the summary when a refresh fails but rows are already painted', () => {
    expect(
      excelExportPaint({
        loading: false,
        error: 'timeout',
        transactionCount: 12,
      }),
    ).toBe('ready');
  });

  it('keeps a masters-only summary when a refresh fails', () => {
    expect(
      excelExportPaint({
        loading: false,
        error: 'timeout',
        transactionCount: 0,
        includeMasters: true,
        hasSummary: true,
      }),
    ).toBe('ready');
  });

  it('prefers the spinner while a load is in flight', () => {
    expect(
      excelExportPaint({
        loading: true,
        error: 'stale',
        transactionCount: 0,
      }),
    ).toBe('loading');
  });
});

describe('excelExportLoadErrorMessage', () => {
  it('uses the Error message, else a retryable fallback', () => {
    expect(excelExportLoadErrorMessage(new Error('db locked'))).toBe(
      'db locked',
    );
    expect(excelExportLoadErrorMessage('nope')).toBe('Could not load export.');
  });
});
