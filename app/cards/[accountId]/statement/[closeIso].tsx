/**
 * Statement cycle — category spend first; Paid tile; Show all (Paid + Cycle charges).
 */

import { useLocalSearchParams } from 'expo-router';

import { CardStatementCategoryScreen } from '@/ui/cards/CardStatementCategoryScreen';

function paramStr(v: string | string[] | undefined): string | undefined {
  if (Array.isArray(v)) return v[0];
  return v;
}

export default function CardStatementLinesScreen() {
  const params = useLocalSearchParams<{
    accountId: string;
    closeIso: string;
  }>();
  return (
    <CardStatementCategoryScreen
      accountId={paramStr(params.accountId)}
      closeIso={paramStr(params.closeIso)}
    />
  );
}
