import { Ionicons } from '@expo/vector-icons';
import { type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

type AppHeaderProps = {
  /** Small label above the title (e.g. “Your money”). */
  eyebrow?: string;
  title: string;
  /** Optional trailing actions (icon buttons). */
  right?: ReactNode;
};

/** Single in-screen header — use with native `headerShown: false` on tabs. */
export function AppHeader({ eyebrow, title, right }: AppHeaderProps) {
  return (
    <View style={styles.row}>
      <View style={styles.textCol}>
        {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
      </View>
      {right ? <View style={styles.actions}>{right}</View> : null}
    </View>
  );
}

type HeaderIconButtonProps = {
  icon: keyof typeof Ionicons.glyphMap;
  accessibilityLabel: string;
  onPress: () => void;
};

export function HeaderIconButton({
  icon,
  accessibilityLabel,
  onPress,
}: HeaderIconButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [styles.iconBtn, pressed && styles.iconBtnPressed]}
      hitSlop={8}
    >
      <Ionicons name={icon} size={20} color={colors.textSoft} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: space[12],
    paddingTop: space[4],
    marginBottom: space[16],
  },
  textCol: {
    flex: 1,
    minWidth: 0,
  },
  eyebrow: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.md,
    color: colors.textSecondary,
    marginBottom: space[4],
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: fontSize['2xl'],
    letterSpacing: -0.4,
    color: colors.textPrimary,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    paddingTop: space[2],
  },
  iconBtn: {
    width: space[40],
    height: space[40],
    borderRadius: radii.sm,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnPressed: {
    opacity: 0.85,
    backgroundColor: colors.surfaceHighlight,
  },
});
