/**
 * Multi-select cashback % (including No cashback). Empty = all.
 * Same CenteredOverlay + FormFooter chrome as other Analysis sheets.
 */

import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  formatCashbackReportRateLabel,
  type CashbackNominalRateRow,
  type CashbackReportRateKey,
  cashbackReportRateKey,
} from '@/domain/analysis';
import { formatMoneyMinor, type AmountDisplayFormat } from '@/domain/money';
import { AppPressable } from '@/ui/components/AppPressable';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { FormFooter } from '@/ui/components/formFooterStyles';
import { selectSheetStyles } from '@/ui/components/selectSheetStyles';
import { colors, fonts, fontSize, radii, space } from '@/ui/theme/tokens';

type Props = {
  visible: boolean;
  rates: readonly CashbackNominalRateRow[];
  selected: readonly CashbackReportRateKey[];
  currencySymbol: string;
  amountDisplayFormat: AmountDisplayFormat;
  onApply: (next: CashbackReportRateKey[]) => void;
  onDismiss: () => void;
};

export function CashbackRateFilterSheet({
  visible,
  rates,
  selected,
  currencySymbol,
  amountDisplayFormat,
  onApply,
  onDismiss,
}: Props) {
  const [draft, setDraft] = useState<CashbackReportRateKey[]>([...selected]);

  useEffect(() => {
    if (visible) setDraft([...selected]);
  }, [visible, selected]);

  function toggle(key: CashbackReportRateKey) {
    setDraft((prev) => {
      const has = prev.some((k) => k === key);
      if (has) return prev.filter((k) => k !== key);
      return [...prev, key];
    });
  }

  function applyDraft() {
    onApply(draft);
    onDismiss();
  }

  return (
    <CenteredOverlay
      visible={visible}
      onDismiss={onDismiss}
      motionVariant="sheet"
      bodyStyle={selectSheetStyles.sheet}
      footer={
        <FormFooter
          safeArea={false}
          onCancel={onDismiss}
          saveLabel="Apply"
          onSave={applyDraft}
        />
      }
    >
      <Text style={selectSheetStyles.sheetTitle}>Cashback %</Text>
      <Text style={selectSheetStyles.sheetHint}>
        Multi-select. Empty = all. Applies to the summary and the list.
      </Text>
      <View style={styles.list}>
        {rates.map((row) => {
          const key = cashbackReportRateKey(row.percentBp);
          const on = draft.some((k) => k === key);
          const earn =
            row.percentBp == null
              ? '—'
              : formatMoneyMinor(
                  row.cashbackMinor,
                  currencySymbol,
                  amountDisplayFormat,
                ).text;
          return (
            <AppPressable
              key={String(key)}
              onPress={() => toggle(key)}
              style={[styles.opt, on && styles.optOn]}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
            >
              <View style={[styles.box, on && styles.boxOn]}>
                {on ? <Text style={styles.tick}>✓</Text> : null}
              </View>
              <View style={styles.mid}>
                <Text style={styles.name}>
                  {formatCashbackReportRateLabel(key)}
                </Text>
                <Text style={styles.meta}>
                  {row.txnCount} txn{row.txnCount === 1 ? '' : 's'}
                </Text>
              </View>
              <Text style={styles.earn} numberOfLines={1}>
                {earn}
              </Text>
            </AppPressable>
          );
        })}
      </View>
    </CenteredOverlay>
  );
}

const styles = StyleSheet.create({
  list: { gap: space[8], marginTop: space[8] },
  opt: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[10],
    paddingHorizontal: space[10],
    paddingVertical: space[10],
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.strokeStrong,
    backgroundColor: colors.surfaceAlt,
  },
  optOn: {
    borderColor: colors.accentPurple,
    backgroundColor: colors.accentPurpleSoft,
  },
  box: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: colors.fieldBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxOn: {
    backgroundColor: colors.accentPurple,
    borderColor: colors.accentPurple,
  },
  tick: {
    color: colors.textPrimary,
    fontSize: fontSize['2xs'],
    fontFamily: fonts.bold,
  },
  mid: { flex: 1, minWidth: 0 },
  name: {
    fontFamily: fonts.bold,
    fontSize: fontSize.md,
    color: colors.textPrimary,
  },
  meta: {
    fontFamily: fonts.medium,
    fontSize: fontSize.xs,
    color: colors.textMuted,
    marginTop: 2,
  },
  earn: {
    fontFamily: fonts.bold,
    fontSize: fontSize.sm,
    color: colors.textSecondary,
  },
});
