/**
 * Shared report title + subtitle — one chrome for every Analysis report body.
 */

import { Text, View } from 'react-native';

import { Subtext } from '@/ui/components/Subtext';

import { analysisPanelStyles } from './analysisPanelStyles';

type Props = {
  title: string;
  subtitle?: string;
};

export function AnalysisReportHeader({ title, subtitle }: Props) {
  return (
    <View>
      <Text style={analysisPanelStyles.sectionTitle}>{title}</Text>
      {subtitle ? (
        <Subtext style={analysisPanelStyles.sectionSub}>{subtitle}</Subtext>
      ) : null}
    </View>
  );
}
