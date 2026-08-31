/**
 * Add / edit one cashback cap rule.
 */

import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { formatPercentLabel, displayToMinor, minorToDisplay } from '@/domain/money';
import type { MasterScope } from '@/domain/masters';
import type { Account, CashbackRate } from '@/storage/local';
import type { CashbackCapPeriodKind, CashbackCapRule } from '../domain';
import {
  cashbackCapPeriodAnchorOptions,
  cashbackCapPeriodMonthOptions,
  cashbackCapRateOptionsForAccount,
  decodeCashbackCapPeriodKind,
  encodeCashbackCapPeriodKind,
  formatCashbackCapPeriodParts,
  snapCashbackCapPeriodMonths,
  type CashbackCapPeriodAnchor,
} from '../domain';
import { CenteredOverlay } from '@/ui/components/CenteredOverlay';
import { FilterChip } from '@/ui/components/FilterChipStrip';
import { FormFooter } from '@/ui/components/formFooterStyles';
import { SelectField } from '@/ui/components/SelectField';
import { TextField } from '@/ui/components/TextField';
import { selectSheetStyles } from '@/ui/components/selectSheetStyles';
import {
  colors,
  fonts,
  fontSize,
  space,
} from '@/ui/theme/tokens';

export type CashbackCapRuleDraft = {
  accountId: string;
  periodKind: CashbackCapPeriodKind;
  capMinor: number;
  percentBps: number[];
};

type Props = {
  visible: boolean;
  editing: CashbackCapRule | null;
  creditCards: readonly Account[];
  rates: readonly CashbackRate[];
  cashbackRateScope: MasterScope;
  saving: boolean;
  onDismiss: () => void;
  onSave: (draft: CashbackCapRuleDraft) => void | Promise<void>;
  onDelete?: () => void;
};

export function CashbackCapRuleEditorSheet({
  visible,
  editing,
  creditCards,
  rates,
  cashbackRateScope,
  saving,
  onDismiss,
  onSave,
  onDelete,
}: Props) {
  const [accountId, setAccountId] = useState('');
  const [periodAnchor, setPeriodAnchor] =
    useState<CashbackCapPeriodAnchor>('statement');
  const [periodMonths, setPeriodMonths] = useState(1);
  const [capText, setCapText] = useState('');
  const [selectedBps, setSelectedBps] = useState<number[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    if (editing) {
      setAccountId(editing.accountId);
      const parts = decodeCashbackCapPeriodKind(editing.periodKind);
      setPeriodAnchor(parts.anchor);
      setPeriodMonths(parts.months);
      setCapText(minorToDisplay(editing.capMinor));
      setSelectedBps([...editing.percentBps]);
      setError(null);
    } else {
      setAccountId(creditCards[0]?.id ?? '');
      setPeriodAnchor('statement');
      setPeriodMonths(1);
      setCapText('');
      setSelectedBps([]);
      setError(null);
    }
  }, [visible, editing, creditCards]);

  const monthOptions = useMemo(
    () => cashbackCapPeriodMonthOptions(periodAnchor),
    [periodAnchor],
  );

  const periodKind = useMemo(
    () => encodeCashbackCapPeriodKind(periodAnchor, periodMonths),
    [periodAnchor, periodMonths],
  );

  const periodHint = useMemo(
    () => formatCashbackCapPeriodParts(periodAnchor, periodMonths),
    [periodAnchor, periodMonths],
  );

  useEffect(() => {
    setPeriodMonths((m) => snapCashbackCapPeriodMonths(periodAnchor, m));
  }, [periodAnchor]);

  const accountOptions = useMemo(
    () =>
      creditCards.map((a) => ({
        value: a.id,
        label: a.name,
      })),
    [creditCards],
  );

  const rateOptions = useMemo(
    () =>
      cashbackCapRateOptionsForAccount(rates, cashbackRateScope, accountId),
    [rates, cashbackRateScope, accountId],
  );

  useEffect(() => {
    const allowed = new Set(rateOptions.map((r) => r.percentBp));
    setSelectedBps((prev) => prev.filter((bp) => allowed.has(bp)));
  }, [rateOptions]);

  function toggleBp(bp: number) {
    setSelectedBps((prev) =>
      prev.includes(bp) ? prev.filter((x) => x !== bp) : [...prev, bp],
    );
  }

  async function handleSave() {
    if (!accountId) {
      setError('Pick a credit card.');
      return;
    }
    if (periodKind == null) {
      setError('Pick a period.');
      return;
    }
    if (selectedBps.length === 0) {
      setError('Pick at least one cashback %.');
      return;
    }
    if (!capText.trim()) {
      setError('Enter a cap amount.');
      return;
    }
    let capMinor = 0;
    try {
      capMinor = displayToMinor(capText.trim());
    } catch {
      setError('Cap must be a number (e.g. 500.00).');
      return;
    }
    if (capMinor < 0) {
      setError('Cap must be zero or more.');
      return;
    }
    setError(null);
    await onSave({
      accountId,
      periodKind,
      capMinor,
      percentBps: selectedBps,
    });
  }

  return (
    <CenteredOverlay
      visible={visible}
      onDismiss={onDismiss}
      bodyStyle={selectSheetStyles.sheet}
      footer={
        <FormFooter
          safeArea={false}
          onCancel={onDismiss}
          onSave={handleSave}
          onDelete={editing && onDelete ? onDelete : undefined}
          saving={saving}
        />
      }
    >
      <Text style={selectSheetStyles.sheetTitle}>
        {editing ? 'Edit cap rule' : 'New cap rule'}
      </Text>
      <SelectField
        label="Credit card"
        value={accountId}
        options={accountOptions}
        onChange={(v) => {
          if (v != null) setAccountId(v);
        }}
        disabled={accountOptions.length === 0}
      />
      <SelectField
        label="Months"
        value={String(periodMonths)}
        options={monthOptions}
        onChange={(v) => {
          if (v != null) setPeriodMonths(Number(v));
        }}
      />
      <SelectField
        label="Period type"
        value={periodAnchor}
        options={cashbackCapPeriodAnchorOptions()}
        onChange={(v) => {
          if (v != null) setPeriodAnchor(v as CashbackCapPeriodAnchor);
        }}
      />
      <Text style={styles.periodHint}>{periodHint}</Text>
      <TextField
        label="Cap amount"
        value={capText}
        onChangeText={(text) => {
          setCapText(text);
          if (error) setError(null);
        }}
        keyboardType="decimal-pad"
        placeholder="500.00"
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Text style={styles.ratesLabel}>Cashback % (tap to include)</Text>
      <View style={styles.chipRow}>
        {rateOptions.map((rate) => {
          const selected = selectedBps.includes(rate.percentBp);
          return (
            <FilterChip
              key={rate.id}
              chip={{
                key: String(rate.percentBp),
                label: formatPercentLabel(rate.percentBp),
              }}
              selected={selected}
              onPress={() => toggleBp(rate.percentBp)}
            />
          );
        })}
      </View>
      {rateOptions.length === 0 ? (
        <Text style={styles.emptyRates}>
          Add cashback rates in Settings first.
        </Text>
      ) : null}
    </CenteredOverlay>
  );
}

const styles = StyleSheet.create({
  periodHint: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textMuted,
    marginTop: -space[8],
  },
  ratesLabel: {
    fontFamily: fonts.semibold,
    fontSize: fontSize.body,
    color: colors.textPrimary,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space[8],
  },
  emptyRates: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
  error: {
    fontFamily: fonts.regular,
    fontSize: fontSize.sm,
    color: colors.moneyNegative,
  },
});
