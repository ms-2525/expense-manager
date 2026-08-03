import { type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { GradientSurface } from '@/ui/components/GradientSurface';
import { Subtext } from '@/ui/components/Subtext';
import { colors, fonts, fontSize, radii, space, textStyles } from '@/ui/theme/tokens';

type LegendItem = {
  label: string;
  color: string;
};

type Props = {
  title: string;
  subtitle?: string;
  legend?: LegendItem[];
  children: ReactNode;
};

/** Shared chart shell — gradient card, title, optional legend. */
export function AnalysisChartCard({ title, subtitle, legend, children }: Props) {
  return (
    <GradientSurface variant="custom" borderRadius={radii.md} style={styles.card}>
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Subtext style={styles.subtitle}>{subtitle}</Subtext> : null}
      {legend && legend.length > 0 ? (
        <View style={styles.legend}>
          {legend.map((item) => (
            <View key={item.label} style={styles.legendItem}>
              <View style={[styles.swatch, { backgroundColor: item.color }]} />
              <Text style={styles.legendLabel}>{item.label}</Text>
            </View>
          ))}
        </View>
      ) : null}
      <View style={styles.body}>{children}</View>
    </GradientSurface>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: space[12],
    gap: space[6],
  },
  title: {
    ...textStyles.titleAboveSubtext,
  },
  subtitle: {
    marginTop: -space[2],
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space[10],
    marginTop: space[2],
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[4],
  },
  swatch: {
    width: 8,
    height: 8,
    borderRadius: 2,
  },
  legendLabel: {
    fontFamily: fonts.medium,
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },
  body: {
    marginTop: space[4],
  },
});
