import { router, type Href } from 'expo-router';
import { memo } from 'react';
import { View } from 'react-native';

import {
  HeaderIconButton,
  stackHeaderActionsStyle,
} from '@/ui/components/AppHeader';
import { pushSettingsScreen } from '@/ui/navigation/settingsNavigation';

type SmsInboxHeaderActionsProps = {
  pending: number;
  onCancelAll: () => void;
  onRefresh: () => void;
  refreshDisabled?: boolean;
  router: typeof router;
};

/** Memoized stack header actions — ↻ opens Soft/Hard chooser dialog. */
export const SmsInboxHeaderActions = memo(function SmsInboxHeaderActions({
  pending,
  onCancelAll,
  onRefresh,
  refreshDisabled = false,
  router,
}: SmsInboxHeaderActionsProps) {
  return (
    <View style={stackHeaderActionsStyle.row}>
      <HeaderIconButton
        variant="warning"
        icon="close-circle-outline"
        accessibilityLabel="Cancel all SMS candidates"
        disabled={pending === 0}
        onPress={onCancelAll}
      />
      <HeaderIconButton
        enterMotion="fade"
        icon="settings-outline"
        accessibilityLabel="SMS Helper settings"
        onPress={() =>
          pushSettingsScreen(router, '/settings/sms-helper' as Href)
        }
      />
      <HeaderIconButton
        icon="refresh-outline"
        accessibilityLabel="Refresh SMS list. Choose Soft or Hard refresh."
        disabled={refreshDisabled}
        onPress={onRefresh}
      />
    </View>
  );
});
