/**
 * Cashback amount report with cap buckets — host bridge for Analysis.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';

import type {
  AnalysisFlow,
  CashbackReport,
  CashbackReportRateKey,
} from '@/domain/analysis';
import type { AnalysisLine } from '@/domain/analysis/lines';
import type { Account } from '@/storage/local';
import { openAppDatabase } from '@/storage/local';
import { AnalysisCashbackReport } from '@/ui/analysis/AnalysisCashbackReport';
import { LoadErrorState } from '@/ui/components/LoadErrorState';
import { LoadingCenter } from '@/ui/components/LoadingSpinner';
import { MotionView } from '@/ui/motion';
import { useNoticeDialog } from '@/ui/hooks/useNoticeDialog';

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
  selectedRates: readonly CashbackReportRateKey[];
  onSelectedRatesChange: (next: CashbackReportRateKey[]) => void;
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
  const [capsReady, setCapsReady] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);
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
    setCapsReady(false);
    setCapError(null);
    void (async () => {
      try {
        const ctx = await refreshCaps();
        if (cancelled) return;
        setCapError(null);
        setBuckets(ctx.capResult.buckets);
        setAdjustedReport(ctx.adjustedReport);
        setCapsReady(true);
      } catch (e) {
        if (cancelled) return;
        setBuckets([]);
        setAdjustedReport(report);
        setCapError(
          e instanceof Error
            ? e.message
            : 'Could not load cashback cap rules.',
        );
        setCapsReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshCaps, report, reloadToken]);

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

  if (!capsReady && !capError) {
    return <LoadingCenter />;
  }

  return (
    <>
      <MotionView>
        {capError ? (
          <LoadErrorState
            title="Could not load cap rules"
            body={capError}
            onRetry={() => setReloadToken((n) => n + 1)}
          />
        ) : (
          <CashbackCapBucketsSection
            buckets={buckets}
            accounts={accounts}
            currencySymbol={rest.currencySymbol}
            amountDisplayFormat={rest.amountDisplayFormat}
            dateDisplayFormat={rest.dateDisplayFormat}
            onEditReversal={setEditBucket}
          />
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
