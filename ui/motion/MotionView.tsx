/**
 * In-screen enter animation (mount only). Uses the fade preset.
 * Prefer wrapping a section once — not every FlatList / account cell
 * (staggered per-row fades feel laggy and re-run on remount).
 */

import { type ReactNode } from 'react';
import Animated, { FadeIn } from 'react-native-reanimated';

import { motionDuration, motionEasing, motionStagger } from '@/ui/motion/tokens';

type MotionViewProps = {
  children: ReactNode;
  /** Stagger index for sequential reveals (capped). Prefer 0. */
  index?: number;
};

export function MotionView({ children, index = 0 }: MotionViewProps) {
  const delay = Math.min(index, motionStagger.maxItems) * motionStagger.item;

  return (
    <Animated.View
      entering={FadeIn.duration(motionDuration.fade)
        .delay(delay)
        .easing(motionEasing.enter)}
    >
      {children}
    </Animated.View>
  );
}
