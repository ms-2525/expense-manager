import { forwardRef, useRef, type ComponentRef } from 'react';
import {
  Pressable,
  type GestureResponderEvent,
  type PressableProps,
} from 'react-native';

import {
  PRESS_MOVE_CANCEL_PX,
  movementExceedsPressCancel,
} from '@/ui/components/pressMoveCancel';

export type AppPressableProps = PressableProps & {
  /**
   * When true (default), finger movement beyond the threshold cancels the
   * press so scroll/swipe on lists does not open the row under the finger.
   *
   * **Must be false for intentional CTAs** (Save / Cancel / Delete, form
   * footers, dialog buttons). A 10–16px wiggle is normal on a real thumb;
   * cancel-on-move makes those buttons feel dead until a “perfect” tap lands.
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
 */
export const FORM_ACTION_PRESS_PROPS = {
  cancelOnMove: false,
} as const satisfies Pick<AppPressableProps, 'cancelOnMove'>;

type PressableRef = ComponentRef<typeof Pressable>;

/**
 * Drop-in Pressable. Optionally cancels `onPress` / `onLongPress` when the
 * finger moves more than a small threshold (list rows / scroll contexts).
 *
 * Form CTAs must pass `cancelOnMove={false}` (or spread
 * {@link FORM_ACTION_PRESS_PROPS}) so deliberate taps always fire.
 */
export const AppPressable = forwardRef<PressableRef, AppPressableProps>(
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

    if (!cancelOnMove) {
      return (
        <Pressable
          ref={ref}
          {...rest}
          onPress={onPress}
          onLongPress={onLongPress}
          onPressIn={onPressIn}
          onPressOut={onPressOut}
          onTouchMove={onTouchMove}
        />
      );
    }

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
