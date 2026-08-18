import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import {
  AppPressable,
  FORM_ACTION_PRESS_PROPS,
} from '@/ui/components/AppPressable';

import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

/**
 * Primary CTA height for soft semantic actions (Cancel / Save / Delete, etc.).
 * Form field wells stay at `space[52]`; buttons are slightly shorter.
 */
export const BUTTON_HEIGHT = 48;
export const COMPACT_BUTTON_HEIGHT = BUTTON_HEIGHT / 2;

type Variant =
  | 'primary'
  | 'secondary'
  | 'ghost'
  | 'light'
  | 'success'
  | 'warning'
  | 'danger';

type ButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  label: string;
  variant?: Variant;
  loading?: boolean;
  /** Half-height CTA (24px) for dense inline rows e.g. SMS inbox footer. */
  compact?: boolean;
  /**
   * Solid fill + white bold label (same chrome as `primary`).
   * Popup confirms use this: green go-forward, red destructive.
   */
  filled?: boolean;
  /** Width / margin only. Height is set by `compact` or default. */
  style?: StyleProp<ViewStyle>;
};

/**
 * Action button.
 *
 * Important (Android): never size the colored pill with `flex: 1` inside
 * Pressable — Yoga often collapses that to text height (~20px), which looks
 * like a “tiny” button. Both shells get an explicit pixel height.
 *
 * Variants (PRD §28.4): success = save; warning = cancel; danger = delete.
 * `light` = white label (e.g. Today on date picker). Soft tint + colored
 * label (not neon solid fills) so footer rows stay calm on the dark navy canvas.
 */
export function Button({
  label,
  variant = 'primary',
  loading = false,
  disabled,
  compact = false,
  filled = false,
  style,
  ...rest
}: ButtonProps) {
  const isDisabled = disabled || loading;
  const isFilledDanger = filled && variant === 'danger';
  const isFilledSuccess = filled && variant === 'success';
  const isFilledSemantic = isFilledDanger || isFilledSuccess;

  const spinnerColor =
    isFilledSemantic
      ? '#ffffff'
      : variant === 'success'
        ? colors.btnSuccessLabel
        : variant === 'danger'
          ? colors.btnDangerLabel
          : variant === 'warning'
            ? colors.btnWarningLabel
            : variant === 'light' || variant === 'primary'
              ? '#ffffff'
              : colors.primaryBright;

  const isSoftSemantic =
    !isFilledSemantic &&
    (variant === 'success' ||
      variant === 'warning' ||
      variant === 'danger' ||
      variant === 'light');

  return (
    <AppPressable
      {...rest}
      // Force after rest — CTAs never cancel on slight finger drift.
      {...FORM_ACTION_PRESS_PROPS}
      accessibilityRole="button"
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.pressable,
        isDisabled && styles.disabled,
        pressed && !isDisabled && styles.pressed,
        // Parent may set width (flex:1) / margin — applied next.
        style,
        compact ? styles.heightLockCompact : styles.heightLock,
      ]}
    >
      {/*
        Non-interactive pill so Pressable owns the full hit target.
        Masters (MasterEditorModal) + WarningDialog use this path.
      */}
      <View
        collapsable={false}
        pointerEvents="none"
        style={[
          styles.pill,
          compact && styles.pillCompact,
          variant === 'primary' && styles.pillPrimary,
          variant === 'secondary' && styles.pillSecondary,
          variant === 'ghost' && styles.pillGhost,
          variant === 'light' && styles.pillLight,
          variant === 'success' &&
            (isFilledSuccess ? styles.pillSuccessFilled : styles.pillSuccess),
          variant === 'warning' && styles.pillWarning,
          variant === 'danger' &&
            (isFilledDanger ? styles.pillDangerFilled : styles.pillDanger),
        ]}
      >
        {loading ? (
          <ActivityIndicator color={spinnerColor} />
        ) : (
          <Text
            style={[
              styles.label,
              compact && styles.labelCompact,
              variant === 'ghost' && styles.labelGhost,
              variant === 'secondary' && styles.labelSecondary,
              variant === 'primary' && styles.labelOnSolid,
              variant === 'light' && styles.labelLight,
              variant === 'success' &&
                (isFilledSuccess ? styles.labelOnSolid : styles.labelSuccess),
              variant === 'warning' && styles.labelWarning,
              variant === 'danger' &&
                (isFilledDanger ? styles.labelOnSolid : styles.labelDanger),
              isSoftSemantic && styles.labelSemantic,
            ]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.75}
          >
            {label}
          </Text>
        )}
      </View>
    </AppPressable>
  );
}

