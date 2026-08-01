import {
  accountPathSegment,
  formatStackPathTitle,
  STACK_PATH_SEPARATOR,
} from '@/ui/navigation/StackPathTitle';

describe('formatStackPathTitle', () => {
  it('joins segments with a path separator', () => {
    expect(
      formatStackPathTitle([
        { label: 'Payees' },
        { label: 'HDFC Bank', emoji: '🏦' },
      ]),
    ).toBe(`Payees${STACK_PATH_SEPARATOR}HDFC Bank`);
  });

  it('skips blank labels', () => {
    expect(
      formatStackPathTitle([{ label: '  ' }, { label: 'Tags' }]),
    ).toBe('Tags');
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
