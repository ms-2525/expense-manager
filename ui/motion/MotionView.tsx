/**
 * In-screen enter animation (mount only). Uses the fade preset.
 * For list rows prefer wrapping sections, not every FlatList cell.
 */

import { type ReactNode } from 'react';
import Animated, { FadeIn } from 'react-native-reanimated';

import { motionDuration, motionStagger } from '@/ui/motion/tokens';

type MotionViewProps = {
  children: ReactNode;
  /** Stagger index for sequential reveals (capped). */
  index?: number;
};

export function MotionView({ children, index = 0 }: MotionViewProps) {
  const delay = Math.min(index, motionStagger.maxItems) * motionStagger.item;

  return (
    <Animated.View entering={FadeIn.duration(motionDuration.fade).delay(delay)}>
      {children}
    </Animated.View>
  );
}