const styles = StyleSheet.create({
  pressable: {
    overflow: 'hidden',
    borderRadius: radii.pill,
  },
  heightLock: {
    height: BUTTON_HEIGHT,
    minHeight: BUTTON_HEIGHT,
    maxHeight: BUTTON_HEIGHT,
  },
  heightLockCompact: {
    height: COMPACT_BUTTON_HEIGHT,
    minHeight: COMPACT_BUTTON_HEIGHT,
    maxHeight: COMPACT_BUTTON_HEIGHT,
  },
  /** Explicit height — do not use flex:1 here (collapses on Android Pressable). */
  pill: {
    height: BUTTON_HEIGHT,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    paddingHorizontal: space[16],
    overflow: 'hidden',
  },
  pillCompact: {
    height: COMPACT_BUTTON_HEIGHT,
    paddingHorizontal: space[10],
    borderWidth: 1,
  },
  pillPrimary: {
    backgroundColor: colors.primary,
    borderWidth: 1.5,
    borderColor: colors.primaryBright,
  },
  pillSecondary: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: 'rgba(28, 108, 255, 0.45)',
  },
  pillGhost: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: colors.strokeStrong,
  },
  /** White / light action (e.g. Today on date sheet). */
  pillLight: {
    backgroundColor: 'rgba(255, 255, 255, 0.10)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.55)',
  },
  /** Save — muted green well + soft label (not neon solid). */
  pillSuccess: {
    backgroundColor: colors.btnSuccessBg,
    borderWidth: 1.5,
    borderColor: colors.btnSuccessBorder,
  },
  /** Constructive popup confirm — solid fill + white label, same chrome as primary. */
  pillSuccessFilled: {
    backgroundColor: colors.accentGreen,
    borderWidth: 1.5,
    borderColor: colors.accentGreen,
  },
  /** Cancel — muted amber well. */
  pillWarning: {
    backgroundColor: colors.btnWarningBg,
    borderWidth: 1.5,
    borderColor: colors.btnWarningBorder,
  },
  /** Delete — muted rose well. */
  pillDanger: {
    backgroundColor: colors.btnDangerBg,
    borderWidth: 1.5,
    borderColor: colors.btnDangerBorder,
  },
  /** Discard — solid fill + white label, same chrome as primary. */
  pillDangerFilled: {
    backgroundColor: colors.accentRed,
    borderWidth: 1.5,
    borderColor: colors.accentRed,
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.88,
  },
  label: {
    fontSize: fontSize.lg,
    fontFamily: fonts.bold,
    letterSpacing: -0.2,
    color: colors.textPrimary,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  labelCompact: {
    fontSize: fontSize.sm,
    letterSpacing: 0,
  },
  labelSemantic: {
    fontFamily: fonts.semibold,
  },
  labelOnSolid: {
    color: '#ffffff',
  },
  labelLight: {
    color: '#ffffff',
  },
  labelSuccess: {
    color: colors.btnSuccessLabel,
  },
  labelWarning: {
    color: colors.btnWarningLabel,
  },
  labelDanger: {
    color: colors.btnDangerLabel,
  },
  labelSecondary: {
    color: colors.textSoft,
  },
  labelGhost: {
    color: colors.textSoft,
    fontFamily: fonts.semibold,
  },
});
