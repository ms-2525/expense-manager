import {
  accountPathSegment,
  currentStackPathSegment,
  formatStackPathTitle,
} from '@/ui/navigation/StackPathTitle';

describe('formatStackPathTitle', () => {
  it('uses only the current (last) segment', () => {
    expect(
      formatStackPathTitle([
        { label: 'Payees' },
        { label: 'HDFC Bank', emoji: '🏦' },
      ]),
    ).toBe('HDFC Bank');
  });

  it('skips blank labels when resolving current', () => {
    expect(
      formatStackPathTitle([{ label: '  ' }, { label: 'Tags' }]),
    ).toBe('Tags');
  });

  it('skips a blank last hop and uses the previous', () => {
    expect(
      formatStackPathTitle([
        { label: 'Accounts' },
        { label: '   ' },
      ]),
    ).toBe('Accounts');
  });
});

describe('currentStackPathSegment', () => {
  it('returns last non-empty hop with emoji', () => {
    expect(
      currentStackPathSegment([
        { label: 'Accounts' },
        { label: 'Cash', emoji: '💵' },
      ]),
    ).toEqual({ label: 'Cash', emoji: '💵' });
  });
});

describe('accountPathSegment', () => {
  it('maps account name and resolved emoji', () => {
    expect(
      accountPathSegment({ name: 'Cash', icon: null, type: 'Cash' }),
    ).toEqual({
      label: 'Cash',
      emoji: '💵',
    });
  });
});
