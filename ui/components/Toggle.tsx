import { useEffect } from 'react';
import {StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { AppPressable } from '@/ui/components/AppPressable';

import { colors } from '@/ui/theme/tokens';

/** ~15% smaller than default iOS-ish switch proportions */
const TRACK_W = 44;
const TRACK_H = 27;
const THUMB = 22;
const PAD = 2.5;
const TRAVEL = TRACK_W - THUMB - PAD * 2;

const SPRING = {
  damping: 18,
  stiffness: 240,
  mass: 0.7,
} as const;

type ToggleProps = {
  value: boolean;
  onValueChange: (next: boolean) => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

/**
 * Animated on/off control. Thumb slides and track/thumb colors blend
 * with a spring so on and off read as distinct states.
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

  const trackStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      progress.value,
      [0, 1],
      [colors.switchTrackOff, colors.switchTrackOn],
    ),
  }));

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: PAD + progress.value * TRAVEL }],
    backgroundColor: interpolateColor(
      progress.value,
      [0, 1],
      [colors.switchThumbOff, colors.switchThumbOn],
    ),
  }));

  return (
    <AppPressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      hitSlop={8}
      onPress={() => {
        if (!disabled) onValueChange(!value);
      }}
      style={[disabled && styles.disabled, style]}
    >
      <Animated.View style={[styles.track, trackStyle]}>
        <Animated.View style={[styles.thumb, thumbStyle]} />
      </Animated.View>
    </AppPressable>
  );
}

const styles = StyleSheet.create({
  track: {
    width: TRACK_W,
    height: TRACK_H,
    borderRadius: TRACK_H / 2,
    justifyContent: 'center',
  },
  thumb: {
    position: 'absolute',
    top: PAD,
    left: 0,
    width: THUMB,
    height: THUMB,
    borderRadius: THUMB / 2,
    // Soft lift so the knob reads above the track
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.28,
    shadowRadius: 2,
    elevation: 2,
  },
  disabled: {
    opacity: 0.45,
  },
});
