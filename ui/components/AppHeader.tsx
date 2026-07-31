import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from 'expo-router';
import { type ReactNode } from 'react';
import {StyleSheet, Text, View } from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';

import { APP_NAME } from '@/ui/branding';
import { colors, fonts, fontSize, layout, space } from '@/ui/theme/tokens';

type AppHeaderProps = {
  title: string;
  /** Optional trailing actions (icon buttons). */
  right?: ReactNode;
};

/**
 * Single in-screen header — use with native `headerShown: false` on tabs.
 * Always shows the app name (eyebrow) + screen title so every tab starts at
 * the same vertical position when switching.
 */
export function AppHeader({ title, right }: AppHeaderProps) {
  return (
    <View style={styles.row}>
      <View style={styles.textCol}>
        <Text style={styles.eyebrow} numberOfLines={1}>
          {APP_NAME}
        </Text>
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

const ICON_BTN_SIZE = space[40];

/**
 * Circular header action (Add / Search / Back) — one ring style app-wide.
 */
export function HeaderIconButton({
  icon,
  accessibilityLabel,
  onPress,
}: HeaderIconButtonProps) {
  return (
    <AppPressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [styles.iconBtn, pressed && styles.iconBtnPressed]}
      hitSlop={8}
    >
      {/* Outer ring as its own layer — borders on Pressable are easy to miss on Android. */}
      <View style={styles.iconBtnRing} pointerEvents="none">
        <Ionicons name={icon} size={22} color={colors.textPrimary} />
      </View>
    </AppPressable>
  );
}

type HeaderBackButtonProps = {
  /** Defaults to navigation.goBack(). */
  onPress?: () => void;
  accessibilityLabel?: string;
};

/**
 * Stack back control — same chrome as Search / Add (`HeaderIconButton`).
 * Wired as the default `headerLeft` in `stackHeaderScreenOptions`.
 * `marginRight` (not container padding) opens space before the title — native
 * stack often ignores `headerLeftContainerStyle.paddingRight`.
 */
export function HeaderBackButton({
  onPress,
  accessibilityLabel = 'Go back',
}: HeaderBackButtonProps) {
  const navigation = useNavigation();
  return (
    <View style={styles.backBtn}>
      <HeaderIconButton
        icon="chevron-back"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress ?? (() => navigation.goBack())}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[12],
    paddingTop: space[4],
    marginBottom: space[16],
    overflow: 'visible',
  },
  textCol: {
    flex: 1,
    minWidth: 0,
    // Prevent long titles from painting over the trailing action.
    overflow: 'hidden',
    marginRight: space[4],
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
    flexShrink: 0,
    gap: space[8],
    zIndex: 1,
  },
  backBtn: {
    /** Gap between back ring and header title (icon + label). */
    marginRight: layout.screenHorizontalPadding,
  },
  iconBtn: {
    width: ICON_BTN_SIZE,
    height: ICON_BTN_SIZE,
    borderRadius: ICON_BTN_SIZE / 2,
    overflow: 'visible',
  },
  iconBtnRing: {
    width: ICON_BTN_SIZE,
    height: ICON_BTN_SIZE,
    borderRadius: ICON_BTN_SIZE / 2,
    borderWidth: 1,
    // Soft navy-grey ring — lighter than textSoft, not pure white.
    borderColor: colors.textMuted,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnPressed: {
    opacity: 0.75,
  },
});
