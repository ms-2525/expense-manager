/**
 * Categories report — “Category trend” line chart (react-native-svg).
 * One point per period, same order and per-period width as the matrix columns
 * (newest first). Scrolls horizontally when the window is longer than the card,
 * so point labels never squeeze. Series = matrix column totals of the rows on
 * screen (selected category, or the all-categories total).
 */

import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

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

type Props = {
  points: CategoryTrendPoint[];
  /** Series · flow · order copy, e.g. “Groceries · expense · newest to oldest”. */
  subtitle: string;
  /** Solid flow colour from `analysisFlowSolid` (tokens only). */
  color: string;
};

export function AnalysisCategoryTrend({ points, subtitle, color }: Props) {
  const [viewportWidth, setViewportWidth] = useState(0);
  const contentWidth = categoryTrendContentWidth(viewportWidth, points.length);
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
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator
            nestedScrollEnabled
            contentContainerStyle={{ width: contentWidth }}
          >
            <Svg
              width={contentWidth}
              height={CHART_H}
              accessible
              accessibilityLabel="Category trend chart"
            >
              {geometry.zeroY != null ? (
                <Path
                  d={`M0 ${geometry.zeroY} L${contentWidth} ${geometry.zeroY}`}
                  stroke={colors.stroke}
                  strokeWidth={1}
                  strokeDasharray="4 4"
                />
              ) : null}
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
        ) : null}
      </View>
    </AnalysisChartCard>
  );
}

const styles = StyleSheet.create({
  viewport: {
    height: CHART_H + space[6] + LABEL_H,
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
