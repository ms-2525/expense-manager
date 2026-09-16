/**
 * Category-share donut for the All-categories screen (react-native-svg).
 * Colours come from `buildCategoryDonut`; the list rows reuse them as legend
 * dots. Outside % labels (5%+) sit on a leader/arrow in the slice colour.
 * Drag around the ring to rotate; slices are not tappable (list rows open
 * the transaction sheet — SVG stroke hit-boxes would open the wrong slice).
 */

import { useCallback, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from 'react-native-gesture-handler';
import { runOnJS } from 'react-native-reanimated';
import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg';

import type { AmountDisplayFormat } from '@/domain/money';
import { MoneyText } from '@/ui/components/MoneyText';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

import {
  CATEGORY_DONUT_CHART,
  categoryDonutChartMetrics,
  type CategoryDonutSlice,
  donutCallouts,
  donutFingerAngle,
  donutRotationAfterDrag,
  donutSegments,
} from './categoryDonut';

const METRICS = categoryDonutChartMetrics();

type Props = {
  slices: CategoryDonutSlice[];
  totalMinor: number;
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
};

export function AnalysisCategoryDonut({
  slices,
  totalMinor,
  currencySymbol,
  amountDisplayFormat,
}: Props) {
  const [rotation, setRotation] = useState(0);
  const [box, setBox] = useState(METRICS.canvas);
  const rotationRef = useRef(0);
  const boxRef = useRef(METRICS.canvas);
  const dragRef = useRef<{
    startFinger: number | null;
    startRotation: number;
  }>({ startFinger: null, startRotation: 0 });

  const segments = donutSegments(slices, METRICS.circumference);
  const callouts = donutCallouts(slices, rotation);
  const ringRotate = -90 + (rotation * 180) / Math.PI;
  const scale = box / METRICS.canvas;
  const holeSize = CATEGORY_DONUT_CHART.ringSize * scale;
  const holePad = METRICS.labelPad * scale;

  const applyDragStart = useCallback((x: number, y: number) => {
    const size = boxRef.current;
    const center = size / 2;
    const deadzone = (METRICS.holeRadius * size) / METRICS.canvas;
    dragRef.current = {
      startFinger: donutFingerAngle(x, y, center, center, deadzone),
      startRotation: rotationRef.current,
    };
  }, []);

  const applyDragMove = useCallback((x: number, y: number) => {
    const size = boxRef.current;
    const center = size / 2;
    const deadzone = (METRICS.holeRadius * size) / METRICS.canvas;
    const angle = donutFingerAngle(x, y, center, center, deadzone);
    if (angle == null) return;
    const drag = dragRef.current;
    if (drag.startFinger == null) {
      drag.startFinger = angle;
      drag.startRotation = rotationRef.current;
      return;
    }
    const next = donutRotationAfterDrag(
      drag.startFinger,
      angle,
      drag.startRotation,
    );
    rotationRef.current = next;
    setRotation(next);
  }, []);

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .maxPointers(1)
        .minDistance(4)
        .onStart((e) => {
          'worklet';
          runOnJS(applyDragStart)(e.x, e.y);
        })
        .onUpdate((e) => {
          'worklet';
          runOnJS(applyDragMove)(e.x, e.y);
        }),
    [applyDragStart, applyDragMove],
  );

  return (
    <GestureHandlerRootView style={styles.gestureRoot}>
      <View
        style={styles.wrap}
        onLayout={(e) => {
          const width = Math.round(e.nativeEvent.layout.width);
          if (width <= 0) return;
          const next = Math.min(width, METRICS.canvas);
          if (next === boxRef.current) return;
          boxRef.current = next;
          setBox(next);
        }}
      >
        <GestureDetector gesture={pan}>
          <View
            collapsable={false}
            style={[styles.chart, { width: box, height: box }]}
            accessible
            accessibilityRole="adjustable"
            accessibilityLabel="Category share chart. Drag around the ring to rotate."
            accessibilityHint="Open a category from the list below."
          >
            <Svg
              width={box}
              height={box}
              viewBox={`0 0 ${METRICS.canvas} ${METRICS.canvas}`}
              pointerEvents="none"
            >
              <G
                transform={`rotate(${ringRotate} ${METRICS.center} ${METRICS.center})`}
              >
                <Circle
                  cx={METRICS.center}
                  cy={METRICS.center}
                  r={METRICS.ringRadius}
                  fill="none"
                  stroke={colors.stroke}
                  strokeWidth={METRICS.stroke}
                />
                {segments.map((segment) => (
                  <Circle
                    key={segment.slice.key}
                    cx={METRICS.center}
                    cy={METRICS.center}
                    r={METRICS.ringRadius}
                    fill="none"
                    stroke={segment.slice.color}
                    strokeWidth={METRICS.stroke}
                    strokeDasharray={segment.dashArray}
                    strokeDashoffset={segment.dashOffset}
                    strokeLinecap="butt"
                  />
                ))}
              </G>
              {callouts.map((callout) => (
                <G key={callout.key}>
                  <Path
                    d={callout.leaderPath}
                    fill="none"
                    stroke={callout.color}
                    strokeWidth={1.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <Path d={callout.arrowPath} fill={callout.color} />
                  <SvgText
                    x={callout.textX}
                    y={callout.textY}
                    fill={callout.color}
                    fontSize={fontSize.sm}
                    fontFamily={fonts.medium}
                    textAnchor={callout.textAnchor}
                    alignmentBaseline="middle"
                  >
                    {callout.text}
                  </SvgText>
                </G>
              ))}
            </Svg>
            <View
              pointerEvents="none"
              style={[
                styles.center,
                {
                  left: holePad,
                  top: holePad,
                  width: holeSize,
                  height: holeSize,
                },
              ]}
            >
              <Text style={styles.centerLabel}>Total</Text>
              <MoneyText
                minor={totalMinor}
                currencySymbol={currencySymbol}
                amountDisplayFormat={amountDisplayFormat}
                size="lg"
                numberOfLines={1}
                style={{
                  maxWidth:
                    holeSize - METRICS.stroke * 2 * scale - space[8],
                }}
              />
            </View>
          </View>
        </GestureDetector>
      </View>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  gestureRoot: {
    alignSelf: 'stretch',
  },
  wrap: {
    alignItems: 'center',
    paddingVertical: space[4],
  },
  chart: {
    width: METRICS.canvas,
    height: METRICS.canvas,
  },
  center: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[2],
  },
  centerLabel: {
    fontFamily: fonts.medium,
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },
});
