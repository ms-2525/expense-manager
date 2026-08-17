import { notesReadLoadErrorMessage, notesReadPaint } from '../notesReadPaint';

describe('notesReadPaint', () => {
  it('never treats a failed load as a ready pad', () => {
    expect(notesReadPaint({ loading: false, error: 'db locked' })).toBe(
      'error',
    );
  });

  it('shows the pad only after a successful load', () => {
    expect(notesReadPaint({ loading: false, error: null })).toBe('ready');
  });

  it('prefers the spinner while a load is in flight', () => {
    expect(notesReadPaint({ loading: true, error: 'stale' })).toBe('loading');
  });
});

describe('notesReadLoadErrorMessage', () => {
  it('uses the Error message, else a retryable fallback', () => {
    expect(notesReadLoadErrorMessage(new Error('db locked'))).toBe('db locked');
    expect(notesReadLoadErrorMessage('nope')).toBe('Could not load notes.');
  });
});
