/**
 * Categories report — “Category trend” line chart (react-native-svg).
 * One point per period, same order and per-period width as the matrix columns
 * (newest first). Scrolls horizontally when the window is longer than the card,
 * so point labels never squeeze. Pinned Y-axis (amounts as 2k / 100k) + bottom
 * X-axis (period labels). Series = matrix column totals of the rows on
 * screen (selected category, or the all-categories total).
 */

import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';

import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

import { AnalysisChartCard } from './AnalysisChartCard';
import {
  categoryTrendContentWidth,
  categoryTrendGeometry,
  type CategoryTrendPoint,
} from './categoryTrend';

const CHART_H = 132;
const LABEL_H = 16;
const DOT_R = 3.5;
/** Room for `-100k` at `fontSize.xs` — pinned, does not scroll. */
const Y_AXIS_W = space[44];

type Props = {
  points: CategoryTrendPoint[];
  /** Series · flow · order copy, e.g. “Groceries · expense · newest to oldest”. */
  subtitle: string;
  /** Solid flow colour from `analysisFlowSolid` (tokens only). */
  color: string;
};

export function AnalysisCategoryTrend({ points, subtitle, color }: Props) {
  const [viewportWidth, setViewportWidth] = useState(0);
  const plotViewport = Math.max(0, viewportWidth - Y_AXIS_W);
  const contentWidth = categoryTrendContentWidth(plotViewport, points.length);
  const geometry = categoryTrendGeometry(points, contentWidth, CHART_H);

  return (
    <AnalysisChartCard title="Category trend" subtitle={subtitle}>
      <View
        style={styles.viewport}
        onLayout={(e) => {
          const w = Math.round(e.nativeEvent.layout.width);
          setViewportWidth((prev) => (prev === w ? prev : w));
        }}
      >
        {contentWidth > 0 ? (
          <View style={styles.row}>
            <View style={styles.yAxis}>
              {geometry.yTicks.map((tick) => (
                <Text
                  key={`${tick.amountMinor}:${tick.label}`}
                  style={[styles.yLabel, { top: tick.y - LABEL_H / 2 }]}
                  numberOfLines={1}
                >
                  {tick.label}
                </Text>
              ))}
              <View
                style={[styles.yAxisLine, { height: geometry.xAxisY }]}
              />
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              nestedScrollEnabled
              contentContainerStyle={{ width: contentWidth }}
            >
              <Svg
                width={contentWidth}
                height={CHART_H}
                accessible
                accessibilityLabel="Category trend chart"
              >
                {geometry.yTicks.map((tick) =>
                  tick.y === geometry.xAxisY ? null : (
                    <Line
                      key={`grid-${tick.amountMinor}`}
                      x1={0}
                      y1={tick.y}
                      x2={contentWidth}
                      y2={tick.y}
                      stroke={
                        tick.amountMinor === 0
                          ? colors.strokeStrong
                          : colors.stroke
                      }
                      strokeWidth={1}
                    />
                  ),
                )}
                <Line
                  x1={0}
                  y1={geometry.xAxisY}
                  x2={contentWidth}
                  y2={geometry.xAxisY}
                  stroke={colors.strokeStrong}
                  strokeWidth={1}
                />
                {geometry.linePath ? (
                  <Path
                    d={geometry.linePath}
                    stroke={color}
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                  />
                ) : null}
                {geometry.dots.map((dot) => (
                  <Circle
                    key={dot.key}
                    cx={dot.x}
                    cy={dot.y}
                    r={DOT_R}
                    fill={color}
                  />
                ))}
              </Svg>
              <View style={styles.labels}>
                {points.map((point) => (
                  <Text key={point.key} style={styles.label} numberOfLines={1}>
                    {point.label}
                  </Text>
                ))}
              </View>
            </ScrollView>
          </View>
        ) : null}
      </View>
    </AnalysisChartCard>
  );
}

const styles = StyleSheet.create({
  viewport: {
    height: CHART_H + space[6] + LABEL_H,
  },
  row: {
    flex: 1,
    flexDirection: 'row',
  },
  yAxis: {
    width: Y_AXIS_W,
    height: CHART_H,
  },
  yAxisLine: {
    position: 'absolute',
    right: 0,
    top: 0,
    width: 1,
    backgroundColor: colors.strokeStrong,
  },
  yLabel: {
    position: 'absolute',
    right: space[4],
    left: 0,
    height: LABEL_H,
    textAlign: 'right',
    fontFamily: fonts.medium,
    fontSize: fontSize.xs,
    lineHeight: LABEL_H,
    color: colors.textMuted,
  },
  labels: {
    flexDirection: 'row',
    marginTop: space[6],
    height: LABEL_H,
  },
  label: {
    flex: 1,
    textAlign: 'center',
    fontFamily: fonts.medium,
    fontSize: fontSize.xs,
    lineHeight: LABEL_H,
    color: colors.textMuted,
  },
});
