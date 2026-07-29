import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

type Variant = 'primary' | 'secondary' | 'ghost' | 'success' | 'danger';

type ButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  label: string;
  variant?: Variant;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
};

/**
 * Action buttons. success/danger use a solid inner pill View so the fill
 * always paints (Pressable background alone can fail in flex footers).
 */
export function Button({
  label,
  variant = 'primary',
  loading = false,
  disabled,
  style,
  ...rest
}: ButtonProps) {
  const isDisabled = disabled || loading;

  const spinnerColor =
    variant === 'success' || variant === 'danger' || variant === 'primary'
      ? '#ffffff'
      : colors.primaryBright;

  return (
    <Pressable
      accessibilityRole="button"
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.pressable,
        isDisabled && styles.disabled,
        pressed && !isDisabled && styles.pressed,
        style,
      ]}
      {...rest}
    >
      <View
        collapsable={false}
        style={[
          styles.pill,
          variant === 'primary' && styles.pillPrimary,
          variant === 'secondary' && styles.pillSecondary,
          variant === 'ghost' && styles.pillGhost,
          variant === 'success' && styles.pillSuccess,
          variant === 'danger' && styles.pillDanger,
        ]}
      >
        {loading ? (
          <ActivityIndicator color={spinnerColor} />
        ) : (
          <Text
            style={[
              styles.label,
              variant === 'ghost' && styles.labelGhost,
              variant === 'secondary' && styles.labelSecondary,
              variant === 'primary' && styles.labelOnSolid,
              variant === 'success' && styles.labelOnSolid,
              variant === 'danger' && styles.labelOnSolid,
            ]}
          >
            {label}
          </Text>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  /** Outer hit target — layout (flex/margin) comes from parent `style`. */
  pressable: {
    minHeight: space[36],
  },
  /**
   * Inner pill surface always owns the fill/radius so background is visible
   * even when the Pressable is only a flex shell in a footer row.
   */
  pill: {
    flexGrow: 1,
    alignSelf: 'stretch',
    minHeight: space[36],
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    paddingHorizontal: space[16],
    paddingVertical: space[6],
    overflow: 'hidden',
  },
  pillPrimary: {
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: colors.primaryBright,
  },
  pillSecondary: {
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: 'rgba(28, 108, 255, 0.65)',
  },
  pillGhost: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: colors.strokeStrong,
  },
  /** Solid darker green pill — Save */
  pillSuccess: {
    backgroundColor: '#1a9e4a',
  },
  /** Solid darker red pill — Cancel */
  pillDanger: {
    backgroundColor: '#c43d4f',
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.88,
  },
  label: {
    fontSize: fontSize.body,
    fontFamily: fonts.bold,
    letterSpacing: -0.2,
  },
  labelOnSolid: {
    color: '#ffffff',
  },
  labelSecondary: {
    color: colors.textSoft,
  },
  labelGhost: {
    color: colors.textSoft,
    fontFamily: fonts.semibold,
  },
});
