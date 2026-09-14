/**
 * Category-share donut for the All-categories screen (react-native-svg).
 * Colours come from `buildCategoryDonut`; the list rows reuse them as legend
 * dots. Tap a category slice to open its transactions (Others is display-only).
 */

import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';

import type { AmountDisplayFormat } from '@/domain/money';
import { MoneyText } from '@/ui/components/MoneyText';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

import { type CategoryDonutSlice, donutSegments } from './categoryDonut';

const SIZE = 188;
const STROKE = 26;
const CENTER = SIZE / 2;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

type Props = {
  slices: CategoryDonutSlice[];
  totalMinor: number;
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
  /** Tap a category slice; the Others slice stays display-only. */
  onSlicePress?: (slice: CategoryDonutSlice) => void;
};

export function AnalysisCategoryDonut({
  slices,
  totalMinor,
  currencySymbol,
  amountDisplayFormat,
  onSlicePress,
}: Props) {
  const segments = donutSegments(slices, CIRCUMFERENCE);

  return (
    <View style={styles.wrap}>
      <View style={styles.chart}>
        <Svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
          <G transform={`rotate(-90 ${CENTER} ${CENTER})`}>
            <Circle
              cx={CENTER}
              cy={CENTER}
              r={RADIUS}
              fill="none"
              stroke={colors.stroke}
              strokeWidth={STROKE}
            />
            {segments.map((segment) => {
              const tappable =
                segment.slice.category != null && onSlicePress != null;
              return (
                <Circle
                  key={segment.slice.key}
                  cx={CENTER}
                  cy={CENTER}
                  r={RADIUS}
                  fill="none"
                  stroke={segment.slice.color}
                  strokeWidth={STROKE}
                  strokeDasharray={segment.dashArray}
                  strokeDashoffset={segment.dashOffset}
                  strokeLinecap="butt"
                  accessible={tappable}
                  accessibilityLabel={
                    tappable
                      ? `${segment.slice.label} — tap for transactions`
                      : undefined
                  }
                  onPress={
                    tappable ? () => onSlicePress?.(segment.slice) : undefined
                  }
                />
              );
            })}
          </G>
        </Svg>
        <View pointerEvents="none" style={styles.center}>
          <Text style={styles.centerLabel}>Total</Text>
          <MoneyText
            minor={totalMinor}
            currencySymbol={currencySymbol}
            amountDisplayFormat={amountDisplayFormat}
            size="lg"
            numberOfLines={1}
            style={styles.centerAmount}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    paddingVertical: space[4],
  },
  chart: {
    width: SIZE,
    height: SIZE,
  },
  center: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[2],
  },
  centerLabel: {
    fontFamily: fonts.medium,
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },
  centerAmount: {
    maxWidth: SIZE - STROKE * 2 - space[8],
  },
});
