/**
 * Catch-up header control — same ring as Add/Search (`HeaderIconButton`) + count badge.
 * Settings → Recurring always shows it; Home shows it only when pending &gt; 0.
 */

import { StyleSheet, Text, View } from 'react-native';

import { HeaderIconButton } from '@/ui/components/AppHeader';
import {
  colors,
  fonts,
  radii,
  settingsSectionAccents,
  space,
} from '@/ui/theme/tokens';

const accent = settingsSectionAccents.intelligence;

type RecurringCatchUpHeaderButtonProps = {
  pendingCount: number;
  onPress: () => void;
};

export function RecurringCatchUpHeaderButton({
  pendingCount,
  onPress,
}: RecurringCatchUpHeaderButtonProps) {
  return (
    <View style={styles.wrap}>
      <HeaderIconButton
        icon="albums-outline"
        accessibilityLabel={
          pendingCount > 0
            ? `Review catch-up, ${pendingCount} pending`
            : 'Review catch-up'
        }
        onPress={onPress}
      />
      {pendingCount > 0 ? (
        <View style={styles.badge} pointerEvents="none">
          <Text style={styles.badgeText}>
            {pendingCount > 99 ? '99+' : String(pendingCount)}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -2,
    right: -4,
    minWidth: 16,
    height: 16,
    paddingHorizontal: space[4],
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: accent.solid,
  },
  badgeText: {
    fontFamily: fonts.bold,
    fontSize: 10,
    color: colors.background,
  },
});
