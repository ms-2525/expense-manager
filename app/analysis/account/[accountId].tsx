/** Analysis per-account category matrix — root stack route (`stackMotion.push`). */

import { useLocalSearchParams, useNavigation } from 'expo-router';
import { useLayoutEffect, useMemo } from 'react';

import { AnalysisStackScreen } from '@/ui/analysis/AnalysisStackScreen';
import { analysisScopeFromParams } from '@/ui/analysis/analysisRoutes';
import { useAnalysis } from '@/ui/analysis/useAnalysis';

export default function AnalysisAccountRoute() {
  const navigation = useNavigation();
  const raw = useLocalSearchParams<Record<string, string | string[]>>();
  const accountId = Array.isArray(raw.accountId)
    ? raw.accountId[0]
    : raw.accountId;
  const accountNameRaw = Array.isArray(raw.accountName)
    ? raw.accountName[0]
    : raw.accountName;
  const fromRaw = Array.isArray(raw.from) ? raw.from[0] : raw.from;
  const from =
    fromRaw === 'accounts' ? ('accounts' as const) : ('overview' as const);

  const seed = useMemo(() => analysisScopeFromParams(raw), [raw]);
  const focusId = accountId && accountId.length > 0 ? accountId : null;
  const focusName =
    accountNameRaw && accountNameRaw.length > 0 ? accountNameRaw : 'Account';

  const analysis = useAnalysis({
    mode: 'account-cats',
    focusAccountId: focusId,
    focusAccountName: focusName,
    accountCatsReturn: from,
    reportId: from === 'accounts' ? 'accounts' : null,
    seed,
  });

  useLayoutEffect(() => {
    navigation.setOptions({ title: focusName });
  }, [navigation, focusName]);

  return (
    <AnalysisStackScreen analysis={analysis} variant="account-cats" />
  );
}
