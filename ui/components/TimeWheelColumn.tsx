/**
 * One TimeField column: fling + snap, looping hours/minutes.
 * Gesture wheel (not a nested ScrollView) so the overlay sheet cannot steal the swipe.
 */

import { memo, useCallback, useEffect, useMemo, useRef } from 'react';
import { Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withDecay,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import {
  pickerSheetStyles,
  TIME_WHEEL_ROW,
  TIME_WHEEL_VISIBLE_ROWS,
} from '@/ui/components/pickerSheetStyles';
import {
  clampWheelVelocity,
  indexFromWheelOffset,
  itemTranslateY,
  offsetForWheelIndex,
  shouldLoopTimeWheel,
  snapWheelOffset,
  TIME_WHEEL_DECELERATION,
  TIME_WHEEL_HIDE_AFTER_ROWS,
  wrapIndex,
} from '@/ui/components/timeWheel';
import { motionDuration, motionEasing } from '@/ui/motion/tokens';

const WHEEL_PAD =
  TIME_WHEEL_ROW * Math.floor(TIME_WHEEL_VISIBLE_ROWS / 2);
const SNAP = {
  duration: motionDuration.fade,
  easing: motionEasing.standard,
} as const;

export type TimeWheelColumnProps = {
  data: number[];
  selected: number;
  onSelect: (n: number) => void;
  format: (n: number) => string;
  label: string;
  narrow?: boolean;
  accentSoft: string;
};

export const TimeWheelColumn = memo(function TimeWheelColumn({
  data,
  selected,
  onSelect,
  format,
  label,
  narrow = false,
  accentSoft,
}: TimeWheelColumnProps) {
  const itemCount = data.length;
  const loop = shouldLoopTimeWheel(itemCount);
  const selectedIndex = Math.max(0, data.indexOf(selected));
  const scrollY = useSharedValue(selectedIndex * TIME_WHEEL_ROW);
  const startY = useSharedValue(selectedIndex * TIME_WHEEL_ROW);
  const isDragging = useSharedValue(false);
  const lastEmittedRef = useRef(selected);

  const emitIndex = useCallback(
    (index: number) => {
      const next = data[index];
      if (next === undefined || next === lastEmittedRef.current) return;
      lastEmittedRef.current = next;
      onSelect(next);
    },
    [data, onSelect],
  );

  useEffect(() => {
    lastEmittedRef.current = selected;
  }, [selected]);

  useEffect(() => {
    const target = data.indexOf(selected);
    if (target < 0 || isDragging.value) return;
    if (
      indexFromWheelOffset(scrollY.value, itemCount, TIME_WHEEL_ROW) === target
    ) {
      return;
    }
    // Instant — animating here would emit every in-between hour while typing.
    scrollY.value = offsetForWheelIndex(
      scrollY.value,
      target,
      itemCount,
      TIME_WHEEL_ROW,
      loop,
    );
  }, [data, itemCount, loop, scrollY, selected]);

  useAnimatedReaction(
    () => indexFromWheelOffset(scrollY.value, itemCount, TIME_WHEEL_ROW),
    (index, prev) => {
      if (index !== prev) {
        runOnJS(emitIndex)(index);
      }
    },
    [itemCount, emitIndex],
  );

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .maxPointers(1)
        .activeOffsetY([-4, 4])
        .failOffsetX([-20, 20])
        .onStart(() => {
          cancelAnimation(scrollY);
          startY.value = scrollY.value;
          isDragging.value = true;
        })
        .onUpdate((e) => {
          const next = startY.value - e.translationY;
          if (loop) {
            scrollY.value = next;
            return;
          }
          const max = Math.max(0, itemCount - 1) * TIME_WHEEL_ROW;
          scrollY.value = Math.min(max, Math.max(0, next));
        })
        .onFinalize((e) => {
          const velocity = clampWheelVelocity(-e.velocityY);
          const decayConfig = loop
            ? { velocity, deceleration: TIME_WHEEL_DECELERATION }
            : {
                velocity,
                deceleration: TIME_WHEEL_DECELERATION,
                clamp: [0, Math.max(0, itemCount - 1) * TIME_WHEEL_ROW] as [
                  number,
                  number,
                ],
                rubberBandEffect: true as const,
              };
          scrollY.value = withDecay(decayConfig, (finished) => {
            // Cancelled by the next drag — leave isDragging alone.
            if (!finished) return;
            scrollY.value = withTiming(
              snapWheelOffset(scrollY.value, TIME_WHEEL_ROW),
              SNAP,
              () => {
                isDragging.value = false;
                runOnJS(emitIndex)(
                  indexFromWheelOffset(
                    scrollY.value,
                    itemCount,
                    TIME_WHEEL_ROW,
                  ),
                );
              },
            );
          });
        }),
    [emitIndex, isDragging, itemCount, loop, scrollY, startY],
  );

  const step = useCallback(
    (delta: number) => {
      const nextIndex = loop
        ? wrapIndex(selectedIndex + delta, itemCount)
        : Math.max(0, Math.min(itemCount - 1, selectedIndex + delta));
      const next = data[nextIndex];
      if (next !== undefined) onSelect(next);
    },
    [data, itemCount, loop, onSelect, selectedIndex],
  );

  return (
    <View
      style={[
        pickerSheetStyles.wheelCol,
        narrow && pickerSheetStyles.wheelColNarrow,
      ]}
    >
      <Text style={pickerSheetStyles.wheelLabel}>{label}</Text>
      <GestureDetector gesture={pan}>
        <View
          collapsable={false}
          style={pickerSheetStyles.wheelList}
          accessibilityRole="adjustable"
          accessibilityLabel={label.trim() ? label : 'Period'}
          accessibilityValue={{ text: format(selected) }}
          accessibilityActions={[
            { name: 'increment' },
            { name: 'decrement' },
          ]}
          onAccessibilityAction={(e) => {
            if (e.nativeEvent.actionName === 'increment') step(1);
            if (e.nativeEvent.actionName === 'decrement') step(-1);
          }}
        >
          <View
            pointerEvents="none"
            style={[
              pickerSheetStyles.wheelCenterBand,
              { backgroundColor: accentSoft },
            ]}
          />
          {data.map((item, index) => (
            <TimeWheelItem
              key={String(item)}
              item={item}
              index={index}
              itemCount={itemCount}
              loop={loop}
              selected={item === selected}
              format={format}
              scrollY={scrollY}
            />
          ))}
        </View>
      </GestureDetector>
    </View>
  );
});

const TimeWheelItem = memo(function TimeWheelItem({
  item,
  index,
  itemCount,
  loop,
  selected,
  format,
  scrollY,
}: {
  item: number;
  index: number;
  itemCount: number;
  loop: boolean;
  selected: boolean;
  format: (n: number) => string;
  scrollY: SharedValue<number>;
}) {
  const style = useAnimatedStyle(() => {
    const y = itemTranslateY(
      index,
      scrollY.value,
      itemCount,
      TIME_WHEEL_ROW,
      loop,
    );
    return {
      transform: [{ translateY: WHEEL_PAD + y }],
      opacity: Math.abs(y) > TIME_WHEEL_ROW * TIME_WHEEL_HIDE_AFTER_ROWS ? 0 : 1,
    };
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[pickerSheetStyles.wheelItemAbs, style]}
      accessible={false}
    >
      <Text
        style={[
          pickerSheetStyles.wheelItemText,
          selected && pickerSheetStyles.wheelItemTextOn,
        ]}
      >
        {format(item)}
      </Text>
    </Animated.View>
  );
});
