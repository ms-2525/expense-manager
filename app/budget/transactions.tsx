/** Full-page Budget card drill transactions (`stackMotion.push`). */

import { useLocalSearchParams } from 'expo-router';

import { BudgetDrillTransactionsScreen } from '@/features/budget/ui/BudgetDrillTransactionsScreen';

export default function BudgetTransactionsRoute() {
  const raw = useLocalSearchParams<Record<string, string | string[]>>();
  return <BudgetDrillTransactionsScreen raw={raw} />;
}
