import type { HeaderIconVariant } from '@/ui/components/AppHeader';

type HideArchivedAccountsHeaderChrome = {
  icon: 'eye-outline' | 'eye-off-outline';
  variant: HeaderIconVariant;
  accessibilityLabel: string;
};

/** Analysis header ring paint — tap toggles; Search keeps the labeled switch. */
export function hideArchivedAccountsHeaderChrome(
  hideArchivedAccounts: boolean,
): HideArchivedAccountsHeaderChrome {
  if (hideArchivedAccounts) {
    return {
      icon: 'eye-off-outline',
      variant: 'warning',
      accessibilityLabel: 'Hide archived accounts, on',
    };
  }
  return {
    icon: 'eye-outline',
    variant: 'default',
    accessibilityLabel: 'Hide archived accounts, off',
  };
}
