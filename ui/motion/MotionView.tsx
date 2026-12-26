/**
 * In-screen enter animation (mount only). Uses the fade preset.
 * Prefer wrapping a section once — not every FlatList / account cell
 * (staggered per-row fades feel laggy and re-run on remount).
 *
 * Do not wrap a flex-fill list (Search / Apply cashback %). Unstyled
 * Animated.View collapses the list to 0 height — copy Search `resultsWrap`.
 */

import { type ReactNode } from 'react';
import { type StyleProp, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';

import { fadeSceneMotion } from '@/ui/motion/presets';
import { motionStagger } from '@/ui/motion/tokens';

type MotionViewProps = {
  children: ReactNode;
  /** Stagger index for sequential reveals (capped). Prefer 0. */
  index?: number;
  style?: StyleProp<ViewStyle>;
};

export function MotionView({ children, index = 0, style }: MotionViewProps) {
  const delay = Math.min(index, motionStagger.maxItems) * motionStagger.item;
  const entering =
    delay > 0
      ? fadeSceneMotion().entering.delay(delay)
      : fadeSceneMotion().entering;

  return (
    <Animated.View entering={entering} style={style}>
      {children}
    </Animated.View>
  );
}
