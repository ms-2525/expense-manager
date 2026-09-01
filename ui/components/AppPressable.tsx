import { forwardRef, useRef, type ComponentRef } from 'react';
import {
  Pressable as RNPressable,
  type GestureResponderEvent,
  type PressableProps as RNPressableProps,
} from 'react-native';
/**
 * Gesture-handler Pressable for form / dialog CTAs under GestureHandlerRootView.
 * RN core Pressable often loses the touch race on Android Fabric (form footers
 * feel dead). List rows keep RN Pressable + cancel-on-move.
 */
import { Pressable as GHPressable } from 'react-native-gesture-handler';

import {
  PRESS_MOVE_CANCEL_PX,
  movementExceedsPressCancel,
} from '@/ui/components/pressMoveCancel';

export type AppPressableProps = RNPressableProps & {
  /**
   * When true (default), finger movement beyond the threshold cancels the
   * press so scroll/swipe on lists does not open the row under the finger.
   *
   * **Must be false for intentional CTAs** (Save / Cancel / Delete, form
   * footers, dialog buttons). Those use gesture-handler Pressable so taps
   * always fire under GestureHandlerRootView.
   */
  cancelOnMove?: boolean;
  /**
   * Movement threshold in px when `cancelOnMove` is true.
   * Defaults to {@link PRESS_MOVE_CANCEL_PX}.
   */
  moveCancelPx?: number;
};

/**
 * Shared props for form / dialog action pressables.
 * Apply via AppPressable, Button, FormFooter — one place to fix CTA tap fidelity.
 * Do not spread onto a Pressable that wraps TextInput (Android IME opens then closes).
 */
export const FORM_ACTION_PRESS_PROPS = {
  cancelOnMove: false,
} as const satisfies Pick<AppPressableProps, 'cancelOnMove'>;

type RNPressableRef = ComponentRef<typeof RNPressable>;

/**
 * RNGH Pressable is call-compatible with RN Pressable at runtime; typings
 * diverge on event shapes. Cast once so CTA call sites stay typed as RN.
 */
const CtaPressable = GHPressable as unknown as typeof RNPressable;

/**
 * Drop-in Pressable.
 * - CTAs (`cancelOnMove={false}`): RNGH Pressable — reliable under GH root.
 * - List rows (default): RN Pressable + move cancel for scroll/swipe.
 */
export const AppPressable = forwardRef<RNPressableRef, AppPressableProps>(
  function AppPressable(
    {
      onPress,
      onLongPress,
      onPressIn,
      onPressOut,
      onTouchMove,
      cancelOnMove = true,
      moveCancelPx = PRESS_MOVE_CANCEL_PX,
      ...rest
    },
    ref,
  ) {
    const origin = useRef<{ x: number; y: number } | null>(null);
    const cancelled = useRef(false);

    // Form / dialog CTAs — gesture-handler Pressable, no move cancel.
    if (!cancelOnMove) {
      return (
        <CtaPressable
          ref={ref}
          {...rest}
          onPress={onPress}
          onLongPress={onLongPress}
          onPressIn={onPressIn}
          onPressOut={onPressOut}
        />
      );
    }

    return (
      <RNPressable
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
                moveCancelPx,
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
