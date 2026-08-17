/**
 * Catch-up header control — HeaderIconButton + count badge.
 * Settings → Recurring always shows it; Home shows it only when pending &gt; 0.
 */

import { HeaderIconButton } from '@/ui/components/AppHeader';
import { headerIconBadgeText } from '@/ui/components/headerIconBadge';

type RecurringCatchUpHeaderButtonProps = {
  pendingCount: number;
  onPress: () => void;
};

export function RecurringCatchUpHeaderButton({
  pendingCount,
  onPress,
}: RecurringCatchUpHeaderButtonProps) {
  return (
    <HeaderIconButton
      icon="albums-outline"
      accessibilityLabel={
        pendingCount > 0
          ? `Review catch-up, ${pendingCount} pending`
          : 'Review catch-up'
      }
      onPress={onPress}
      badge={headerIconBadgeText(pendingCount) || null}
    />
  );
}
