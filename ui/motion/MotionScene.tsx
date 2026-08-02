import { type ReactNode } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';

import {
  fadeSceneMotion,
  pushSceneMotion,
  type PushDirection,
} from '@/ui/motion/presets';

export type MotionSceneVariant = 'fade' | 'push';

type MotionSceneProps = {
  /** Changes remount the scene and run enter/exit. */
  sceneKey: string;
  /**
   * `fade` — same stack screen, swap content.
   * `push` — in-screen horizontal (prefer real stack routes when possible).
   */
  variant?: MotionSceneVariant;
  /** Only used when variant is `push`. */
  direction?: PushDirection;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

export function MotionScene({
  sceneKey,
  variant = 'fade',
  direction = 'forward',
  children,
  style,
}: MotionSceneProps) {
  const { entering, exiting } =
    variant === 'push'
      ? pushSceneMotion(direction)
      : fadeSceneMotion();

  return (
    <Animated.View
      key={sceneKey}
      entering={entering}
      exiting={exiting}
      style={[styles.scene, style]}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  scene: {
    flex: 1,
  },
});
