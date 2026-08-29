import {
  notesPadParentHref,
  notesReadLoadErrorMessage,
  notesReadPaint,
} from '../notesReadPaint';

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

describe('notes Edit load-fail (same gate as Read)', () => {
  it('is not a ready empty pad', () => {
    expect(notesReadPaint({ loading: false, error: 'x' })).not.toBe('ready');
    expect(notesReadPaint({ loading: false, error: 'x' })).toBe('error');
  });
});

describe('notesPadParentHref', () => {
  it('Delete leave is the account or tracker, never notes index/read/edit', () => {
    expect(notesPadParentHref({ kind: 'account', id: 'acc-1' })).toBe(
      '/accounts/acc-1',
    );
    expect(notesPadParentHref({ kind: 'tracker', id: 'trk-1' })).toBe(
      '/cards/trackers/trk-1',
    );
    expect(notesPadParentHref({ kind: 'account', id: 'acc-1' })).not.toMatch(
      /notes/,
    );
    expect(notesPadParentHref({ kind: 'tracker', id: 'trk-1' })).not.toMatch(
      /notes/,
    );
  });
});

describe('notesReadLoadErrorMessage', () => {
  it('uses the Error message, else a retryable fallback', () => {
    expect(notesReadLoadErrorMessage(new Error('db locked'))).toBe('db locked');
    expect(notesReadLoadErrorMessage('nope')).toBe('Could not load notes.');
  });
});
