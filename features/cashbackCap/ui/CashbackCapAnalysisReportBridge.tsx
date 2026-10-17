/**
 * Cashback amount report with cap buckets — host bridge for Analysis.
 * Spinner only before the first cap paint (`useSoftRefreshLoading`).
 * Edit → Back must keep the list mounted so scroll can restore.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import type {
  AnalysisFlow,
  CashbackReport,
  CashbackReportRateSelection,
} from '@/domain/analysis';
import type { AnalysisLine } from '@/domain/analysis/lines';
import type { Account } from '@/storage/local';
import { openAppDatabase } from '@/storage/local';
import { AnalysisCashbackReport } from '@/ui/analysis/AnalysisCashbackReport';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { LoadingCenter } from '@/ui/components/LoadingSpinner';
import { MotionView } from '@/ui/motion';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';
import { useSoftRefreshLoading } from '@/ui/hooks/useSoftRefreshLoading';
import { listRefreshPaint } from '@/ui/presentation/listRefreshPaint';
import { colors, fonts, fontSize, space } from '@/ui/theme/tokens';

import type { CashbackCapBucket } from '../domain';
import { buildCashbackCapReportContext } from '../host/analysisReport';
import {
  upsertCashbackCapPeriodOverride,
} from '../storage/store';
import { CashbackCapBucketsSection } from './CashbackCapBucketsSection';
import { CashbackCapReversalEditorSheet } from './CashbackCapReversalEditorSheet';

type Props = {
  userId: string;
  report: CashbackReport;
  analysisLines: readonly AnalysisLine[];
  windowStartIso: string;
  windowEndIso: string;
  fyStartMonth: number;
  accounts: readonly Account[];
  currencySymbol: string;
  amountDisplayFormat: import('@/domain/money').AmountDisplayFormat;
  dateDisplayFormat: import('@/domain/dates').DateDisplayFormat;
  windowRangeLabel?: string;
  accountFilterId?: string | null;
  hideArchivedAccounts?: boolean;
  flow?: AnalysisFlow;
  selectedRates: readonly CashbackReportRateSelection[];
  onSelectedRatesChange: (next: CashbackReportRateSelection[]) => void;
  onPressLine: (transactionId: string) => void;
};

export function CashbackCapAnalysisReportBridge({
  userId,
  report,
  analysisLines,
  windowStartIso,
  windowEndIso,
  fyStartMonth,
  accounts,
  hideArchivedAccounts = false,
  flow,
  ...rest
}: Props) {
  const [buckets, setBuckets] = useState<readonly CashbackCapBucket[]>([]);
  const [adjustedReport, setAdjustedReport] = useState(report);
  const [editBucket, setEditBucket] = useState<CashbackCapBucket | null>(null);
  const [saving, setSaving] = useState(false);
  const [capError, setCapError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const { loading, setLoading, beginSoftLoad, markSoftPainted } =
    useSoftRefreshLoading();
  const notice = useNoticeDialog();
  const accountFilterId = rest.accountFilterId;

  const billingDays = useMemo(() => {
    const map = new Map<string, number | null>();
    for (const a of accounts) {
      if (a.isCreditCard) {
        map.set(a.id, a.billingCycleDay);
      }
    }
    return map;
  }, [accounts]);

  const refreshCaps = useCallback(async () => {
    const db = await openAppDatabase();
    return buildCashbackCapReportContext({
      db,
      userId,
      lines: analysisLines,
      report,
      windowStartIso,
      windowEndIso,
      fyStartMonth,
      accountBillingDays: billingDays,
      accountFilterId,
      hideArchivedAccounts,
      flow,
    });
  }, [
    userId,
    analysisLines,
    report,
    windowStartIso,
    windowEndIso,
    fyStartMonth,
    billingDays,
    accountFilterId,
    hideArchivedAccounts,
    flow,
  ]);

  useEffect(() => {
    let cancelled = false;
    beginSoftLoad('cashback-caps');
    setCapError(null);
    void (async () => {
      try {
        const ctx = await refreshCaps();
        if (cancelled) return;
        setCapError(null);
        setBuckets(ctx.capResult.buckets);
        setAdjustedReport(ctx.adjustedReport);
        markSoftPainted('cashback-caps');
      } catch (e) {
        if (cancelled) return;
        setCapError(
          e instanceof Error
            ? e.message
            : 'Could not load cashback cap rules.',
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [
    refreshCaps,
    report,
    reloadToken,
    beginSoftLoad,
    markSoftPainted,
    setLoading,
  ]);

  async function saveReversal(reversalOverrideMinor: number | null) {
    if (!editBucket) return;
    setSaving(true);
    try {
      const db = await openAppDatabase();
      await upsertCashbackCapPeriodOverride(
        db,
        userId,
        editBucket.ruleId,
        editBucket.periodStartIso,
        reversalOverrideMinor,
      );
      setEditBucket(null);
      const ctx = await refreshCaps();
      setCapError(null);
      setBuckets(ctx.capResult.buckets);
      setAdjustedReport(ctx.adjustedReport);
    } catch (e) {
      notice.showError(
        'Could not save reversal',
        e,
        'Could not save the reversal amount.',
      );
    } finally {
      setSaving(false);
    }
  }

  const paint = listRefreshPaint({
    loading,
    error: capError,
    rowCount: buckets.length,
  });

  if (paint === 'loading') {
    return <LoadingCenter />;
  }

  return (
    <>
      <MotionView>
        {paint === 'error' ? (
          <LoadErrorState
            title="Could not load cap rules"
            body={capError ?? 'Could not load cap rules.'}
            onRetry={() => setReloadToken((n) => n + 1)}
          />
        ) : (
          <>
            {capError ? (
              <Text style={styles.refreshError}>{capError}</Text>
            ) : null}
            <CashbackCapBucketsSection
              buckets={buckets}
              accounts={accounts}
              currencySymbol={rest.currencySymbol}
              amountDisplayFormat={rest.amountDisplayFormat}
              dateDisplayFormat={rest.dateDisplayFormat}
              onEditReversal={setEditBucket}
            />
          </>
        )}
        <AnalysisCashbackReport
          report={adjustedReport}
          windowStartIso={windowStartIso}
          windowEndIso={windowEndIso}
          {...rest}
        />
      </MotionView>
      <CashbackCapReversalEditorSheet
        visible={editBucket != null}
        bucket={editBucket}
        currencySymbol={rest.currencySymbol}
        amountDisplayFormat={rest.amountDisplayFormat}
        saving={saving}
        onDismiss={() => {
          if (!saving) setEditBucket(null);
        }}
        onSave={saveReversal}
      />
      {notice.noticeDialog}
    </>
  );
}

const styles = StyleSheet.create({
  refreshError: {
    fontFamily: fonts.medium,
    fontSize: fontSize.sm,
    color: colors.moneyNegative,
    marginBottom: space[8],
  },
});
