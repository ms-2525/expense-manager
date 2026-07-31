import { forwardRef, useRef, type ComponentRef } from 'react';
import {
  Pressable,
  type GestureResponderEvent,
  type PressableProps,
} from 'react-native';

import { movementExceedsPressCancel } from '@/ui/components/pressMoveCancel';

export type AppPressableProps = PressableProps;

type PressableRef = ComponentRef<typeof Pressable>;

/**
 * Drop-in Pressable that does not fire `onPress` / `onLongPress` when the
 * finger moves more than a small threshold (any direction). Use this for every
 * tappable control so scroll/swipe never opens the item under the finger.
 *
 * Forwards all Pressable props; composes caller `onPressIn` / `onTouchMove` /
 * `onPressOut` handlers.
 */
export const AppPressable = forwardRef<PressableRef, AppPressableProps>(
  function AppPressable(
    {
      onPress,
      onLongPress,
      onPressIn,
      onPressOut,
      onTouchMove,
      ...rest
    },
    ref,
  ) {
    const origin = useRef<{ x: number; y: number } | null>(null);
    const cancelled = useRef(false);

    return (
      <Pressable
        ref={ref}
        {...rest}
        onPressIn={(e: GestureResponderEvent) => {
          origin.current = {
            x: e.nativeEvent.pageX,
            y: e.nativeEvent.pageY,
          };
          cancelled.current = false;
          onPressIn?.(e);
        }}
        onTouchMove={(e: GestureResponderEvent) => {
          const start = origin.current;
          if (start && !cancelled.current) {
            if (
              movementExceedsPressCancel(
                start.x,
                start.y,
                e.nativeEvent.pageX,
                e.nativeEvent.pageY,
              )
            ) {
              cancelled.current = true;
            }
          }
          onTouchMove?.(e);
        }}
        onPressOut={(e: GestureResponderEvent) => {
          origin.current = null;
          onPressOut?.(e);
        }}
        onPress={
          onPress
            ? (e) => {
                if (cancelled.current) return;
                onPress(e);
              }
            : undefined
        }
        onLongPress={
          onLongPress
            ? (e) => {
                if (cancelled.current) return;
                onLongPress(e);
              }
            : undefined
        }
      />
    );
  },
);
