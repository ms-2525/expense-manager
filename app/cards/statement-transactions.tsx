/** Full-page card statement drill transactions (`stackMotion.push`). */

import { useLocalSearchParams } from 'expo-router';

import { CardStatementDrillTransactionsScreen } from '@/ui/cards/CardStatementDrillTransactionsScreen';

export default function CardStatementTransactionsRoute() {
  const raw = useLocalSearchParams<Record<string, string | string[]>>();
  return <CardStatementDrillTransactionsScreen raw={raw} />;
}
