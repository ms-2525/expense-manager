import { useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { AppPressable } from '@/ui/components/AppPressable';

import { colors } from '@/ui/theme/tokens';

/** Icon-thumb switch — 50×30 track, 24px thumb with − / ✓ glyphs. */
const TRACK_W = 50;
const TRACK_H = 30;
const TRACK_BORDER = 1;
const THUMB = 24;
const THUMB_BORDER = 1;
/** Thumb face inside the 1px border — glyph math uses this, not THUMB. */
const FACE = THUMB - THUMB_BORDER * 2;

const MINUS_W = 9;
const MINUS_H = 2;
const CHECK_SLOT = 12;

/** Inner track box (inside the 1px border). */
const INNER_W = TRACK_W - TRACK_BORDER * 2;
const INNER_H = TRACK_H - TRACK_BORDER * 2;
const THUMB_INSET_V = (INNER_H - THUMB) / 2;
const H_PAD = 3;
const TRAVEL = INNER_W - THUMB - H_PAD * 2;

/** Tight spring — finishes fast, tiny overshoot only (PRD: spring toggle). */
const SPRING = {
  damping: 28,
  stiffness: 420,
  mass: 0.4,
  overshootClamping: false,
} as const;

type ToggleProps = {
  value: boolean;
  onValueChange: (next: boolean) => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** Centered bar — avoids Ionicons misalignment inside small circles on Android. */
function MinusGlyph({ color }: { color: string }) {
  return <View style={[glyphStyles.minus, { backgroundColor: color }]} />;
}

/** Border L rotated 45° — slot is pixel-centered on the thumb face. */
function CheckGlyph({ color }: { color: string }) {
  return (
    <View style={glyphStyles.checkSlot}>
      <View style={[glyphStyles.checkArm, { borderColor: color }]} />
    </View>
  );
}

/**
 * Animated on/off control. Light thumb when off (readable on dark track);
 * custom − / ✓ glyphs centered in the knob.
 */
export function Toggle({
  value,
  onValueChange,
  disabled = false,
  style,
}: ToggleProps) {
  const progress = useSharedValue(value ? 1 : 0);

  useEffect(() => {
    progress.value = withSpring(value ? 1 : 0, SPRING);
  }, [value, progress]);

  const trackStyle = useAnimatedStyle(() => {
    const p = progress.value;
    return {
      backgroundColor: interpolateColor(
        p,
        [0, 1],
        [colors.switchTrackOff, colors.switchTrackOn],
      ),
      borderColor: interpolateColor(
        p,
        [0, 1],
        [colors.switchTrackBorderOff, colors.switchTrackBorderOn],
      ),
      // Do not animate elevation/shadowRadius — Android elevation is discrete
      // and causes frame drops mid-spring.
    };
  });

  const trackHighlightStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 1], [0, 0.14]),
  }));

  const thumbStyle = useAnimatedStyle(() => {
    const p = progress.value;
    // Subtle scale only — avoid large bounce that reads as jank on 60Hz panels.
    const scale = interpolate(p, [0, 0.5, 1], [1, 1.04, 1], 'clamp');
    return {
      transform: [{ translateX: H_PAD + p * TRAVEL }, { scale }],
      backgroundColor: interpolateColor(
        p,
        [0, 1],
        [colors.switchThumbOff, colors.switchThumbOn],
      ),
      borderColor: interpolateColor(
        p,
        [0, 1],
        [colors.switchThumbBorderOff, colors.switchThumbBorderOn],
      ),
    };
  });

  const offIconStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.4], [1, 0], 'clamp'),
  }));

  const onIconStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0.6, 1], [0, 1], 'clamp'),
  }));

  return (
    <AppPressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      hitSlop={10}
      onPress={() => {
        if (!disabled) onValueChange(!value);
      }}
      style={[styles.pressable, disabled && styles.disabled, style]}
    >
      <Animated.View style={[styles.track, trackStyle]}>
        <Animated.View
          pointerEvents="none"
          style={[styles.trackHighlight, trackHighlightStyle]}
        />
        <Animated.View style={[styles.thumb, thumbStyle]}>
          <Animated.View
            pointerEvents="none"
            style={[styles.glyphLayer, offIconStyle]}
          >
            <MinusGlyph color={colors.switchGlyphOff} />
          </Animated.View>
          <Animated.View
            pointerEvents="none"
            style={[styles.glyphLayer, onIconStyle]}
          >
            <CheckGlyph color={colors.switchGlyphOn} />
          </Animated.View>
        </Animated.View>
      </Animated.View>
    </AppPressable>
  );
}

const glyphStyles = StyleSheet.create({
  /**
   * Explicit left/top — do not rely on flex centering inside Reanimated
   * absolute layers (Android often collapses height → glyph sticks to top).
   */
  minus: {
    position: 'absolute',
    width: MINUS_W,
    height: MINUS_H,
    left: (FACE - MINUS_W) / 2,
    top: (FACE - MINUS_H) / 2,
    borderRadius: 1,
  },
  checkSlot: {
    position: 'absolute',
    width: CHECK_SLOT,
    height: CHECK_SLOT,
    left: (FACE - CHECK_SLOT) / 2,
    top: (FACE - CHECK_SLOT) / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  /** Bottom+right borders → ✓ after 45°. No vertical nudge — slot is centered. */
  checkArm: {
    width: 5,
    height: 9,
    borderBottomWidth: 2.5,
    borderRightWidth: 2.5,
    transform: [{ rotate: '45deg' }],
  },
});

const styles = StyleSheet.create({
  pressable: {
    alignSelf: 'flex-start',
  },
  track: {
    width: TRACK_W,
    height: TRACK_H,
    borderRadius: TRACK_H / 2,
    borderWidth: TRACK_BORDER,
    // Static shadow only (animated elevation is choppy on Android).
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.22,
    shadowRadius: 4,
    elevation: 2,
  },
  trackHighlight: {
    ...StyleSheet.absoluteFill,
    borderRadius: TRACK_H / 2,
    backgroundColor: colors.switchThumbOn,
  },
  thumb: {
    position: 'absolute',
    top: THUMB_INSET_V,
    left: 0,
    width: THUMB,
    height: THUMB,
    borderRadius: THUMB / 2,
    borderWidth: THUMB_BORDER,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.22,
    shadowRadius: 2,
    elevation: 2,
  },
  /**
   * Explicit FACE size — absoluteFill alone does not always give Reanimated
   * a vertical layout box, which left the − stuck at the top of the thumb.
   */
  glyphLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: FACE,
    height: FACE,
  },
  disabled: {
    opacity: 0.42,
  },
});
