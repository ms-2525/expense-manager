import { hideArchivedAccountsHeaderChrome } from '../hideArchivedAccountsHeader';

describe('hideArchivedAccountsHeaderChrome', () => {
  it('is a quiet outline eye when archived history is included', () => {
    expect(hideArchivedAccountsHeaderChrome(false)).toEqual({
      icon: 'eye-outline',
      variant: 'default',
      accessibilityLabel: 'Hide archived accounts, off',
    });
  });

  it('highlights eye-off when hide is on', () => {
    expect(hideArchivedAccountsHeaderChrome(true)).toEqual({
      icon: 'eye-off-outline',
      variant: 'warning',
      accessibilityLabel: 'Hide archived accounts, on',
    });
  });
});
