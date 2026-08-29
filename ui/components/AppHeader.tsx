import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from 'expo-router';
import { type ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { AppPressable } from '@/ui/components/AppPressable';

import { APP_NAME } from '@/ui/branding';
import { MotionView } from '@/ui/motion';
import { colors, fonts, fontSize, iconSize, layout, radii, space } from '@/ui/theme/tokens';

/** Matches `Button` soft semantic press feedback app-wide. */
export const HEADER_ICON_PRESSED_OPACITY = 0.88;

/** Tab title type. */
export const appHeaderTitleType = {
  fontFamily: fonts.bold,
  fontSize: fontSize['2xl'],
  letterSpacing: -0.4,
  color: colors.textPrimary,
} as const;

export type HeaderIconVariant = 'default' | 'warning' | 'alert';
export type HeaderIconEnterMotion = 'none' | 'fade';
export type HeaderIconBadgeTone = 'count' | 'alert';

type AppHeaderProps = {
  title: string;
  /**
   * When set, shows the standard circular back ring on the left
   * (same chrome as stack `HeaderBackButton`). Used for in-tab drill-ins
   * that are not real stack screens (e.g. Analysis report → overview).
   *
   * Stack-like mode also hides the app-name eyebrow — account month / ledger
   * native headers show only back + title, not “Expense Manager”.
   */
  onBack?: () => void;
  /** a11y label for the back control — defaults to "Go back". */
  backAccessibilityLabel?: string;
  /**
   * Show `APP_NAME` eyebrow above the title.
   * Defaults to true on root tabs; false when `onBack` is set (detail chrome).
   */
  showEyebrow?: boolean;
  /**
   * Control on the **title baseline** (same line as the screen name).
   * Cards source cycle lives here. Do not put that in `right` — `right`
   * is icon rings, vertically centered against eyebrow + title.
   */
  titleRight?: ReactNode;
  /** Optional trailing actions (icon buttons). */
  right?: ReactNode;
  /**
   * Tab-root title colour — pass `tabBarAccent(routeName)` so it matches
   * that tab’s pill. Drill-ins omit this and stay `textPrimary`.
   */
  titleColor?: string;
  /** Extra style on the header row (e.g. tighter `marginBottom` on Settings). */
  style?: StyleProp<ViewStyle>;
};

/**
 * Single in-screen header — use with native `headerShown: false` on tabs.
 *
 * Root tab: app name eyebrow + screen title (stable height when switching tabs).
 * Drill-in with `onBack`: back ring + title only — matches native stack detail
 * (Home → account → month).
 */
export function AppHeader({
  title,
  onBack,
  backAccessibilityLabel = 'Go back',
  showEyebrow,
  titleRight,
  right,
  titleColor,
  style,
}: AppHeaderProps) {
  const eyebrowVisible = showEyebrow ?? onBack == null;

  return (
    <View style={[styles.row, style]}>
      {onBack ? (
        <HeaderIconButton
          icon="chevron-back"
          accessibilityLabel={backAccessibilityLabel}
          onPress={onBack}
        />
      ) : null}
      <View style={styles.textCol}>
        {eyebrowVisible ? (
          <Text style={styles.eyebrow} numberOfLines={1}>
            {APP_NAME}
          </Text>
        ) : null}
        <View style={styles.titleLine}>
          <Text
            style={[
              styles.title,
              !eyebrowVisible && styles.titleDetail,
              titleColor ? { color: titleColor } : null,
            ]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.6}
            ellipsizeMode="tail"
          >
            {title}
          </Text>
          {titleRight ? (
            <View style={styles.titleRight}>{titleRight}</View>
          ) : null}
        </View>
      </View>
      {right ? <View style={styles.actions}>{right}</View> : null}
    </View>
  );
}

type HeaderIconButtonProps = {
  icon?: keyof typeof Ionicons.glyphMap;
  /** Replaces the Ionicons glyph (MCI sticky-note — Ionicons has no pair). */
  iconElement?: ReactNode;
  accessibilityLabel: string;
  onPress: () => void;
  disabled?: boolean;
  /** Soft amber well — same tokens as `Button` variant `warning`. */
  variant?: HeaderIconVariant;
  /** Override glyph colour (e.g. muted when a feature is off). */
  iconColor?: string;
  /** Mount fade — settings gear opening the fade settings stack. */
  enterMotion?: HeaderIconEnterMotion;
  /** Corner badge (`!` or a count from `headerIconBadgeText`). */
  badge?: string | null;
  badgeTone?: HeaderIconBadgeTone;
};

const ICON_BTN_SIZE = space[40];

/**
 * Circular header action (Add / Search / Back / SMS / notes) — one ring app-wide.
 * Excel Download stays the labeled chip; do not fork another ring.
 */
export function HeaderIconButton({
  icon,
  iconElement,
  accessibilityLabel,
  onPress,
  disabled = false,
  variant = 'default',
  iconColor: iconColorProp,
  enterMotion = 'none',
  badge,
  badgeTone = 'count',
}: HeaderIconButtonProps) {
  const iconColor =
    iconColorProp ??
    (variant === 'warning'
      ? colors.btnWarningLabel
      : variant === 'alert'
        ? colors.accentPurple
        : colors.textPrimary);

  const button = (
    <AppPressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.iconBtn,
        disabled && styles.iconBtnDisabled,
        pressed && !disabled && styles.iconBtnPressed,
      ]}
      hitSlop={8}
    >
      {/* Outer ring as its own layer — borders on Pressable are easy to miss on Android. */}
      <View
        style={[
          styles.iconBtnRing,
          variant === 'warning' && styles.iconBtnRingWarning,
          variant === 'alert' && styles.iconBtnRingAlert,
        ]}
        pointerEvents="none"
      >
        {iconElement ??
          (icon ? <Ionicons name={icon} size={iconSize.header} color={iconColor} /> : null)}
      </View>
    </AppPressable>
  );

  const withMotion =
    enterMotion === 'fade' ? <MotionView>{button}</MotionView> : button;

  return (
    <View style={styles.iconBtnWrap}>
      {withMotion}
      {badge ? (
        <View
          style={[
            styles.badge,
            badgeTone === 'alert' && styles.badgeAlert,
          ]}
          pointerEvents="none"
        >
          <Text
            style={[
              styles.badgeText,
              badgeTone === 'alert' && styles.badgeTextAlert,
            ]}
          >
            {badge}
          </Text>
        </View>
      ) : null}
    </View>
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
 * `marginRight` opens the same gap as `layout.headerTitleSideGap` after the
 * title — native stack often ignores `headerLeftContainerStyle.paddingRight`.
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
    // Equal gap: back↔title and title↔trailing actions.
    gap: layout.headerTitleSideGap,
    paddingTop: space[4],
    marginBottom: space[16],
    overflow: 'visible',
  },
  textCol: {
    flex: 1,
    minWidth: 0,
    // Prevent long titles from painting over the trailing action.
    overflow: 'hidden',
  },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: layout.headerTitleSideGap,
    minWidth: 0,
  },
  titleRight: {
    flexShrink: 0,
    marginLeft: 'auto',
  },
  eyebrow: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.md,
    color: colors.textSecondary,
    marginBottom: space[4],
  },
  title: {
    flexShrink: 1,
    minWidth: 0,
    ...appHeaderTitleType,
  },
  /** Stack detail titles — match `stackHeaderScreenOptions.headerTitleStyle`. */
  titleDetail: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.xl,
    letterSpacing: 0,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
    gap: space[8],
    zIndex: 1,
  },
  backBtn: {
    /** Same gap as title→actions (`layout.headerTitleSideGap`). */
    marginRight: layout.headerTitleSideGap,
  },
  iconBtnWrap: {
    position: 'relative',
    overflow: 'visible',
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
  iconBtnRingWarning: {
    borderColor: colors.btnWarningBorder,
    backgroundColor: colors.btnWarningBg,
  },
  iconBtnRingAlert: {
    borderColor: colors.accentPurple,
    backgroundColor: colors.accentPurpleSoft,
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
    backgroundColor: colors.primary,
    borderWidth: 1.5,
    borderColor: colors.background,
  },
  badgeAlert: {
    backgroundColor: colors.accentPurple,
  },
  badgeText: {
    fontFamily: fonts.bold,
    fontSize: fontSize.xs,
    lineHeight: 12,
    color: colors.textPrimary,
  },
  badgeTextAlert: {
    color: colors.background,
  },
  iconBtnPressed: {
    opacity: HEADER_ICON_PRESSED_OPACITY,
  },
  iconBtnDisabled: {
    opacity: 0.35,
  },
});

/** Native stack `headerRight` row — shared by ledger, SMS inbox, transaction detail. */
export const stackHeaderActionsStyle = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    /** Native-stack ignores container padding; margin on the actions view is reliable. */
    marginLeft: layout.headerTitleSideGap,
  },
});
