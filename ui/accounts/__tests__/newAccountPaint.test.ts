import { newAccountLoadErrorMessage, newAccountPaint } from '../newAccountPaint';

describe('newAccountPaint', () => {
  it('spins until the first load finishes', () => {
    expect(newAccountPaint({ loading: true, error: null })).toBe('loading');
  });

  it('shows Try again when types fail to load', () => {
    expect(newAccountPaint({ loading: false, error: 'db locked' })).toBe(
      'error',
    );
  });

  it('shows the form after a successful load', () => {
    expect(newAccountPaint({ loading: false, error: null })).toBe('form');
  });
});

describe('newAccountLoadErrorMessage', () => {
  it('uses the Error message, else a retryable fallback', () => {
    expect(newAccountLoadErrorMessage(new Error('db locked'))).toBe(
      'db locked',
    );
    expect(newAccountLoadErrorMessage('nope')).toBe(
      'Could not load account types.',
    );
  });
});
