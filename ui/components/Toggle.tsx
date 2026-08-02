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

/** Inner track box (inside the 1px border). */
const INNER_W = TRACK_W - TRACK_BORDER * 2;
const INNER_H = TRACK_H - TRACK_BORDER * 2;
const THUMB_INSET_V = (INNER_H - THUMB) / 2;
const H_PAD = 3;
const TRAVEL = INNER_W - THUMB - H_PAD * 2;

const SPRING = {
  damping: 22,
  stiffness: 340,
  mass: 0.5,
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

function CheckGlyph({ color }: { color: string }) {
  return (
    <View style={glyphStyles.checkWrap}>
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
      shadowOpacity: interpolate(p, [0, 1], [0, 0.38]),
      shadowRadius: interpolate(p, [0, 1], [0, 9]),
      elevation: interpolate(p, [0, 1], [0, 4]),
    };
  });

  const trackHighlightStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 1], [0, 0.14]),
  }));

  const thumbStyle = useAnimatedStyle(() => {
    const p = progress.value;
    const scale = interpolate(p, [0, 0.5, 1], [1, 1.06, 1], 'clamp');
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
      shadowOpacity: interpolate(p, [0, 1], [0.18, 0.3]),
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
            style={[styles.glyphLayer, styles.glyphLayerOverlay, onIconStyle]}
          >
            <CheckGlyph color={colors.switchGlyphOn} />
          </Animated.View>
        </Animated.View>
      </Animated.View>
    </AppPressable>
  );
}

const glyphStyles = StyleSheet.create({
  minus: {
    width: 10,
    height: 2,
    borderRadius: 1,
  },
  checkWrap: {
    width: THUMB,
    height: THUMB,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkArm: {
    width: 5,
    height: 9,
    marginTop: -1,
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
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 1 },
  },
  trackHighlight: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: TRACK_H / 2,
    backgroundColor: '#ffffff',
  },
  thumb: {
    position: 'absolute',
    top: THUMB_INSET_V,
    left: 0,
    width: THUMB,
    height: THUMB,
    borderRadius: THUMB / 2,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowRadius: 2,
    elevation: 2,
  },
  glyphLayer: {
    alignItems: 'center',
    justifyContent: 'center',
    width: THUMB,
    height: THUMB,
  },
  glyphLayerOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  disabled: {
    opacity: 0.42,
  },
});
