/**
 * Shared report panel shell — title, optional legend, body.
 * Uses the same flat surface chrome as hub cards / Home wells (not gradients).
 */

import { type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Subtext } from '@/ui/components/Subtext';
import { space } from '@/ui/theme/tokens';

import { analysisPanelStyles } from './analysisPanelStyles';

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

export function AnalysisChartCard({ title, subtitle, legend, children }: Props) {
  return (
    <View style={[analysisPanelStyles.panel, styles.card]}>
      <Text style={analysisPanelStyles.panelTitle}>{title}</Text>
      {subtitle ? (
        <Subtext style={analysisPanelStyles.panelSub}>{subtitle}</Subtext>
      ) : null}
      {legend && legend.length > 0 ? (
        <View style={analysisPanelStyles.legend}>
          {legend.map((item) => (
            <View key={item.label} style={analysisPanelStyles.legendItem}>
              <View
                style={[
                  analysisPanelStyles.swatch,
                  { backgroundColor: item.color },
                ]}
              />
              <Text style={analysisPanelStyles.legendLabel}>{item.label}</Text>
            </View>
          ))}
        </View>
      ) : null}
      <View style={styles.body}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    paddingVertical: space[12],
    paddingHorizontal: space[12],
  },
  body: {
    marginTop: space[8],
  },
});
