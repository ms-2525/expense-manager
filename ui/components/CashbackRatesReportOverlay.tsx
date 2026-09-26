/**
 * In-form popup of the Cashback rates report for one account (all history).
 * CenteredOverlay / OverlayPortal — never a Modal under keyboard scroll.
 */

import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  buildCashbackRatesReport,
  type CashbackRatesReport,
} from '@/domain/analysis';
import { todayIsoLocal, type DateDisplayFormat } from '@/domain/dates';
import type { MasterScope } from '@/domain/masters';
import { REWARD_CONVERSION_ENABLED } from '@/features/rewardConversion';
import {
  listAnalysisLines,
  openAppDatabase,
  type Account,
} from '@/storage/local';
import { useDataMode } from '@/storage/mode/DataModeContext';
import { AnalysisCashbackRatesReport } from '@/ui/analysis/AnalysisCashbackRatesReport';
import {
  CASHBACK_RATES_DIM_CHIPS,
  isCashbackRatesDimension,
  type CashbackRatesDimension,
} from '@/ui/analysis/cashbackRatesDimension';
import { cashbackRatesPopupWindow } from '@/ui/analysis/cashbackRatesPopupWindow';
import { Button } from '@/ui/components/Button';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { FilterChip } from '@/ui/components/FilterChipStrip';
import { LoadingSpinner } from '@/ui/components/LoadingSpinner';
import {
  OverlaySheetFooter,
  SelectSheetTitle,
  selectSheetStyles,
} from '@/ui/components/selectSheetStyles';
import { space } from '@/ui/theme/tokens';

type Props = {
  visible: boolean;
  onDismiss: () => void;
  account: Account | null;
  dateDisplayFormat: DateDisplayFormat;
  categoryMasterScope: MasterScope;
  payeeMasterScope: MasterScope;
};

export function CashbackRatesReportOverlay({
  visible,
  onDismiss,
  account,
  dateDisplayFormat,
  categoryMasterScope,
  payeeMasterScope,
}: Props) {
  const { userId } = useDataMode();
  const [dimension, setDimension] =
    useState<CashbackRatesDimension>('categories');
  const [report, setReport] = useState<CashbackRatesReport | null>(null);

  useEffect(() => {
    const acc = account;
    if (!visible || !acc || !userId) return;
    let cancelled = false;
    void (async () => {
      try {
        const db = await openAppDatabase();
        const endIso = todayIsoLocal();
        const window = cashbackRatesPopupWindow(endIso);
        const startIso = window.periods[0]!.startIso;
        const lines = await listAnalysisLines(db, userId, startIso, endIso);
        const scoped = lines.filter((line) => line.accountId === acc.id);
        const built = buildCashbackRatesReport(
          scoped,
          window,
          [{ id: acc.id, name: acc.name, icon: acc.icon }],
          { rewardConversionSort: REWARD_CONVERSION_ENABLED },
        );
        if (!cancelled) {
          setReport(built);
        }
      } catch {
        if (!cancelled) {
          setReport((prev) =>
            prev ?? { columns: [], categoryRows: [], payeeRows: [] },
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [visible, account, userId]);

  return (
    <CenteredOverlay
      visible={visible}
      onDismiss={onDismiss}
      bodyStyle={selectSheetStyles.sheet}
      footer={
        <OverlaySheetFooter>
          <Button label="Close" variant="secondary" onPress={onDismiss} />
        </OverlaySheetFooter>
      }
    >
      <View style={styles.body}>
        <SelectSheetTitle title="Cashback rates" />
        <View style={styles.dimRow}>
          {CASHBACK_RATES_DIM_CHIPS.map((chip) => (
            <FilterChip
              key={chip.key}
              chip={chip}
              selected={dimension === chip.key}
              onPress={() => {
                if (isCashbackRatesDimension(chip.key)) {
                  setDimension(chip.key);
                }
              }}
            />
          ))}
        </View>
        {report && account ? (
          <AnalysisCashbackRatesReport
            report={report}
            categoryMasterScope={categoryMasterScope}
            payeeMasterScope={payeeMasterScope}
            dateDisplayFormat={dateDisplayFormat}
            windowStartIso=""
            windowEndIso=""
            windowRangeLabel="All"
            dimension={dimension}
            onPressCell={() => undefined}
          />
        ) : (
          <LoadingSpinner />
        )}
      </View>
    </CenteredOverlay>
  );
}

const styles = StyleSheet.create({
  body: { gap: space[10] },
  dimRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: space[6],
  },
});
