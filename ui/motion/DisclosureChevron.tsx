/**
 * Shared disclosure chevron: one forward glyph rotates 90° over the fade
 * clock instead of swapping glyphs in one frame.
 */

import { Ionicons } from '@expo/vector-icons';
import { useEffect } from 'react';
import { type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { motionDuration, motionEasing } from '@/ui/motion/tokens';
import { iconSize } from '@/ui/theme/tokens';

type DisclosureChevronProps = {
  open: boolean;
  size?: number;
  color: string;
  style?: StyleProp<ViewStyle>;
};

export function DisclosureChevron({
  open,
  size = iconSize.chevron,
  color,
  style,
}: DisclosureChevronProps) {
  const reducedMotion = useReducedMotion();
  const rotation = useSharedValue(open ? 90 : 0);

  useEffect(() => {
    const target = open ? 90 : 0;
    if (reducedMotion) {
      rotation.value = target;
      return;
    }
    rotation.value = withTiming(target, {
      duration: motionDuration.fade,
      easing: motionEasing.standard,
    });
  }, [open, reducedMotion, rotation]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  return (
    <Animated.View style={[style, animatedStyle]}>
      <Ionicons name="chevron-forward" size={size} color={color} />
    </Animated.View>
  );
}
