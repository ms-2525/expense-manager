import { HeaderIconButton } from '@/ui/components/AppHeader';

type Props = {
  needsAttention: boolean;
  onPress: () => void;
};

/**
 * SMS Helper stack header — purple ring + "!" when any OS permission is missing.
 */
export function SmsHelperPermissionsHeaderButton({
  needsAttention,
  onPress,
}: Props) {
  return (
    <HeaderIconButton
      icon="shield-checkmark-outline"
      accessibilityLabel={
        needsAttention
          ? 'SMS permissions, action needed'
          : 'SMS permissions'
      }
      onPress={onPress}
      variant={needsAttention ? 'alert' : 'default'}
      badge={needsAttention ? '!' : null}
      badgeTone="alert"
    />
  );
}
