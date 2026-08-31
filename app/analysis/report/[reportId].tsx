/** Analysis report — root stack route (`stackMotion.push`). */

import { useLocalSearchParams, useNavigation } from 'expo-router';
import { useLayoutEffect, useMemo } from 'react';

import { AnalysisStackScreen } from '@/ui/analysis/AnalysisStackScreen';
import {
  analysisScopeFromParams,
  isAnalysisReportId,
} from '@/ui/analysis/analysisRoutes';
import { analysisReportTitle } from '@/ui/analysis/analysisReports';
import { useAnalysis } from '@/ui/analysis/useAnalysis';
import { SheetEnterShell } from '@/ui/navigation/SheetEnterShell';
import { useEnterTransitionReady } from '@/ui/navigation/useEnterTransitionReady';

export default function AnalysisReportRoute() {
  const navigation = useNavigation();
  const enterReady = useEnterTransitionReady();
  const raw = useLocalSearchParams<Record<string, string | string[]>>();
  const reportIdParam = Array.isArray(raw.reportId)
    ? raw.reportId[0]
    : raw.reportId;
  const reportId =
    reportIdParam && isAnalysisReportId(reportIdParam)
      ? reportIdParam
      : 'categories';

  const seed = useMemo(() => analysisScopeFromParams(raw), [raw]);
  const lockScope = useMemo(() => {
    const v = Array.isArray(raw.lockScope) ? raw.lockScope[0] : raw.lockScope;
    return v === '1';
  }, [raw]);

  const analysis = useAnalysis({
    mode: 'report',
    reportId,
    seed,
    lockScope,
    loadEnabled: enterReady,
  });

  useLayoutEffect(() => {
    navigation.setOptions({ title: analysisReportTitle(reportId) });
  }, [navigation, reportId]);

  if (!enterReady) {
    return <SheetEnterShell />;
  }

  return (
    <AnalysisStackScreen
      analysis={analysis}
      variant="report"
      reportId={reportId}
      lockScope={lockScope}
    />
  );
}
