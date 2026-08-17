import { HeaderIconButton } from '@/ui/components/AppHeader';

type Props = {
  needsAttention: boolean;
  onPress: () => void;
};

/**
 * Account types stack header — bell + "!" when reminder is on but
 * notification permission is missing.
 */
export function CardPaymentReminderHeaderButton({
  needsAttention,
  onPress,
}: Props) {
  return (
    <HeaderIconButton
      icon="notifications-outline"
      accessibilityLabel={
        needsAttention
          ? 'Card payment reminder, notification permission needed'
          : 'Card payment reminder'
      }
      onPress={onPress}
      variant={needsAttention ? 'alert' : 'default'}
      badge={needsAttention ? '!' : null}
      badgeTone="alert"
    />
  );
}
