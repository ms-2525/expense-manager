import {
  fullBackupCreateLoadErrorMessage,
  fullBackupCreatePaint,
} from '../fullBackupCreatePaint';

describe('fullBackupCreatePaint', () => {
  it('never leaves a spinner after a failed load', () => {
    expect(
      fullBackupCreatePaint({
        loading: false,
        error: 'db locked',
        hasCounts: false,
      }),
    ).toBe('error');
  });

  it('treats a finished load with no summary as error (not a spinner)', () => {
    expect(
      fullBackupCreatePaint({
        loading: false,
        error: null,
        hasCounts: false,
      }),
    ).toBe('error');
  });

  it('spins while loading even if a stale error remains', () => {
    expect(
      fullBackupCreatePaint({
        loading: true,
        error: 'stale',
        hasCounts: false,
      }),
    ).toBe('loading');
  });

  it('shows the summary when counts loaded', () => {
    expect(
      fullBackupCreatePaint({
        loading: false,
        error: null,
        hasCounts: true,
      }),
    ).toBe('ready');
  });

  it('keeps the summary when a refresh fails but counts are already painted', () => {
    expect(
      fullBackupCreatePaint({
        loading: false,
        error: 'timeout',
        hasCounts: true,
      }),
    ).toBe('ready');
  });
});


describe('fullBackupCreateLoadErrorMessage', () => {
  it('uses the Error message, else a retryable fallback', () => {
    expect(fullBackupCreateLoadErrorMessage(new Error('db locked'))).toBe(
      'db locked',
    );
    expect(fullBackupCreateLoadErrorMessage('nope')).toBe(
      'Could not load backup summary.',
    );
  });
});
