import { HeaderIconButton } from '@/ui/components/AppHeader';
import { headerIconBadgeText } from '@/ui/components/headerIconBadge';
import { useSms } from '@/ui/sms/SmsProvider';

type SmsHeaderIconButtonProps = {
  accessibilityLabel: string;
  onPress: () => void;
  /** When set, pending count is scoped to that account inbox. */
  accountId?: string;
};

/**
 * SMS inbox entry — HeaderIconButton + badge (`!` if permission missing).
 */
export function SmsHeaderIconButton({
  accessibilityLabel,
  onPress,
  accountId,
}: SmsHeaderIconButtonProps) {
  const { featureAvailable, permissionStatus, pendingCount } = useSms();
  const needsPermission =
    featureAvailable &&
    permissionStatus !== 'granted' &&
    permissionStatus !== 'unknown';
  const count =
    !needsPermission && permissionStatus === 'granted'
      ? pendingCount(accountId)
      : 0;
  const attention = needsPermission || count > 0;

  return (
    <HeaderIconButton
      icon="chatbubble-ellipses-outline"
      accessibilityLabel={
        needsPermission
          ? `${accessibilityLabel}, SMS permission required`
          : count > 0
            ? `${accessibilityLabel}, ${count} pending`
            : accessibilityLabel
      }
      onPress={onPress}
      variant={attention ? 'alert' : 'default'}
      badge={
        needsPermission
          ? '!'
          : count > 0
            ? headerIconBadgeText(count, 9)
            : null
      }
      badgeTone={needsPermission ? 'alert' : 'count'}
    />
  );
}
