/**
 * SMS Helper stack header — parsing / live-notification toggles.
 * Grey icon only when SMS parsing is Off.
 */

import { HeaderIconButton } from '@/ui/components/AppHeader';
import { colors } from '@/ui/theme/tokens';

type Props = {
  parsingEnabled: boolean;
  onPress: () => void;
};

export function SmsHelperFeatureHeaderButton({
  parsingEnabled,
  onPress,
}: Props) {
  return (
    <HeaderIconButton
      icon="toggle-outline"
      accessibilityLabel="SMS parsing and live notifications"
      onPress={onPress}
      iconColor={parsingEnabled ? colors.textPrimary : colors.textMuted}
    />
  );
}
