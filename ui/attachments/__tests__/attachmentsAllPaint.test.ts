import {
  attachmentsAllLoadErrorMessage,
  attachmentsAllPaint,
} from '../attachmentsAllPaint';

describe('attachmentsAllPaint', () => {
  it('never treats a failed load as an empty library', () => {
    expect(
      attachmentsAllPaint({
        loading: false,
        error: 'disk full',
        rowCount: 0,
      }),
    ).toBe('error');
  });

  it('shows empty only after a successful load with no rows', () => {
    expect(
      attachmentsAllPaint({
        loading: false,
        error: null,
        rowCount: 0,
      }),
    ).toBe('empty');
  });

  it('keeps the list when a refresh fails but rows are already painted', () => {
    expect(
      attachmentsAllPaint({
        loading: false,
        error: 'timeout',
        rowCount: 3,
      }),
    ).toBe('list');
  });

  it('prefers the spinner while a reload is in flight', () => {
    expect(
      attachmentsAllPaint({
        loading: true,
        error: 'stale',
        rowCount: 2,
      }),
    ).toBe('loading');
  });
});


describe('attachmentsAllLoadErrorMessage', () => {
  it('uses the Error message, else a retryable fallback', () => {
    expect(attachmentsAllLoadErrorMessage(new Error('db locked'))).toBe(
      'db locked',
    );
    expect(attachmentsAllLoadErrorMessage('nope')).toBe(
      'Could not load attachments.',
    );
  });
});
