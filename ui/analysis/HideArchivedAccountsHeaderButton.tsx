/**
 * Analysis hide-archived header ring — same HeaderIconButton as Home +.
 * One tap toggles. Search still uses HideArchivedAccountsToggle.
 */

import { useNavigation } from 'expo-router';
import { useLayoutEffect } from 'react';
import { View } from 'react-native';

import { CASHBACK_APPLY_ICON } from '@/ui/analysis/cashbackPageIcons';
import { hideArchivedAccountsHeaderChrome } from '@/ui/analysis/hideArchivedAccountsHeader';
import {
  HeaderIconButton,
  stackHeaderActionsStyle,
} from '@/ui/components/AppHeader';

type Props = {
  value: boolean;
  onValueChange: (hideArchivedAccounts: boolean) => void;
};

export function HideArchivedAccountsHeaderButton({
  value,
  onValueChange,
}: Props) {
  const chrome = hideArchivedAccountsHeaderChrome(value);
  return (
    <HeaderIconButton
      icon={chrome.icon}
      variant={chrome.variant}
      accessibilityLabel={chrome.accessibilityLabel}
      onPress={() => onValueChange(!value)}
    />
  );
}

type StackHeaderApi = {
  hideArchivedAccounts: boolean;
  setHideArchivedAccounts: (hideArchivedAccounts: boolean) => void;
};

type StackHeaderOptions = {
  /** Cashback / Cashback rates — price-tag ring left of Hide archived. */
  onApplyCashback?: () => void;
};

/** Native-stack headerRight — reports, All categories, account drills. */
export function useHideArchivedAccountsStackHeader(
  analysis: StackHeaderApi,
  options?: StackHeaderOptions,
): void {
  const navigation = useNavigation();
  const hide = analysis.hideArchivedAccounts;
  const setHide = analysis.setHideArchivedAccounts;
  const onApplyCashback = options?.onApplyCashback;

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <View style={stackHeaderActionsStyle.row}>
          {onApplyCashback ? (
            <HeaderIconButton
              icon={CASHBACK_APPLY_ICON}
              accessibilityLabel="Apply cashback %"
              onPress={onApplyCashback}
            />
          ) : null}
          <HideArchivedAccountsHeaderButton
            value={hide}
            onValueChange={setHide}
          />
        </View>
      ),
    });
  }, [navigation, hide, setHide, onApplyCashback]);
}
