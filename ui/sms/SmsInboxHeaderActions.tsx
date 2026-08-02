import { router, type Href } from 'expo-router';
import { memo } from 'react';
import { View } from 'react-native';

import {
  HeaderIconButton,
  stackHeaderActionsStyle,
} from '@/ui/components/AppHeader';
import { pushSettingsScreen } from '@/ui/navigation/settingsNavigation';
import { smsFullRescanAccessibilityLabel } from '@/ui/sms/smsRescanCopy';

type SmsInboxHeaderActionsProps = {
  pending: number;
  onCancelAll: () => void;
  onRefresh: () => void;
  router: typeof router;
};

/** Memoized stack header actions — stable across subtitle updates. */
export const SmsInboxHeaderActions = memo(function SmsInboxHeaderActions({
  pending,
  onCancelAll,
  onRefresh,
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
        accessibilityLabel={smsFullRescanAccessibilityLabel}
        onPress={onRefresh}
      />
    </View>
  );
});
