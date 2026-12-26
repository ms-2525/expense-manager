/** Full-page Analysis drill transaction list (`stackMotion.push`). */

import { useLocalSearchParams } from 'expo-router';

import { AnalysisDrillTransactionsScreen } from '@/ui/analysis/AnalysisDrillTransactionsScreen';

export default function AnalysisTransactionsRoute() {
  const raw = useLocalSearchParams<Record<string, string | string[]>>();
  return <AnalysisDrillTransactionsScreen raw={raw} />;
}
